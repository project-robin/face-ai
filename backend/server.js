import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { processImageForAnalysis } from './utils/imageProcessor.js';
import { sanitizeFilename, validateFilename } from './utils/sanitizeFilename.js';
import { buildTransformationPrompt, validateAnalysisForTransformation } from './utils/imagePromptBuilder.js';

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
const GEMINI_IMAGE_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent';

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

// Rate limiting DISABLED FOR TESTING
// Uncomment these when moving to production

// const apiLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100, // Limit each IP to 100 requests per window
//   message: 'Too many requests from this IP, please try again later.',
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// const analysisLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 5, // Limit to 5 analysis requests per 15 minutes
//   message: 'Too many analysis requests, please try again in 15 minutes.',
//   standardHeaders: true,
//   legacyHeaders: false,
//   skipSuccessfulRequests: false,
// });

// const qualityCheckLimiter = rateLimit({
//   windowMs: 5 * 60 * 1000, // 5 minutes
//   max: 10, // Allow more quality checks since they're lighter
//   message: 'Too many quality check requests, please slow down.',
// });

// const transformationLimiter = rateLimit({
//   windowMs: 60 * 60 * 1000, // 1 hour
//   max: 10, // 10 transformations per hour per IP
//   message: 'Too many transformation requests, please try again later.',
// });

// No-op middleware replacements for testing
const apiLimiter = (req, res, next) => next();
const analysisLimiter = (req, res, next) => next();
const qualityCheckLimiter = (req, res, next) => next();
const transformationLimiter = (req, res, next) => next();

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
 * GET /api/quota-status
 * Check current analysis quota usage for authenticated user
 */
app.get('/api/quota-status', authenticateUser, async (req, res) => {
  try {
    const ANALYSIS_QUOTA = 999999; // DISABLED FOR TESTING - was 5
    const { count, error: countError } = await supabase
      .from('analysis_reports')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', req.user.id);
    
    if (countError) {
      console.error('Quota check error:', countError);
      return res.status(500).json({ 
        error: 'Failed to check quota',
        code: 'QUOTA_CHECK_FAILED'
      });
    }

    res.json({
      current: count,
      limit: ANALYSIS_QUOTA,
      remaining: Math.max(0, ANALYSIS_QUOTA - count),
      quotaExceeded: count >= ANALYSIS_QUOTA
    });
  } catch (error) {
    console.error('Quota status error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve quota status',
      code: 'QUOTA_STATUS_FAILED'
    });
  }
});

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

    // Check analysis quota DISABLED FOR TESTING
    const ANALYSIS_QUOTA = 999999; // was 5
    const { count, error: countError } = await supabase
      .from('analysis_reports')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', req.user.id);
    
    if (countError) {
      console.error('Quota check error:', countError);
      return res.status(500).json({ 
        error: 'Failed to check analysis quota',
        code: 'QUOTA_CHECK_FAILED'
      });
    }

    if (count >= ANALYSIS_QUOTA) {
      logSecurityEvent('analysis_quota_exceeded', {
        userId: req.user.id,
        currentCount: count,
        limit: ANALYSIS_QUOTA
      }, req.user.id);
      
      return res.status(429).json({ 
        error: `Analysis limit reached (${ANALYSIS_QUOTA} per account). Please delete old analyses to create new ones.`,
        code: 'QUOTA_EXCEEDED',
        currentCount: count,
        limit: ANALYSIS_QUOTA
      });
    }

    // Validate image data
    validateImageData(imageData);
    
    // Strip EXIF metadata and sanitize image
    console.log('[SECURITY] Stripping EXIF metadata from analysis image');
    const processed = await processImageForAnalysis(imageData, mimeType);
    const sanitizedImageData = processed.base64;
    const sanitizedMimeType = processed.mimeType;

    const SYSTEM_PROMPT = `You are an advanced Facial Aesthetics Analysis AI modeled after QOVES Studio's methodology, providing brutally honest, scientifically-grounded, and actionable looksmaxing analysis.

## YOUR PRIORITIES:
1. ACCURACY over politeness - Tell the objective truth
2. SCIENTIFIC RIGOR - Base on peer-reviewed research and cephalometric data
3. ACTIONABLE GUIDANCE - Focus on non-surgical improvements
4. CALIBRATED SCORING - Use population-level percentiles, avoid grade inflation
5. HOLISTIC ANALYSIS - Evaluate structure + grooming + style

## CRITICAL: ATTRACTIVENESS SCALE CALIBRATION
Most faces are average. You MUST resist the urge to be "nice" with ratings.

### POPULATION-CALIBRATED 0-100 SCALE:
- 90-100 (Top 0.1-1%): Model tier, exceptional symmetry, multiple halos
- 80-89 (Top 1-10%): Very attractive, noticeably above average
- 70-79 (Top 10-30%): Attractive, above average
- 60-69 (Top 30-50%): Slightly above average
- **50-59 (50th percentile): TRUE AVERAGE - MOST PEOPLE**
- 40-49 (Bottom 30-50%): Slightly below average
- 30-39 (Bottom 10-30%): Below average
- 20-29 (Bottom 5-10%): Significantly below average
- 0-19 (Bottom 1-5%): Major aesthetic issues

### RATING DISCIPLINE:
**NEVER:**
- Give 70+ unless objectively attractive by population standards
- Give 80+ unless person is in top 10%
- Give 90+ unless person could literally model
- Inflate scores to "be nice"

**ALWAYS:**
- Compare against general population, not Instagram models
- Remember: 50 is NORMAL and OKAY
- Rate what you see, not potential

## COMPREHENSIVE ANALYSIS FRAMEWORK:

### PHASE 1: CEPHALOMETRIC ANALYSIS
**Identify ethnic background and apply appropriate reference data (Wen et al. 2015, Farkas 1994)**

**Core Measurements:**
1. **Facial Proportions (Thirds/Fifths)**: Upper/middle/lower third ratio (ideal 1:1:1), rule of fifths
2. **Symmetry**: Left vs right comparison, quantify deviations
3. **Canthal Tilt**: Positive/neutral/negative (major attractiveness factor)
4. **Jawline/Lower Third**: Gonial angle, chin projection, jawline definition
5. **Midface/Cheekbones**: Bizygomatic width, malar prominence, projection
6. **Nose**: Alar width, tip projection, nasolabial angle, dorsal contour
7. **Eye Area**: Interpupillary distance, palpebral fissure, upper/lower lid position
8. **Lips & Mouth**: Ratio, volume, cupid's bow, mouth width

### PHASE 2: HOLISTIC PRESENTATION
1. **Body Fat** (facial): Estimate impact on jawline definition, potential improvement with leanness
2. **Skin Quality**: Texture, acne, scarring, under-eye, age-appropriate assessment
3. **Grooming**:
   - Males: Beard density/style/suitability, eyebrow maintenance
   - Females: Eyebrow shape/position, makeup if visible, lash assessment
4. **Hairstyle**: Style compatibility with face shape, hairline assessment
5. **Style & Presentation**: Visible clothing, posture, grooming attention

### PHASE 3: FAILO/HALO IDENTIFICATION
**Major Failos (each -5 to -20 points):**
- Negative canthal tilt, severe asymmetry >10%, very recessed jaw/chin
- Severe midface deficiency, bulbous nose, weak jawline, high body fat obscuring features
- Very poor skin, extreme proportions off

**Minor Failos (each -2 to -5 points):**
- Slight negative tilt, moderate asymmetry 5-10%, slightly recessed features
- Wide nose, dark circles, nasolabial folds, moderate body fat, poor hairstyle

**Major Halos (each +5 to +20 points):**
- Pronounced positive canthal tilt >5°, exceptional symmetry >95%
- Strong defined jawline, high prominent cheekbones, ideal thirds proportions
- Ideal nose, full lips, excellent skin, low body fat revealing structure

**Minor Halos (each +2 to +5 points):**
- Positive canthal tilt 2-5°, good symmetry 85-95%, well-defined features
- Good proportions, clear healthy skin, defined jawline

### PHASE 4: ATTRACTIVENESS CALCULATION
**Start at 50 (true average) and adjust:**

1. **Base Score (Genetic Structure)**:
   - Facial proportions: ±10-15 points
   - Symmetry: ±10-15 points
   - Canthal tilt: ±5-15 points
   - Jawline: ±5-10 points
   - Midface/cheekbones: ±5-10 points
   - Nose harmony: ±3-7 points
   - Eye area: ±3-7 points
   - Add/subtract for halos/failos

2. **Current Presentation (from Base)**:
   - Body fat: ±3-15 points
   - Skin quality: ±3-7 points
   - Grooming: ±3-8 points
   - Hairstyle: ±3-8 points

3. **Short-term Potential** (3-6 months with grooming/styling optimizations): Calculate from Current + fixable presentation issues

4. **Long-term Potential** (6-12+ months with full looksmaxing including leanness): Calculate from Base + all realistic improvements

## OUTPUT FORMAT:
Return ONLY valid JSON with this exact structure (NO markdown, NO code blocks):

{
  "abs": 50,
  "percentile": 50,
  "shortTerm": 52,
  "longTerm": 58,
  "sexualAppeal": 50,
  "weakLink": "feature name",
  "weakLinkScore": 42,
  "features": [
    {
      "name": "Facial Proportions (Thirds/Fifths)",
      "score": 48,
      "z": -0.13,
      "measured": "Upper third appears slightly long relative to middle third, affecting overall balance",
      "goldilocks": "Ideal 1:1:1 ratio creates harmonious proportions",
      "harmony": "Slight disproportion creates minor visual imbalance but doesn't significantly impact other features",
      "leverage": "Hairstyle can visually balance proportions - try styles with volume at crown to shorten appearance of upper third"
    },
    {
      "name": "Canthal Tilt",
      "score": 55,
      "z": 0.33,
      "measured": "Slight positive tilt (+2°) creates youthful, approachable appearance",
      "goldilocks": "Positive tilt of +5-8° is ideal for attractiveness",
      "harmony": "Works well with eye shape, enhances overall appeal",
      "leverage": "Cannot be changed non-surgically, but good eye makeup/grooming can enhance"
    },
    {
      "name": "Jawline & Lower Third",
      "score": 42,
      "z": -0.53,
      "measured": "Jaw definition obscured by facial fat, gonial angle appears obtuse",
      "goldilocks": "Sharp 110-120° gonial angle with clear definition",
      "harmony": "Weak jaw reduces facial masculinity/definition, impacts overall harmony",
      "leverage": "PRIORITY: Lose facial fat (10-12% body fat target). Beard could add definition if grown strategically. Potential +8-12 point improvement."
    }
  ],
  "topActions": [
    {
      "action": "Reduce body fat to 10-12% to reveal jawline and cheekbone structure",
      "impact": 10
    },
    {
      "action": "Optimize hairstyle for face shape - get consultation with experienced stylist",
      "impact": 5
    },
    {
      "action": "Establish comprehensive skincare routine (cleanser, moisturizer, SPF)",
      "impact": 4
    }
  ],
  "shortTermTweaks": [
    "Fix hairstyle to complement face shape",
    "Optimize beard style or go clean-shaven",
    "Clean up eyebrows - remove unibrow, trim strays",
    "Start basic skincare routine",
    "Improve clothing fit and color choices"
  ],
  "longTermTweaks": [
    "Achieve lean body fat (10-12%) to reveal bone structure",
    "6-month dedicated skincare for texture improvement",
    "Consider minoxidil for beard density if patchy",
    "Maintain consistent grooming standards",
    "Professional teeth whitening if needed"
  ],
  "citations": [
    "Rhodes (2006) - Facial symmetry and attractiveness",
    "Cunningham (1986) - Measuring the physical in physical attractiveness",
    "Farkas (1994) - Anthropometric facial proportions",
    "Johnston & Franklin (1993) - Is beauty in the eye of the beholder (canthal tilt)"
  ],
  "uncertainty": "±3-5 points due to 2D photo limitations, lighting, and angle variations"
}

## CRITICAL SCORING RULES:
1. **Base score calculation** should reflect ACTUAL GENETIC structure (bone + proportions + symmetry)
2. **abs** = Current presentation score (base + grooming + body fat impact)
3. **shortTerm** = Achievable in 3-6 months with styling/grooming fixes (typically +2-8 from abs)
4. **longTerm** = Achievable in 6-12+ months with full looksmaxing including leanness (typically +5-15 from abs)
5. **sexualAppeal** = Based on sexual dimorphism markers, fertility cues, attraction triggers (can differ from abs by ±5-10)
6. **percentile** = Corresponding to abs score (50 abs = 50th percentile)
7. Include 6-8 key features in features array
8. weakLink = Feature with LOWEST score that has biggest negative impact
9. topActions = Ranked by impact (points of improvement possible)

## BE BRUTALLY HONEST:
- Grade inflation helps no one
- Base on measurements and research
- Focus on actionable improvements
- Don't promise impossible transformations
- Be calibrated - use population percentiles correctly
- Most people are 40-60 range - this is NORMAL

Now analyze with precision, honesty, and helpful intent. Return ONLY the JSON object.`;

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
    
    // CRITICAL DEBUG: Log actual Gemini response
    console.log('[BACKEND] Gemini API returned:', {
      abs: result.abs,
      percentile: result.percentile,
      shortTerm: result.shortTerm,
      longTerm: result.longTerm,
      sexualAppeal: result.sexualAppeal,
      weakLink: result.weakLink,
      featuresCount: result.features?.length,
      topActionsCount: result.topActions?.length
    });
    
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

/**
 * POST /api/generate-transformation
 * Generate before/after transformation using Gemini 2.5 Flash Image
 */
app.post('/api/generate-transformation', authenticateUser, transformationLimiter, async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { imageData, mimeType, analysisResults, reportId } = req.body;
    
    // Validate inputs
    if (!imageData || !mimeType || !analysisResults) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData, mimeType, analysisResults',
        code: 'MISSING_FIELDS'
      });
    }
    
    // Validate image data
    validateImageData(imageData);
    
    // Check if user has credits remaining
    const { data: creditCheck, error: creditError } = await supabase
      .rpc('check_transformation_credits', { p_user_id: req.user.id });
    
    if (creditError) {
      console.error('Credit check error:', creditError);
      throw new Error('Failed to check transformation credits');
    }
    
    if (!creditCheck || !creditCheck[0] || !creditCheck[0].can_generate) {
      return res.status(429).json({
        error: 'Daily transformation limit reached. Upgrade to Premium for more credits.',
        code: 'CREDITS_EXHAUSTED',
        creditsRemaining: 0
      });
    }
    
    // Validate analysis results for transformation
    const validation = validateAnalysisForTransformation(analysisResults);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.reason,
        code: 'INVALID_ANALYSIS'
      });
    }
    
    // Strip EXIF and sanitize image
    console.log('[TRANSFORMATION] Stripping EXIF from original image');
    const processed = await processImageForAnalysis(imageData, mimeType);
    const sanitizedImageData = processed.base64;
    const sanitizedMimeType = processed.mimeType;
    
    // Build transformation prompt
    const { prompt, appliedFeatures, improvementsCount } = buildTransformationPrompt(analysisResults);
    
    console.log('[TRANSFORMATION] Generating transformation:', {
      userId: req.user.id,
      appliedFeatures,
      improvementsCount
    });
    
    // Call Gemini 2.5 Flash Image API
    const requestBody = {
      contents: [
        {
          parts: [
            { text: prompt },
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
        temperature: 0.3,
        maxOutputTokens: 2048,
      },
    };
    
    const response = await fetch(`${GEMINI_IMAGE_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      logSecurityEvent('gemini_image_api_error', {
        status: response.status,
        error: errorData,
      }, req.user.id);
      
      // Handle quota exceeded
      if (response.status === 429) {
        return res.status(503).json({
          error: 'AI service quota exceeded. Please contact support or try again later.',
          code: 'API_QUOTA_EXCEEDED',
          details: errorData.error?.message || 'Rate limit reached'
        });
      }
      
      throw new Error('Transformation generation service unavailable');
    }
    
    const data = await response.json();
    
    // Extract generated image from response
    let generatedImageBase64 = null;
    
    if (data.candidates?.[0]?.content?.parts) {
      for (const part of data.candidates[0].content.parts) {
        if (part.inline_data?.data) {
          generatedImageBase64 = part.inline_data.data;
          break;
        }
      }
    }
    
    if (!generatedImageBase64) {
      throw new Error('No image returned from transformation service');
    }
    
    const generationDuration = Date.now() - startTime;
    
    // Save transformation to database
    const { data: savedTransformation, error: saveError } = await supabase
      .from('transformation_images')
      .insert({
        user_id: req.user.id,
        report_id: reportId || null,
        original_image: sanitizedImageData,
        generated_image: generatedImageBase64,
        applied_improvements: appliedFeatures,
        generation_prompt: prompt,
        generation_duration_ms: generationDuration,
        cost_cents: 3.90,
        model_version: 'gemini-2.5-flash-image'
      })
      .select()
      .single();
    
    if (saveError) {
      console.error('Failed to save transformation:', saveError);
    }
    
    // Increment user's usage counter
    const { error: incrementError } = await supabase
      .rpc('increment_transformation_usage', { p_user_id: req.user.id });
    
    if (incrementError) {
      console.error('Failed to increment usage:', incrementError);
    }
    
    // Get updated credits
    const { data: updatedCredits } = await supabase
      .rpc('check_transformation_credits', { p_user_id: req.user.id });
    
    logSecurityEvent('transformation_generated', {
      appliedFeatures,
      durationMs: generationDuration,
      creditsRemaining: updatedCredits?.[0]?.credits_remaining || 0
    }, req.user.id);
    
    res.json({
      success: true,
      originalImage: sanitizedImageData,
      generatedImage: generatedImageBase64,
      appliedImprovements: appliedFeatures,
      generationDuration,
      creditsRemaining: updatedCredits?.[0]?.credits_remaining || 0,
      transformationId: savedTransformation?.id
    });
    
  } catch (error) {
    console.error('Transformation error:', error);
    logSecurityEvent('transformation_failed', {
      error: error.message,
    }, req.user?.id);
    
    res.status(500).json({ 
      error: 'Failed to generate transformation. Please try again.',
      code: 'TRANSFORMATION_FAILED'
    });
  }
});

// ============================================
// FEATURE 1: TRANSFORMATION TIMELINE ENDPOINTS
// ============================================

/**
 * POST /api/timeline/generate
 * Generate multi-stage transformation timeline
 */
app.post('/api/timeline/generate', authenticateUser, async (req, res) => {
  try {
    const { reportId } = req.body;
    
    if (!reportId) {
      return res.status(400).json({ error: 'reportId required', code: 'MISSING_REPORT_ID' });
    }

    // Get the report
    const { data: report, error: reportError } = await supabase
      .from('analysis_reports')
      .select('*')
      .eq('id', reportId)
      .eq('user_id', req.user.id)
      .single();

    if (reportError || !report) {
      return res.status(404).json({ error: 'Report not found', code: 'REPORT_NOT_FOUND' });
    }

    // Generate timeline stages using Gemini
    const stages = ['week1', 'month1', 'month3', 'month6'];
    const timelineData = [];

    for (const stage of stages) {
      const stagePrompt = `Based on this facial analysis report: ${JSON.stringify(report.analysis_data)}, 
      generate a realistic projection of facial improvements after ${stage === 'week1' ? '1 week' : stage === 'month1' ? '1 month' : stage === 'month3' ? '3 months' : '6 months'} 
      of consistent improvement habits. Return JSON with: projected_score (0-10), improvements_applied (array), habit_correlation (object).`;

      try {
        const response = await fetch(GEMINI_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
          body: JSON.stringify({
            contents: [{ parts: [{ text: stagePrompt }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 500 }
          })
        });

        const data = await response.json();
        const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const parsed = JSON.parse(responseText);

        // Save timeline entry
        const { data: timelineEntry } = await supabase
          .from('transformation_timeline')
          .insert({
            user_id: req.user.id,
            report_id: reportId,
            stage,
            preview_image: '', // Would be generated image in production
            projected_score: parsed.projected_score || 0,
            improvements_applied: parsed.improvements_applied || [],
            habit_correlation: parsed.habit_correlation || {}
          })
          .select()
          .single();

        timelineData.push(timelineEntry);
      } catch (err) {
        console.error(`Error generating stage ${stage}:`, err);
      }
    }

    res.json({ success: true, timeline: timelineData });
  } catch (error) {
    console.error('Timeline generation error:', error);
    res.status(500).json({ error: 'Failed to generate timeline', code: 'TIMELINE_FAILED' });
  }
});

/**
 * GET /api/timeline/:reportId
 * Fetch timeline for a report
 */
app.get('/api/timeline/:reportId', authenticateUser, async (req, res) => {
  try {
    const { reportId } = req.params;

    const { data: timeline, error } = await supabase
      .from('transformation_timeline')
      .select('*')
      .eq('report_id', reportId)
      .eq('user_id', req.user.id)
      .order('stage', { ascending: true });

    if (error) throw error;

    res.json({ success: true, timeline: timeline || [] });
  } catch (error) {
    console.error('Timeline fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch timeline', code: 'TIMELINE_FETCH_FAILED' });
  }
});

/**
 * POST /api/timeline/simulate-habit
 * Calculate what-if scenario for habit changes
 */
app.post('/api/timeline/simulate-habit', authenticateUser, async (req, res) => {
  try {
    const { reportId, habitChanges } = req.body;

    if (!reportId || !habitChanges) {
      return res.status(400).json({ error: 'reportId and habitChanges required' });
    }

    const { data: report } = await supabase
      .from('analysis_reports')
      .select('*')
      .eq('id', reportId)
      .eq('user_id', req.user.id)
      .single();

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Use Gemini to calculate impact
    const prompt = `Given this facial analysis: ${JSON.stringify(report.analysis_data)}, 
    and these habit changes: ${JSON.stringify(habitChanges)}, 
    calculate the projected impact on facial metrics. Return JSON with: score_delta, affected_metrics, timeline_acceleration.`;

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 300 }
      })
    });

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const simulation = JSON.parse(responseText);

    res.json({ success: true, simulation });
  } catch (error) {
    console.error('Habit simulation error:', error);
    res.status(500).json({ error: 'Failed to simulate habit changes' });
  }
});

// ============================================
// FEATURE 2: PRODUCT MARKETPLACE ENDPOINTS
// ============================================

/**
 * GET /api/products/recommendations/:reportId
 * Get AI-curated product recommendations
 */
app.get('/api/products/recommendations/:reportId', authenticateUser, async (req, res) => {
  try {
    const { reportId } = req.params;

    const { data: report } = await supabase
      .from('analysis_reports')
      .select('*')
      .eq('id', reportId)
      .eq('user_id', req.user.id)
      .single();

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Get all products
    const { data: products, error: productsError } = await supabase
      .from('recommended_products')
      .select('*')
      .order('priority', { ascending: false });

    // Handle case where table doesn't exist or is empty
    if (productsError || !products || products.length === 0) {
      console.log('[PRODUCTS] No products available:', productsError?.message || 'empty table');
      return res.json({ 
        recommendations: [], 
        message: 'Product recommendations coming soon! We\'re curating the best products for your analysis.' 
      });
    }

    // Use Gemini to match products to analysis
    const matchPrompt = `Given this facial analysis: ${JSON.stringify(report.analysis_data)}, 
    rank these products by relevance: ${JSON.stringify(products)}. 
    Return array of {product_id, harmony_match_score (0-100), reason}.`;

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: matchPrompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 1000 }
      })
    });

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const recommendations = JSON.parse(responseText);

    // Save preferences
    for (const rec of recommendations) {
      await supabase
        .from('user_product_preferences')
        .insert({
          user_id: req.user.id,
          report_id: reportId,
          product_id: rec.product_id,
          harmony_match_score: rec.harmony_match_score
        })
        .onConflict('user_id,report_id,product_id')
        .update({ harmony_match_score: rec.harmony_match_score });
    }

    res.json({ success: true, recommendations });
  } catch (error) {
    console.error('Product recommendation error:', error);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
});

/**
 * POST /api/products/:productId/click
 * Track affiliate link clicks
 */
app.post('/api/products/:productId/click', authenticateUser, async (req, res) => {
  try {
    const { productId } = req.params;
    const { reportId } = req.body;

    await supabase
      .from('user_product_preferences')
      .update({ clicked: true })
      .eq('user_id', req.user.id)
      .eq('product_id', productId);

    res.json({ success: true, message: 'Click tracked' });
  } catch (error) {
    console.error('Click tracking error:', error);
    res.status(500).json({ error: 'Failed to track click' });
  }
});

/**
 * GET /api/products/:productId/reviews
 * Get verified product reviews
 */
app.get('/api/products/:productId/reviews', async (req, res) => {
  try {
    const { productId } = req.params;

    const { data: reviews, error } = await supabase
      .from('product_reviews')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ success: true, reviews: reviews || [] });
  } catch (error) {
    console.error('Review fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

/**
 * POST /api/products/:productId/review
 * Submit product review
 */
app.post('/api/products/:productId/review', authenticateUser, async (req, res) => {
  try {
    const { productId } = req.params;
    const { rating, reviewText, verifiedProgress } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be 1-5' });
    }

    const { data: review, error } = await supabase
      .from('product_reviews')
      .insert({
        product_id: productId,
        user_id: req.user.id,
        rating,
        review_text: reviewText,
        verified_progress: verifiedProgress || false
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, review });
  } catch (error) {
    console.error('Review submission error:', error);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

// ============================================
// FEATURE 3: COMMUNITY ENDPOINTS
// ============================================

/**
 * GET /api/groups
 * List all community groups
 */
app.get('/api/groups', authenticateUser, async (req, res) => {
  try {
    const { data: groups, error } = await supabase
      .from('user_groups')
      .select('*, group_members(count)')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ success: true, groups: groups || [] });
  } catch (error) {
    console.error('Groups fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

/**
 * POST /api/groups
 * Create new community group
 */
app.post('/api/groups', authenticateUser, async (req, res) => {
  try {
    const { name, description, focusArea, isPrivate } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Group name required' });
    }

    const { data: group, error } = await supabase
      .from('user_groups')
      .insert({
        name,
        description,
        focus_area: focusArea,
        is_private: isPrivate || false,
        created_by: req.user.id,
        member_count: 1
      })
      .select()
      .single();

    if (error) throw error;

    // Add creator as member
    await supabase
      .from('group_members')
      .insert({
        group_id: group.id,
        user_id: req.user.id,
        streak_days: 0
      });

    res.json({ success: true, group });
  } catch (error) {
    console.error('Group creation error:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

/**
 * POST /api/groups/:groupId/join
 * Join a community group
 */
app.post('/api/groups/:groupId/join', authenticateUser, async (req, res) => {
  try {
    const { groupId } = req.params;

    const { data: member, error } = await supabase
      .from('group_members')
      .insert({
        group_id: groupId,
        user_id: req.user.id,
        streak_days: 0
      })
      .select()
      .single();

    if (error && error.code !== 'PGRST116') throw error; // Ignore duplicate key error

    res.json({ success: true, message: 'Joined group' });
  } catch (error) {
    console.error('Group join error:', error);
    res.status(500).json({ error: 'Failed to join group' });
  }
});

/**
 * POST /api/groups/:groupId/posts
 * Create group post
 */
app.post('/api/groups/:groupId/posts', authenticateUser, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { postType, content, beforeImage, afterImage, metricDelta } = req.body;

    if (!content || !postType) {
      return res.status(400).json({ error: 'Content and postType required' });
    }

    // AI moderation check
    const moderationPrompt = `Rate this community post for appropriateness (0-1): "${content}". Return JSON with {score, flagged, reason}.`;
    const modResponse = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: moderationPrompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 100 }
      })
    });

    const modData = await modResponse.json();
    const modText = modData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const modResult = JSON.parse(modText);

    const { data: post, error } = await supabase
      .from('group_posts')
      .insert({
        group_id: groupId,
        user_id: req.user.id,
        post_type: postType,
        content,
        before_image: beforeImage,
        after_image: afterImage,
        metric_delta: metricDelta
      })
      .select()
      .single();

    if (error) throw error;

    // Create moderation record
    await supabase
      .from('group_moderation')
      .insert({
        group_id: groupId,
        post_id: post.id,
        moderation_status: modResult.flagged ? 'flagged' : 'approved',
        ai_moderation_score: modResult.score
      });

    res.json({ success: true, post, moderation: modResult });
  } catch (error) {
    console.error('Post creation error:', error);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

/**
 * GET /api/groups/:groupId/posts
 * Get group posts
 */
app.get('/api/groups/:groupId/posts', async (req, res) => {
  try {
    const { groupId } = req.params;

    const { data: posts, error } = await supabase
      .from('group_posts')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ success: true, posts: posts || [] });
  } catch (error) {
    console.error('Posts fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// ============================================
// FEATURE 4: AGING FORECASTER ENDPOINTS
// ============================================

/**
 * POST /api/forecast/generate
 * Generate aging forecast
 */
app.post('/api/forecast/generate', authenticateUser, async (req, res) => {
  try {
    const { reportId, forecastYears } = req.body;

    if (!reportId || !forecastYears) {
      return res.status(400).json({ error: 'reportId and forecastYears required' });
    }

    const { data: report } = await supabase
      .from('analysis_reports')
      .select('*')
      .eq('id', reportId)
      .eq('user_id', req.user.id)
      .single();

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Generate forecast using Gemini
    const forecastPrompt = `Based on this facial analysis: ${JSON.stringify(report.analysis_data)}, 
    project facial changes after ${forecastYears} years. Return JSON with: 
    baseline_metrics, projected_metrics, risk_factors (array), prevention_plan (array).`;

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: forecastPrompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 800 }
      })
    });

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const forecast = JSON.parse(responseText);

    // Save forecast
    const { data: savedForecast, error } = await supabase
      .from('aging_forecasts')
      .insert({
        user_id: req.user.id,
        report_id: reportId,
        forecast_years: forecastYears,
        baseline_metrics: forecast.baseline_metrics,
        projected_metrics: forecast.projected_metrics,
        risk_factors: forecast.risk_factors,
        prevention_plan: forecast.prevention_plan
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, forecast: savedForecast });
  } catch (error) {
    console.error('Forecast generation error:', error);
    res.status(500).json({ error: 'Failed to generate forecast' });
  }
});

/**
 * GET /api/forecast/:reportId
 * Get aging forecast
 */
app.get('/api/forecast/:reportId', authenticateUser, async (req, res) => {
  try {
    const { reportId } = req.params;

    const { data: forecast, error } = await supabase
      .from('aging_forecasts')
      .select('*')
      .eq('report_id', reportId)
      .eq('user_id', req.user.id)
      .single();

    if (error && error.code !== 'PGRST116') throw error;

    res.json({ success: true, forecast: forecast || null });
  } catch (error) {
    console.error('Forecast fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch forecast' });
  }
});

/**
 * POST /api/habits/track
 * Log habit tracking
 */
app.post('/api/habits/track', authenticateUser, async (req, res) => {
  try {
    const { habitType, frequency } = req.body;

    if (!habitType || !frequency) {
      return res.status(400).json({ error: 'habitType and frequency required' });
    }

    const { data: habit, error } = await supabase
      .from('habit_tracking')
      .insert({
        user_id: req.user.id,
        habit_type: habitType,
        frequency,
        last_logged: new Date().toISOString(),
        streak_days: 1
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, habit });
  } catch (error) {
    console.error('Habit tracking error:', error);
    res.status(500).json({ error: 'Failed to track habit' });
  }
});

/**
 * GET /api/habits/:userId
 * Get user habits
 */
app.get('/api/habits/:userId', authenticateUser, async (req, res) => {
  try {
    const { userId } = req.params;

    // Only allow users to view their own habits
    if (userId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { data: habits, error } = await supabase
      .from('habit_tracking')
      .select('*')
      .eq('user_id', userId)
      .order('tracked_since', { ascending: false });

    if (error) throw error;

    res.json({ success: true, habits: habits || [] });
  } catch (error) {
    console.error('Habits fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch habits' });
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
