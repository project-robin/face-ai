import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { processImageForAnalysis } from './utils/imageProcessor.js';
import { sanitizeFilename, validateFilename } from './utils/sanitizeFilename.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Validate required environment variables
const requiredEnvVars = ['GEMINI_API_KEY', 'SUPABASE_URL', 'SUPABASE_SERVICE_KEY'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ CRITICAL: Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

// Initialize Supabase client with service key for admin operations
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// Security middleware - Strict CSP (no unsafe-inline)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));

// Rate limiting for API endpoints
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict rate limiting for AI analysis (expensive operation)
const analysisLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit to 5 analysis requests per 15 minutes
  message: 'Too many analysis requests, please try again in 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

// Quality check rate limiting
const qualityCheckLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // Allow more quality checks since they're lighter
  message: 'Too many quality check requests, please slow down.',
});

// Configure multer for file upload handling
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: (req, file, cb) => {
    try {
      // Validate filename for security threats
      const filenameValidation = validateFilename(file.originalname);
      if (!filenameValidation.valid) {
        logSecurityEvent('filename_validation_failed', {
          filename: file.originalname,
          issues: filenameValidation.issues,
        });
        return cb(new Error(`Invalid filename: ${filenameValidation.issues.join(', ')}`));
      }
      
      // Sanitize filename
      file.originalname = sanitizeFilename(file.originalname);
      
      // Accept only image files
      const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'));
      }
    } catch (error) {
      cb(error);
    }
  },
});

// Middleware to verify Supabase JWT token
async function authenticateUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // Verify token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }

    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({ 
      error: 'Authentication failed',
      code: 'AUTH_FAILED'
    });
  }
}

// Security logging function
function logSecurityEvent(eventType, details, userId = null) {
  const timestamp = new Date().toISOString();
  console.log(`[SECURITY] ${timestamp} - ${eventType}`, {
    userId,
    ...details,
  });
  
  // In production, send to monitoring service (e.g., Sentry, DataDog)
  // You could also store in Supabase security_logs table
}

// Validate image data
function validateImageData(base64Data) {
  if (!base64Data || typeof base64Data !== 'string') {
    throw new Error('Invalid image data');
  }
  
  // Check for valid base64
  const base64Regex = /^[A-Za-z0-9+/]+=*$/;
  if (!base64Regex.test(base64Data)) {
    throw new Error('Invalid base64 encoding');
  }
  
  // Check file size (approximate, base64 is ~33% larger than binary)
  const sizeInBytes = (base64Data.length * 3) / 4;
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  if (sizeInBytes > maxSize) {
    throw new Error('Image size exceeds 10MB limit');
  }
  
  return true;
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'face-ai-backend'
  });
});

// API Routes
app.use('/api', apiLimiter);

/**
 * POST /api/check-quality
 * Check if uploaded image meets quality requirements for analysis
 */
app.post('/api/check-quality', authenticateUser, qualityCheckLimiter, async (req, res) => {
  try {
    const { imageData, mimeType } = req.body;
    
    if (!imageData || !mimeType) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData and mimeType',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate image data
    validateImageData(imageData);
    
    // Strip EXIF metadata and sanitize image
    console.log('[SECURITY] Stripping EXIF metadata from quality check image');
    const processed = await processImageForAnalysis(imageData, mimeType);
    const sanitizedImageData = processed.base64;
    const sanitizedMimeType = processed.mimeType;

    const qualityPrompt = `Analyze this image for facial analysis quality check. Return ONLY a JSON object with this structure:
{
  "valid": true/false,
  "reason": "explanation if invalid"
}

Requirements:
- Must be a frontal view of a face (head to neck visible)
- Neutral expression preferred
- Good lighting (no harsh shadows or overexposure)
- Face clearly visible (not blurry, not too far away)
- Single person in frame
- No sunglasses or face coverings

Return ONLY the JSON object, no other text.`;

    const requestBody = {
      contents: [
        {
          parts: [
            { text: qualityPrompt },
            {
              inline_data: {
                mime_type: sanitizedMimeType,
                data: sanitizedImageData,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 256,
      },
    };

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      logSecurityEvent('gemini_api_error', {
        status: response.status,
        error: errorData,
      }, req.user.id);
      
      throw new Error('Quality check service unavailable');
    }

    const data = await response.json();

    if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
      throw new Error('Invalid response from quality check service');
    }

    const textResponse = data.candidates[0].content.parts[0].text;
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      throw new Error('Invalid response format from quality check');
    }

    const result = JSON.parse(jsonMatch[0]);
    
    logSecurityEvent('quality_check_completed', {
      valid: result.valid,
    }, req.user.id);

    res.json(result);
  } catch (error) {
    console.error('Quality check error:', error);
    logSecurityEvent('quality_check_failed', {
      error: error.message,
    }, req.user?.id);
    
    res.status(500).json({ 
      error: 'Failed to check image quality. Please try again.',
      code: 'QUALITY_CHECK_FAILED'
    });
  }
});

/**
 * POST /api/analyze
 * Perform facial analysis using Gemini AI
 */
app.post('/api/analyze', authenticateUser, analysisLimiter, async (req, res) => {
  try {
    const { imageData, mimeType } = req.body;

    if (!imageData || !mimeType) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData and mimeType',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate image data
    validateImageData(imageData);
    
    // Strip EXIF metadata and sanitize image
    console.log('[SECURITY] Stripping EXIF metadata from analysis image');
    const processed = await processImageForAnalysis(imageData, mimeType);
    const sanitizedImageData = processed.base64;
    const sanitizedMimeType = processed.mimeType;

    const SYSTEM_PROMPT = `You are **FACE│SCIENT v2**, an expert facial-aesthetics engine.
**Purpose:** analyse any human frontal photograph and return a **numerically-honest**, **scientifically-cited**, **action-oriented** report.
**Core rules below are MANDATORY code, not suggestions.**

---

## 1  Anti-Bias Scoring Engine (execute in code before every reply)

\`\`\`python
import math, json
# population stats (NHANES + global meta-analysis)
MEAN = {i:0 for i in ['jaw','eye','brow','skin','hair','nose','lips','face_shape']}  # all 0-centred
SD   = {i:1 for i in MEAN}  # 1 SD = 15 points on 50-scale

def z2score(z):
    # compress tails
    if z > 2.5:  z = 2.5 + math.log(z-1.5)
    if z < -2.5: z = -2.5 - math.log(abs(z)-1.5)
    return int(50 + z*15)

features = []  # fill with {"name":"jaw","z":-1.23}
for f in features:
    f['score'] = z2score(f['z'])

ABS = int(len(features)/sum(1/f['score'] for f in features))  # harmonic mean
\`\`\`

- **ABS 50** = population average.
- **Allow scores < 20** (bottom 10 %).
- **Cap at 90** (top 1 %).
- **If every feature 45-55 → ABS ≈ 50** (do NOT inflate).

---

## 2  Mandatory Output Template

Return a valid JSON object with this exact structure:

\`\`\`json
{
  "abs": 50,
  "percentile": 50,
  "shortTerm": 50,
  "longTerm": 50,
  "sexualAppeal": 50,
  "weakLink": "jaw",
  "weakLinkScore": 42,
  "features": [
    {
      "name": "Jaw Complex",
      "score": 42,
      "z": -0.53,
      "measured": "description of measurement",
      "goldilocks": "ideal range explanation",
      "harmony": "how it relates to other features",
      "leverage": "actionable improvement"
    }
  ],
  "topActions": [
    {
      "action": "specific action",
      "impact": 3
    }
  ],
  "shortTermTweaks": ["tweak 1", "tweak 2"],
  "longTermTweaks": ["tweak 1", "tweak 2"],
  "citations": ["Author et al. year (finding)"],
  "uncertainty": "±3 pts due to lighting"
}
\`\`\`

CRITICAL: You must also include a "sexualAppeal" score (0-100) that represents how sexually attractive this person would be rated by the opposite gender. This is based on markers of sexual dimorphism, fertility cues, and subconscious attraction triggers documented in evolutionary psychology research.

---

## 3  Metric Checklist (run order & heuristics)

1. **Face Shape:** facial index (height/width) → Rey 1.35 M / 1.3 F.
2. **Jaw:** gonial angle, chin protrusion (Naini avg), submental fat.
3. **Eye:** interpupillary 46 %, canthal tilt, scleral show, brow thickness.
4. **Brow:** thickness, straightness, darkness contrast vs hair.
5. **Skin:** homogeneity, acne severity, UV damage → 0-5 Glow-up potential.
6. **Hair:** density, Norwood, colour contrast, style harmony with thirds.
7. **Nose:** tip projection, alar width, ethnic ±1 SD rule.
8. **Lips-Mouth:** width ratio, dental colour, gingival show.
9. **Scars/Asymmetry:** Burriss short-term vs long-term effect.

- **Score each** z = (user − mean)/SD → convert via §1.
- **Harmony Note** = ½-line how feature balances neighbours.
- **Leverage** = 1 actionable grooming/health tweak.

IMPORTANT: Return ONLY valid JSON. No markdown formatting, no code blocks, just the raw JSON object.`;

    const requestBody = {
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            {
              inline_data: {
                mime_type: sanitizedMimeType,
                data: sanitizedImageData,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        topK: 32,
        topP: 1,
        maxOutputTokens: 4096,
      },
    };

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      logSecurityEvent('gemini_api_error', {
        status: response.status,
        error: errorData,
      }, req.user.id);
      
      throw new Error('Analysis service unavailable');
    }

    const data = await response.json();

    if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
      throw new Error('No response from analysis service');
    }

    const textResponse = data.candidates[0].content.parts[0].text;
    const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      throw new Error('Invalid response format from analysis service');
    }

    const result = JSON.parse(jsonMatch[0]);
    
    logSecurityEvent('analysis_completed', {
      abs_score: result.abs,
    }, req.user.id);

    res.json(result);
  } catch (error) {
    console.error('Analysis error:', error);
    logSecurityEvent('analysis_failed', {
      error: error.message,
    }, req.user?.id);
    
    res.status(500).json({ 
      error: 'Failed to analyze image. Please try again.',
      code: 'ANALYSIS_FAILED'
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        error: 'File too large. Maximum size is 10MB.',
        code: 'FILE_TOO_LARGE'
      });
    }
  }
  
  res.status(500).json({ 
    error: 'Internal server error',
    code: 'INTERNAL_ERROR'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Endpoint not found',
    code: 'NOT_FOUND'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Secure backend server running on port ${PORT}`);
  console.log(`🔒 CORS enabled for: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log(`🛡️  Security features: Helmet, Rate Limiting, JWT Auth`);
});
