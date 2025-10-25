/**
 * Image Quality Check Prompt
 * Single source of truth for quality validation
 */

export const QUALITY_CHECK_PROMPT = `Analyze this image for facial analysis quality check. Return ONLY a JSON object with this structure:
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

