/**
 * Image Quality Check Prompt
 * Single source of truth for quality validation
 */

export const QUALITY_CHECK_PROMPT = `Evaluate this photo to determine if it is acceptable for facial analysis. Return ONLY a JSON object with the following structure:
{
  "valid": true or false,
  "severity": "pass" | "warn" | "fail",
  "confidence": number (0-1, optional),
  "reason": "primary explanation (required when severity = \"fail\")",
  "issues": [
    {
      "type": "short category label (e.g., lighting, framing, blur)",
      "severity": "warning" | "critical",
      "message": "succinct explanation"
    }
  ]
}

Guidelines:
- Mark severity = "fail" (and valid = false) ONLY for critical blockers that make analysis impossible (e.g., face fully obscured, multiple faces, extreme blur, severe occlusion, profile view with no facial landmarks).
- Use severity = "warn" when the image is usable but could be improved (mild shadows, slight tilt, minor expression, moderate glasses glare, etc.). These should still set valid = true.
- Use severity = "pass" when the image is suitable with no noteworthy issues.
- Provide a confidence score when possible to help downstream decisions.
- Always include issues for any detected problems, even when severity = "warn".

Quality expectations for a "usable" photo:
- Single subject, mostly frontal (slight tilt acceptable if landmarks visible).
- Reasonable lighting (soft shadows allowed, avoid total darkness/overexposure).
- Face occupies a meaningful portion of the frame and is reasonably sharp.
- Minimal obstructions (light makeup, thin glasses acceptable; full sunglasses or masks are critical issues).

Return ONLY the JSON object, no markdown, no commentary.`;

