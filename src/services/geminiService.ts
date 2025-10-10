const GEMINI_API_KEY = 'AIzaSyCKckutvjHJT39fQlB6l293A-uxklLgvw8';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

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

export interface FeatureAnalysis {
  name: string;
  score: number;
  z: number;
  measured: string;
  goldilocks: string;
  harmony: string;
  leverage: string;
}

export interface TopAction {
  action: string;
  impact: number;
}

export interface AnalysisResult {
  abs: number;
  percentile: number;
  shortTerm: number;
  longTerm: number;
  sexualAppeal: number;
  weakLink: string;
  weakLinkScore: number;
  features: FeatureAnalysis[];
  topActions: TopAction[];
  shortTermTweaks: string[];
  longTermTweaks: string[];
  citations: string[];
  uncertainty: string;
}

export async function analyzeImage(imageFile: File): Promise<AnalysisResult> {
  const base64Image = await fileToBase64(imageFile);

  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: SYSTEM_PROMPT
          },
          {
            inline_data: {
              mime_type: imageFile.type,
              data: base64Image
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.4,
      topK: 32,
      topP: 1,
      maxOutputTokens: 4096,
    }
  };

  const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMsg = errorData?.error?.message || response.statusText;
    throw new Error(`Gemini API error: ${errorMsg}`);
  }

  const data = await response.json();
  
  if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
    throw new Error('No response from Gemini');
  }
  
  const textResponse = data.candidates[0].content.parts[0].text;

  const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Invalid response format from Gemini');
  }

  const result = JSON.parse(jsonMatch[0]);
  return result;
}

export async function checkImageQuality(imageFile: File): Promise<{ valid: boolean; reason?: string }> {
  const base64Image = await fileToBase64(imageFile);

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
          {
            text: qualityPrompt
          },
          {
            inline_data: {
              mime_type: imageFile.type,
              data: base64Image
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 256,
    }
  };

  const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMsg = errorData?.error?.message || response.statusText;
    throw new Error(`Quality check error: ${errorMsg}`);
  }

  const data = await response.json();
  
  if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
    throw new Error('No response from quality check');
  }
  
  const textResponse = data.candidates[0].content.parts[0].text;

  const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Invalid quality check response');
  }

  return JSON.parse(jsonMatch[0]);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = error => reject(error);
  });
}
