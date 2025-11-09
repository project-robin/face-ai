// Load environment variables FIRST (before any imports that use them)
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { processImageForAnalysis } from '../shared/utils/imageProcessor.js';
import { sanitizeFilename, validateFilename } from './utils/sanitizeFilename.js';
import { buildTransformationPrompt, validateAnalysisForTransformation } from '../shared/utils/imagePromptBuilder.js';
import { FaceShapeMergeRequestSchema } from '../shared/schemas/faceShapeSchema.js';

// Shared modules
import { supabase, authenticateUserMiddleware } from '../shared/auth/supabaseAuth.js';
import { validateImageData } from '../shared/validation/imageValidator.js';
import { COMBINED_ANALYSIS_PROMPT } from '../shared/prompts/combinedAnalysisPrompt.js';
import { DEMOGRAPHIC_DETECTION_PROMPT } from '../shared/prompts/demographicDetectionPrompt.js';
import { QUALITY_CHECK_PROMPT } from '../shared/prompts/qualityCheckPrompt.js';
import { injectProfileIntoPrompt } from '../shared/utils/profileFormatter.js';
import {
  callGeminiSignatureAnalysisSDK,
  callGeminiCombinedAnalysisSDK,
  callGeminiQualityCheckSDK,
  callGeminiTransformationSDK,
  callGeminiAgingForecastSDK,
  callGeminiHabitImpactSDK,
  callGeminiProductRecommendationsSDK,
  callGeminiModerationSDK,
  callGeminiAgingForecastFullSDK,
  callGeminiDemographicDetectionSDK
} from '../shared/gemini/geminiClientSDK.js';
import { generateKieImageTransformation, isKieIntegrationEnabled } from '../shared/kie/kieImageClient.js';

const app = express();
const PORT = process.env.PORT || 3001;

const useKieImage = isKieIntegrationEnabled();
const transformationLimitsEnabled = process.env.ENABLE_TRANSFORMATION_LIMITS === 'true';
const disableTransformationLimits = !transformationLimitsEnabled;

if (useKieImage && !process.env.KIE_API_KEY) {
  console.warn('[CONFIG] USE_KIE_IMAGE is enabled but KIE_API_KEY is not set. KIE integration will fall back to Gemini.');
}

if (useKieImage && process.env.KIE_API_KEY) {
  console.log('[CONFIG] KIE image generation enabled via google/nano-banana-edit');
} else if (!useKieImage && process.env.KIE_API_KEY) {
  console.warn('[CONFIG] KIE_API_KEY detected but KIE integration disabled (set USE_KIE_IMAGE=true to force enable).');
}

console.log('[CONFIG] Transformation credits mode:', transformationLimitsEnabled ? 'ENABLED (limits enforced)' : 'DISABLED (unlimited previews)');

// Validate required environment variables
const requiredEnvVars = ['GEMINI_API_KEY', 'SUPABASE_URL', 'SUPABASE_SERVICE_KEY'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ CRITICAL: Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'facescient@gmail.com';
const smtpSecure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : true;
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : smtpSecure ? 465 : 587;

let emailTransporter = null;
if (process.env.SMTP_USER && process.env.SMTP_PASS) {
  emailTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: smtpPort,
    secure: smtpSecure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  emailTransporter.verify().then(() => {
    console.log('[EMAIL] SMTP transport verified. Contact form emails enabled.');
  }).catch((error) => {
    console.error('[EMAIL] SMTP verification failed:', error);
  });
} else {
  console.warn('[EMAIL] SMTP_USER/SMTP_PASS not set. Contact form emails are disabled.');
}

// Note: GEMINI_API_KEY is now handled by geminiClientSDK.js
// Note: All Gemini API calls now use Vercel AI SDK instead of direct fetch
// Note: Supabase client is now imported from shared/auth/supabaseAuth.js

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
const contactLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many contact requests. Please try again in a few minutes.',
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

// Note: authenticateUser middleware is now imported from shared/auth/supabaseAuth.js
// Note: validateImageData is now imported from shared/validation/imageValidator.js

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

async function getLatestAnalysisImageUrl(userId) {
  try {
    const { data, error } = await supabase
      .from('analysis_reports')
      .select('image_url')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('[DEMOGRAPHICS] Failed to fetch latest analysis image:', error);
      return null;
    }

    return data?.[0]?.image_url || null;
  } catch (error) {
    console.error('[DEMOGRAPHICS] Unexpected error fetching analysis image:', error);
    return null;
  }
}

async function getProfileAvatarUrl(userId) {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('avatar_url')
      .eq('id', userId)
      .limit(1);

    if (error) {
      console.error('[DEMOGRAPHICS] Failed to fetch profile avatar:', error);
      return null;
    }

    return data?.[0]?.avatar_url || null;
  } catch (error) {
    console.error('[DEMOGRAPHICS] Unexpected error fetching profile avatar:', error);
    return null;
  }
}

async function fetchImageAsBase64(imageUrl) {
  const response = await fetch(imageUrl);

  if (!response.ok) {
    throw new Error(`Failed to download reference image (${response.status})`);
  }

  const mimeType = response.headers.get('content-type') || 'image/jpeg';
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return {
    base64: buffer.toString('base64'),
    mimeType,
  };
}

/**
 * Format MediaPipe face data for Gemini prompt injection
 */
function formatFaceDataForPrompt(faceData) {
  if (!faceData || !faceData.measurements) {
    return null;
  }
  
  const m = faceData.measurements;
  
  return {
    detectionMethod: faceData.method || 'mediapipe',
    faceShape: faceData.shape,
    faceShapeConfidence: Math.round((faceData.confidence || 0) * 100),
    lengthToWidthRatio: m.lengthToWidthRatio?.toFixed(2) || 'N/A',
    jawAngle: m.jawAngle?.toFixed(1) || 'N/A',
    cheekboneWidth: m.cheekboneWidth?.toFixed(4) || 'N/A',
    foreheadWidth: m.foreheadWidth?.toFixed(4) || 'N/A',
    chinWidth: m.chinWidth?.toFixed(4) || 'N/A',
    jawlineWidth: m.jawlineWidth?.toFixed(4) || 'N/A',
    cheekboneProminence: (m.cheekboneWidth / m.faceWidth).toFixed(2),
    foreheadToJawRatio: (m.foreheadWidth / (m.jawlineWidth || m.chinWidth || 1)).toFixed(2),
    jawlineToCheekRatio: m.jawlineToCheekRatio?.toFixed(2) || 'N/A',
    skinRegions: m.skinRegions || {},
    processingTime: faceData.processingTime || 0
  };
}

/**
 * Inject MediaPipe face data into Gemini prompt template
 */
function injectFaceDataIntoPrompt(promptTemplate, faceData) {
  const formatted = formatFaceDataForPrompt(faceData);
  
  if (!formatted) {
    // Remove placeholder if no data
    return promptTemplate.replace('{{FACE_DATA}}', 'No MediaPipe data available. Perform visual analysis from image only.');
  }
  
  // Build face data section for prompt
  const faceDataSection = `
**Detection Method:** ${formatted.detectionMethod}
**Face Shape:** ${formatted.faceShape} (${formatted.faceShapeConfidence}% confidence)

**Facial Proportions:**
- Length/Width Ratio: ${formatted.lengthToWidthRatio}
- Jaw Angle: ${formatted.jawAngle}°
- Cheekbone Prominence: ${formatted.cheekboneProminence}
- Forehead/Jaw Balance: ${formatted.foreheadToJawRatio}
- Jawline/Cheek Ratio: ${formatted.jawlineToCheekRatio}

**Detailed Measurements:**
- Cheekbone Width: ${formatted.cheekboneWidth}
- Forehead Width: ${formatted.foreheadWidth}
- Jawline Width: ${formatted.jawlineWidth}
- Chin Width: ${formatted.chinWidth}

**Skin Regions Available:** ${Object.keys(formatted.skinRegions).length} regions detected

**Usage Instructions:**
Use these OBJECTIVE measurements to inform your analysis:
1. Reference face shape (${formatted.faceShape}) for hairstyle, glasses, and accessory recommendations
2. Use jaw angle (${formatted.jawAngle}°) for attractiveness assessment (< 110° = square/strong, > 130° = soft/rounded)
3. Use facial proportions for feature harmony evaluation
4. Use skin regions for color palette recommendations
5. Ground your analysis in these measurements, not just visual assessment

**Processing Time:** ${formatted.processingTime}ms
`;
  
  console.log('[BACKEND] Injecting face data into prompt:', {
    faceShape: formatted.faceShape,
    confidence: formatted.faceShapeConfidence,
    jawAngle: formatted.jawAngle,
    regions: Object.keys(formatted.skinRegions).length
  });
  
  return promptTemplate.replace('{{FACE_DATA}}', faceDataSection);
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

// Mount style-recommendations API (Vercel serverless function)
import styleRecommendationsHandler from '../api/style-recommendations.js';
app.post('/api/style-recommendations', authenticateUserMiddleware, styleRecommendationsHandler);

const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(160),
  subject: z.string().trim().min(1).max(180),
  message: z.string().trim().min(10).max(2000),
  honeypot: z.string().optional().default(''),
});

app.post('/api/contact', contactLimiter, async (req, res) => {
  try {
    if (!emailTransporter) {
      return res.status(503).json({ error: 'Contact channel temporarily unavailable. Please email facescient@gmail.com directly.' });
    }

    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid contact details provided.' });
    }

    const { name, email, subject, message, honeypot } = parsed.data;

    if (honeypot && honeypot.trim().length > 0) {
      return res.status(200).json({ message: 'Message received.' });
    }

    const sanitizedSubject = subject.replace(/(\r\n|\n|\r)/g, ' ').slice(0, 180);

    await emailTransporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER || CONTACT_EMAIL,
      to: CONTACT_EMAIL,
      replyTo: email,
      subject: `FACE│SCIENT Contact: ${sanitizedSubject}`,
      text: `New message from ${name} <${email}>\n\nSubject: ${sanitizedSubject}\n\n${message}`,
      html: `
        <p><strong>New contact request received.</strong></p>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Subject:</strong> ${sanitizedSubject}</p>
        <p><strong>Message:</strong></p>
        <p style="white-space: pre-line;">${message}</p>
      `,
    });

    res.json({ message: 'Thanks for reaching out! We will get back to you shortly.' });
  } catch (error) {
    console.error('[CONTACT] Failed to send message:', error);
    res.status(500).json({ error: 'Unable to send your message right now. Please try again later.' });
  }
});

/**
 * GET /api/quota-status
 * Check current analysis quota usage for authenticated user
 */
app.get('/api/quota-status', authenticateUserMiddleware, async (req, res) => {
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
app.post('/api/check-quality', authenticateUserMiddleware, qualityCheckLimiter, async (req, res) => {
  try {
    const { imageData, mimeType } = req.body;
    
    if (!imageData || !mimeType) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData and mimeType',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate image data (throw mode for backward compatibility)
    validateImageData(imageData, true);
    
    // Strip EXIF metadata and sanitize image
    console.log('[SECURITY] Stripping EXIF metadata from quality check image');
    const processed = await processImageForAnalysis(imageData, mimeType);
    const sanitizedImageData = processed.base64;
    const sanitizedMimeType = processed.mimeType;

    // Call Gemini API using Vercel AI SDK (type-safe with Zod validation)
    const result = await callGeminiQualityCheckSDK({
      prompt: QUALITY_CHECK_PROMPT,
      imageData: sanitizedImageData,
      mimeType: sanitizedMimeType
    });
    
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
 * POST /api/detect-demographics
 * Automatically infer ethnicity and skin type using AI
 */
app.post('/api/detect-demographics', authenticateUserMiddleware, analysisLimiter, async (req, res) => {
  try {
    const { imageData, mimeType, imageUrl } = req.body || {};

    let sanitizedBase64 = null;
    let sanitizedMimeType = null;

    if (imageData && mimeType) {
      try {
        const processed = await processImageForAnalysis(imageData, mimeType);
        sanitizedBase64 = processed.base64;
        sanitizedMimeType = processed.mimeType;
      } catch (error) {
        console.error('[DEMOGRAPHICS] Provided image payload invalid:', error);
        return res.status(400).json({
          status: 'invalid-image',
          error: 'Provided image data could not be processed. Please supply a valid image.',
        });
      }
    } else {
      const fallbackUrl = imageUrl
        || await getLatestAnalysisImageUrl(req.user.id)
        || await getProfileAvatarUrl(req.user.id);

      if (!fallbackUrl) {
        return res.status(202).json({
          status: 'pending',
          message: 'No reference image available yet. Upload a clear, front-facing photo to enable automatic detection.',
        });
      }

      try {
        const downloaded = await fetchImageAsBase64(fallbackUrl);
        const processed = await processImageForAnalysis(downloaded.base64, downloaded.mimeType);
        sanitizedBase64 = processed.base64;
        sanitizedMimeType = processed.mimeType;
      } catch (error) {
        console.error('[DEMOGRAPHICS] Failed to process reference image:', error);
        return res.status(202).json({
          status: 'pending',
          message: 'Unable to process the reference image. Please upload a new, well-lit portrait to continue.',
        });
      }
    }

    if (!sanitizedBase64 || !sanitizedMimeType) {
      return res.status(500).json({
        status: 'error',
        error: 'Reference image unavailable for demographic detection.',
      });
    }

    const detection = await callGeminiDemographicDetectionSDK({
      prompt: DEMOGRAPHIC_DETECTION_PROMPT,
      imageData: sanitizedBase64,
      mimeType: sanitizedMimeType,
    });

    res.json({
      status: 'success',
      detection,
    });
  } catch (error) {
    console.error('[DEMOGRAPHICS] Detection error:', error);
    res.status(500).json({
      status: 'error',
      error: 'Failed to detect demographics. Please try again shortly.',
    });
  }
});

/**
 * POST /api/merge-face-shape
 * Merge MediaPipe face shape detection with existing analysis report
 */
app.post('/api/merge-face-shape', authenticateUserMiddleware, async (req, res) => {
  try {
    const { reportId, faceShape, confidence, measurements, processingTime } = req.body;

    // Validate request data
    try {
      FaceShapeMergeRequestSchema.parse({
        reportId,
        faceShape,
        confidence,
        measurements,
        processingTime
      });
    } catch (validationError) {
      console.error('[MERGE] Validation error:', validationError);
      return res.status(400).json({
        status: 'error',
        error: 'Invalid face shape data format',
        details: validationError.message
      });
    }

    // Verify report belongs to user
    const { data: report, error: fetchError } = await supabase
      .from('analysis_reports')
      .select('id, user_id')
      .eq('id', reportId)
      .single();

    if (fetchError || !report) {
      console.error('[MERGE] Report not found:', reportId);
      return res.status(404).json({
        status: 'error',
        error: 'Analysis report not found'
      });
    }

    if (report.user_id !== req.user.id) {
      console.error('[MERGE] Unauthorized access attempt:', {
        reportId,
        userId: req.user.id,
        reportUserId: report.user_id
      });
      return res.status(403).json({
        status: 'error',
        error: 'Unauthorized access to report'
      });
    }

    // CRITICAL: Also update analysis_data.demographics to include MediaPipe face shape
    // This ensures Report Detail page can display demographics correctly
    const { data: currentReport } = await supabase
      .from('analysis_reports')
      .select('analysis_data')
      .eq('id', reportId)
      .single();

    const analysisData = currentReport?.analysis_data || {};
    const existingDemographics = analysisData.demographics || {};
    
    // Merge MediaPipe face shape into demographics object
    const updatedDemographics = {
      ...existingDemographics,
      faceShape: faceShape,
      faceShapeConfidence: confidence,
      faceShapeMeasurements: measurements
    };
    
    analysisData.demographics = updatedDemographics;

    // Update report with face shape data (including landmarks)
    const updateData = {
      face_shape: faceShape,
      face_shape_confidence: confidence,
      face_shape_measurements: measurements,
      face_shape_method: 'mediapipe',
      analysis_data: analysisData,  // Update JSONB with merged demographics
      updated_at: new Date().toISOString()
    };

    // Include landmarks if available
    if (req.body.landmarks && Array.isArray(req.body.landmarks)) {
      updateData.face_shape_landmarks = req.body.landmarks;
      console.log('[MERGE] Including', req.body.landmarks.length, 'landmarks');
    }

    const { error: updateError } = await supabase
      .from('analysis_reports')
      .update(updateData)
      .eq('id', reportId);

    if (updateError) {
      console.error('[MERGE] Database update failed:', updateError);
      return res.status(500).json({
        status: 'error',
        error: 'Failed to update analysis report'
      });
    }

    console.log('[MERGE] Face shape merged successfully:', {
      reportId,
      faceShape,
      confidence,
      processingTime: processingTime ? `${processingTime.toFixed(0)}ms` : 'N/A'
    });

    res.json({
      status: 'success',
      message: 'Face shape data merged successfully',
      data: {
        reportId,
        faceShape,
        confidence,
        method: 'mediapipe'
      }
    });

  } catch (error) {
    console.error('[MERGE] Unexpected error:', error);
    res.status(500).json({
      status: 'error',
      error: 'Failed to merge face shape data. Please try again.'
    });
  }
});

/**
 * POST /api/analyze
 * Perform facial analysis using Gemini AI
 */
app.post('/api/analyze', authenticateUserMiddleware, analysisLimiter, async (req, res) => {
  try {
    const { imageData, mimeType, faceData } = req.body;

    if (!imageData || !mimeType) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData and mimeType',
        code: 'MISSING_FIELDS'
      });
    }

    // Log MediaPipe face data if available
    if (faceData) {
      console.log('[BACKEND] MediaPipe face data received:', {
        shape: faceData.shape,
        confidence: faceData.confidence,
        method: faceData.method,
        landmarksCount: faceData.landmarks?.length
      });
    } else {
      console.log('[BACKEND] No MediaPipe face data - using vision-only analysis');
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

    // Validate image data (throw mode for backward compatibility)
    validateImageData(imageData, true);
    
    // Strip EXIF metadata and sanitize image
    console.log('[SECURITY] Stripping EXIF metadata from analysis image');
    const processed = await processImageForAnalysis(imageData, mimeType);
    const sanitizedImageData = processed.base64;
    const sanitizedMimeType = processed.mimeType;

    // Fetch user profile for demographic-specific analysis
    let userProfile = null;
    try {
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('age, gender, ethnicity, skin_type, lifestyle_factors, health_goals')
        .eq('id', req.user.id)
        .single();
      
      if (!profileError && profile) {
        userProfile = profile;
        console.log('[BACKEND] User profile loaded for personalized analysis');
      }
    } catch (profileErr) {
      console.log('[BACKEND] Profile fetch failed, continuing without demographics:', profileErr);
    }

    // Inject user profile into prompt for personalized analysis
    let personalizedPrompt = injectProfileIntoPrompt(COMBINED_ANALYSIS_PROMPT, userProfile);

    // Inject MediaPipe face data into prompt if available
    if (faceData && faceData.measurements) {
      personalizedPrompt = injectFaceDataIntoPrompt(personalizedPrompt, faceData);
    }

    // PROJECT PHOENIX: Upload image to Supabase Storage first
    const imageBuffer = Buffer.from(sanitizedImageData, 'base64');
    const fileExtension = sanitizedMimeType === 'image/png' ? 'png' : sanitizedMimeType === 'image/webp' ? 'webp' : 'jpg';
    const storagePath = `${req.user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExtension}`;
    const STORAGE_BUCKET = 'analysis-photos';

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, imageBuffer, {
        contentType: sanitizedMimeType,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('[BACKEND] Failed to upload analysis image:', uploadError);
      return res.status(500).json({
        error: 'Failed to process analysis image. Please try again.',
        code: 'IMAGE_UPLOAD_FAILED',
      });
    }

    const { data: publicUrlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    const imagePublicUrl = publicUrlData?.publicUrl || null;

    // Call Gemini API using Vercel AI SDK (type-safe with Zod validation)
    // COMBINED ANALYSIS: Returns BOTH Legacy (clinical) + Signature (celebratory) in one call
    const result = await callGeminiCombinedAnalysisSDK({
      prompt: personalizedPrompt,
      imageData: sanitizedImageData,
      mimeType: sanitizedMimeType
    });
    
    // CRITICAL DEBUG: Log actual Gemini response
    console.log('[BACKEND] Gemini Combined Analysis returned:', {
      legacyScore: result.legacy?.abs,
      legacyPercentile: result.legacy?.percentile,
      legacyFeaturesCount: result.legacy?.features?.length,
      legacyTopActionsCount: result.legacy?.topActions?.length,
      signatureArchetype: result.signature?.aestheticArchetype,
      signatureTraitsCount: result.signature?.signatureTraits?.length,
      hasBothFormats: !!(result.legacy && result.signature)
    });

    // Persist report to database
    // Extract scores from legacy analysis for database columns
    const insertPayload = {
      user_id: req.user.id,
      image_url: imagePublicUrl,
      overall_score: result.legacy?.abs || 0,           // From legacy.abs
      percentile: result.legacy?.percentile || null,     // From legacy.percentile
      attractiveness_score: result.legacy?.sexualAppeal || 0,  // From legacy.sexualAppeal
      facial_harmony: result.legacy?.shortTerm || 0,     // From legacy.shortTerm
      skin_quality: result.legacy?.longTerm || 0,        // From legacy.longTerm
      analysis_data: result,  // Save BOTH legacy + signature in analysis_data JSON
      playbook_data: null,
    };

    const { data: insertedReport, error: insertError } = await supabase
      .from('analysis_reports')
      .insert([insertPayload])
      .select()
      .single();

    if (insertError) {
      console.error('[BACKEND] Failed to save analysis report:', insertError);
      // Cleanup uploaded image
      try {
        await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
      } catch (cleanupError) {
        console.error('[BACKEND] Failed to cleanup uploaded image:', cleanupError);
      }

      return res.status(500).json({
        error: 'Failed to save analysis report. Please try again.',
        code: 'REPORT_SAVE_FAILED',
      });
    }
    
    logSecurityEvent('signature_analysis_completed', {
      archetype: result.aestheticArchetype,
      reportId: insertedReport.id,
    }, req.user.id);
    
    // Return formatted response for frontend
    res.json({
      reportId: insertedReport.id,
      imageUrl: imagePublicUrl,
      analysis: result
    });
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
app.post('/api/generate-transformation', authenticateUserMiddleware, transformationLimiter, async (req, res) => {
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
    
    // Validate image data (throw mode for backward compatibility)
    validateImageData(imageData, true);
    
    let creditsRemaining = null;
    const creditsUnlimited = disableTransformationLimits;

    if (!disableTransformationLimits) {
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
          creditsRemaining: 0,
          creditsUnlimited: false
        });
      }

      creditsRemaining = creditCheck?.[0]?.credits_remaining ?? null;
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
    
    let transformationResult = null;
    let modelVersion = 'gemini-2.5-flash-image';

    if (useKieImage) {
      try {
        console.log('[TRANSFORMATION] Attempting generation via KIE google/nano-banana-edit');
        const kieResult = await generateKieImageTransformation({
          prompt,
          imageData: sanitizedImageData,
          mimeType: sanitizedMimeType,
          userId: req.user.id,
        });

        if (kieResult?.success && kieResult?.imageData) {
          transformationResult = kieResult;
          modelVersion = 'kie.ai-google/nano-banana-edit';
          console.log('[TRANSFORMATION] KIE generation succeeded', {
            taskId: kieResult?.meta?.taskId,
            resultUrl: kieResult?.meta?.resultUrls?.[0],
          });
        }
      } catch (kieError) {
        console.error('[TRANSFORMATION] KIE generation failed, falling back to Gemini:', kieError);
      }
    }

    if (!transformationResult) {
      console.log('[TRANSFORMATION] Calling Gemini 2.5 Flash Image API...');
      transformationResult = await callGeminiTransformationSDK({
        prompt,
        imageData: sanitizedImageData,
        mimeType: sanitizedMimeType
      });
      modelVersion = 'gemini-2.5-flash-image';
    }

    // Validate that we received image data
    if (!transformationResult.success || !transformationResult.imageData) {
      throw new Error('No image returned from transformation service');
    }

    const generatedImageBase64 = transformationResult.imageData;
    console.log('[TRANSFORMATION] Image generated successfully:', {
      mimeType: transformationResult.mimeType,
      dataLength: generatedImageBase64.length,
      hasTextResponse: !!transformationResult.textResponse
    });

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
        model_version: modelVersion
      })
      .select()
      .single();
    
    if (saveError) {
      console.error('Failed to save transformation:', saveError);
    }
    
    // Increment user's usage counter
    if (!disableTransformationLimits) {
      const { error: incrementError } = await supabase
        .rpc('increment_transformation_usage', { p_user_id: req.user.id });
      
      if (incrementError) {
        console.error('Failed to increment usage:', incrementError);
      }
    }
    
    if (!disableTransformationLimits) {
      const { data: updatedCredits } = await supabase
        .rpc('check_transformation_credits', { p_user_id: req.user.id });

      creditsRemaining = updatedCredits?.[0]?.credits_remaining ?? creditsRemaining;
    }
    
    logSecurityEvent('transformation_generated', {
      appliedFeatures,
      durationMs: generationDuration,
      creditsRemaining: creditsRemaining ?? 0,
      creditsUnlimited
    }, req.user.id);
    
    res.json({
      success: true,
      originalImage: sanitizedImageData,
      generatedImage: generatedImageBase64,
      appliedImprovements: appliedFeatures,
      generationDuration,
      creditsRemaining,
      creditsUnlimited,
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
app.post('/api/timeline/generate', authenticateUserMiddleware, async (req, res) => {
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
        // Call Gemini using Vercel AI SDK
        const parsed = await callGeminiAgingForecastSDK({ prompt: stagePrompt });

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
app.get('/api/timeline/:reportId', authenticateUserMiddleware, async (req, res) => {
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
app.post('/api/timeline/simulate-habit', authenticateUserMiddleware, async (req, res) => {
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

    // Use Gemini to calculate impact using Vercel AI SDK
    const prompt = `Given this facial analysis: ${JSON.stringify(report.analysis_data)},
    and these habit changes: ${JSON.stringify(habitChanges)},
    calculate the projected impact on facial metrics. Return JSON with: score_delta, affected_metrics, timeline_acceleration.`;

    const simulation = await callGeminiHabitImpactSDK({ prompt });

    res.json({ success: true, simulation });
  } catch (error) {
    console.error('Habit simulation error:', error);
    res.status(500).json({ error: 'Failed to simulate habit changes' });
  }
});

/**
 * POST /api/kie/callback
 * Optional webhook endpoint for KIE task notifications
 */
app.post('/api/kie/callback', async (req, res) => {
  try {
    const payload = req.body;

    console.log('[KIE CALLBACK] Received payload', {
      code: payload?.code,
      taskId: payload?.data?.taskId,
      state: payload?.data?.state,
    });

    // TODO: Persist callback data if asynchronous processing is required

    res.status(200).json({ status: 'received' });
  } catch (error) {
    console.error('[KIE CALLBACK] Error handling callback:', error);
    res.status(500).json({ error: 'Callback handling failed' });
  }
});

// ============================================
// FEATURE 2: PRODUCT MARKETPLACE ENDPOINTS
// ============================================

/**
 * GET /api/products/recommendations/:reportId
 * Get AI-curated product recommendations
 */
app.get('/api/products/recommendations/:reportId', authenticateUserMiddleware, async (req, res) => {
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

    // Use Gemini to match products to analysis using Vercel AI SDK
    const matchPrompt = `Given this facial analysis: ${JSON.stringify(report.analysis_data)},
    rank these products by relevance: ${JSON.stringify(products)}.
    Return array of {product_id, harmony_match_score (0-100), reason}.`;

    const recommendations = await callGeminiProductRecommendationsSDK({ prompt: matchPrompt });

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
app.post('/api/products/:productId/click', authenticateUserMiddleware, async (req, res) => {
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
app.post('/api/products/:productId/review', authenticateUserMiddleware, async (req, res) => {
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
app.get('/api/groups', authenticateUserMiddleware, async (req, res) => {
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
app.post('/api/groups', authenticateUserMiddleware, async (req, res) => {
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
app.post('/api/groups/:groupId/join', authenticateUserMiddleware, async (req, res) => {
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
app.post('/api/groups/:groupId/posts', authenticateUserMiddleware, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { postType, content, beforeImage, afterImage, metricDelta } = req.body;

    if (!content || !postType) {
      return res.status(400).json({ error: 'Content and postType required' });
    }

    // AI moderation check using Vercel AI SDK
    const moderationPrompt = `Rate this community post for appropriateness (0-1): "${content}". Return JSON with {score, flagged, reason}.`;
    const modResult = await callGeminiModerationSDK({ prompt: moderationPrompt });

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
app.post('/api/forecast/generate', authenticateUserMiddleware, async (req, res) => {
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

    // Generate forecast using Gemini with Vercel AI SDK
    const forecastPrompt = `Based on this facial analysis: ${JSON.stringify(report.analysis_data)},
    project facial changes after ${forecastYears} years. Return JSON with:
    baseline_metrics, projected_metrics, risk_factors (array), prevention_plan (array).`;

    const forecast = await callGeminiAgingForecastFullSDK({ prompt: forecastPrompt });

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
app.get('/api/forecast/:reportId', authenticateUserMiddleware, async (req, res) => {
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
app.post('/api/habits/track', authenticateUserMiddleware, async (req, res) => {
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
app.get('/api/habits/:userId', authenticateUserMiddleware, async (req, res) => {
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
