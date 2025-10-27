Restarting 'server.js'
✅ Secure backend server running on port 3001
🔒 CORS enabled for: http://localhost:5173
🛡️  Security features: Helmet, Rate Limiting, JWT Auth
[SECURITY] Stripping EXIF metadata from quality check image
[SECURITY] Stripping EXIF metadata from analysis image
[IMAGE PROCESSOR] Processed image: { hadExif: false, originalDimensions: '864x1184', format: 'png' }
[IMAGE PROCESSOR] Processed image: { hadExif: false, originalDimensions: '864x1184', format: 'png' }
[BACKEND] User profile loaded for personalized analysis
[SECURITY] 2025-10-26T20:29:08.945Z - quality_check_completed { userId: '700a8e65-fb59-4ebe-a2d8-1463f896d56c', valid: true }
[SECURITY] Stripping EXIF metadata from analysis image
[IMAGE PROCESSOR] Processed image: { hadExif: false, originalDimensions: '864x1184', format: 'png' }
[BACKEND] User profile loaded for personalized analysis
[BACKEND] Gemini API returned: {
  abs: 40,
  percentile: 40,
  shortTerm: 48,
  longTerm: 51,
  sexualAppeal: 48,
  weakLink: 'Jawline & Lower Third',
  featuresCount: 8,
  topActionsCount: 4
}
[SECURITY] 2025-10-26T20:29:42.501Z - analysis_completed { userId: '700a8e65-fb59-4ebe-a2d8-1463f896d56c', abs_score: 40 }
[BACKEND] Gemini API returned: {
  abs: 38,
  percentile: 20,
  shortTerm: 43,
  longTerm: 56,
  sexualAppeal: 50,
  weakLink: 'Jawline & Lower Third',
  featuresCount: 8,
  topActionsCount: 4
}
[SECURITY] 2025-10-26T20:29:48.710Z - analysis_completed { userId: '700a8e65-fb59-4ebe-a2d8-1463f896d56c', abs_score: 38 }
[TRANSFORMATION] Stripping EXIF from original image
[IMAGE PROCESSOR] Processed image: { hadExif: false, originalDimensions: '864x1184', format: 'png' }
[TRANSFORMATION] Generating transformation: {
  userId: '700a8e65-fb59-4ebe-a2d8-1463f896d56c',
  appliedFeatures: [
    'Facial Proportions (Thirds/Fifths)',
    'Symmetry',
    'Canthal Tilt',
    'Jawline & Lower Third',
    'Midface & Cheekbones',
    'Nose',
    'Eye Area',
    'Lips & Mouth',
    'Facial Structure',
    'Skin Quality'
  ],
  improvementsCount: 10
}
Vercel AI SDK Transformation error: RetryError [AI_RetryError]: Failed after 3 attempts. Last error: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
Please retry in 44.781062091s.
    at _retryWithExponentialBackoff (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1732:13)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)
    at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2253:34)
    at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
    at async generateText (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2198:12)
    at async callGeminiTransformationSDK (file:///D:/building%20apps/face%20ai/face-ai-dev/shared/gemini/geminiClientSDK.js:156:20)
    at async file:///D:/building%20apps/face%20ai/face-ai-dev/backend/server.js:433:36 {
  cause: undefined,
  reason: 'maxRetriesExceeded',
  errors: [
    APICallError [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0
    Please retry in 52.333111126s.
        at file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/provider-utils/dist/index.mjs:856:14
        at process.processTicksAndRejections (node:internal/process/task_queues:105:5)
        at async postToApi (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/provider-utils/dist/index.mjs:708:28)
        at async GoogleGenerativeAILanguageModel.doGenerate (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/google/dist/index.mjs:874:9)
        at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2295:34)
        at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
        at async _retryWithExponentialBackoff (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1720:12)
        at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2253:34)
        at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
        at async generateText (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2198:12) {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0\\nPlease retry in 52.333111126s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-2.5-flash-preview-image"\n' +
        '            }\n' +
        '          },\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-2.5-flash-preview-image"\n' +
        '            }\n' +
        '          },\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_input_token_count",\n' +
        '            "quotaId": "GenerateContentInputTokensPerModelPerMinute-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-2.5-flash-preview-image"\n' +
        '            }\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://ai.google.dev/gemini-api/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "52s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object],
      [Symbol(vercel.ai.error)]: true,
      [Symbol(vercel.ai.error.AI_APICallError)]: true
    },
    APICallError [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0
    Please retry in 49.579204422s.
        at file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/provider-utils/dist/index.mjs:856:14
        at process.processTicksAndRejections (node:internal/process/task_queues:105:5)
        at async postToApi (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/provider-utils/dist/index.mjs:708:28)
        at async GoogleGenerativeAILanguageModel.doGenerate (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/google/dist/index.mjs:874:9)
        at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2295:34)
        at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
        at async _retryWithExponentialBackoff (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1720:12)
        at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2253:34)
        at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
        at async generateText (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2198:12) {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0\\nPlease retry in 49.579204422s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "model": "gemini-2.5-flash-preview-image",\n' +
        '              "location": "global"\n' +
        '            }\n' +
        '          },\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-2.5-flash-preview-image"\n' +
        '            }\n' +
        '          },\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_input_token_count",\n' +
        '            "quotaId": "GenerateContentInputTokensPerModelPerMinute-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "model": "gemini-2.5-flash-preview-image",\n' +
        '              "location": "global"\n' +
        '            }\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://ai.google.dev/gemini-api/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "49s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object],
      [Symbol(vercel.ai.error)]: true,
      [Symbol(vercel.ai.error.AI_APICallError)]: true
    },
    APICallError [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
    Please retry in 44.781062091s.
        at file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/provider-utils/dist/index.mjs:856:14
        at process.processTicksAndRejections (node:internal/process/task_queues:105:5)
        at async postToApi (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/provider-utils/dist/index.mjs:708:28)
        at async GoogleGenerativeAILanguageModel.doGenerate (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/google/dist/index.mjs:874:9)
        at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2295:34)
        at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
        at async _retryWithExponentialBackoff (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1720:12)
        at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2253:34)
        at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
        at async generateText (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2198:12) {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\\nPlease retry in 44.781062091s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_input_token_count",\n' +
        '            "quotaId": "GenerateContentInputTokensPerModelPerMinute-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-2.5-flash-preview-image"\n' +
        '            }\n' +
        '          },\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-2.5-flash-preview-image"\n' +
        '            }\n' +
        '          },\n' +
        '          {\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-2.5-flash-preview-image"\n' +
        '            }\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://ai.google.dev/gemini-api/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "44s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object],
      [Symbol(vercel.ai.error)]: true,
      [Symbol(vercel.ai.error.AI_APICallError)]: true
    }
  ],
  lastError: APICallError [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.
  * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0
  * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
  * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
  Please retry in 44.781062091s.
      at file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/provider-utils/dist/index.mjs:856:14
      at process.processTicksAndRejections (node:internal/process/task_queues:105:5)
      at async postToApi (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/provider-utils/dist/index.mjs:708:28)
      at async GoogleGenerativeAILanguageModel.doGenerate (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/@ai-sdk/google/dist/index.mjs:874:9)
      at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2295:34)
      at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
      at async _retryWithExponentialBackoff (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1720:12)
      at async fn (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2253:34)
      at async file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:1569:22
      at async generateText (file:///D:/building%20apps/face%20ai/face-ai-dev/node_modules/ai/dist/index.mjs:2198:12) {
    cause: undefined,
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',
    requestBodyValues: {
      generationConfig: [Object],
      contents: [Array],
      systemInstruction: undefined,
      safetySettings: undefined,
      tools: undefined,
      toolConfig: undefined,
      cachedContent: undefined,
      labels: undefined
    },
    statusCode: 429,
    responseHeaders: {
      'alt-svc': 'h3=":443"; ma=2592000,h3-29=":443"; ma=2592000',
      'content-encoding': 'gzip',
      'content-type': 'application/json; charset=UTF-8',
      date: 'Sun, 26 Oct 2025 20:30:15 GMT',
      server: 'scaffolding on HTTPServer2',
      'server-timing': 'gfet4t7; dur=659',
      'transfer-encoding': 'chunked',
      vary: 'Origin, X-Origin, Referer',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
      'x-xss-protection': '0'
    },
    responseBody: '{\n' +
      '  "error": {\n' +
      '    "code": 429,\n' +
      '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\\nPlease retry in 44.781062091s.",\n' +
      '    "status": "RESOURCE_EXHAUSTED",\n' +
      '    "details": [\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
      '        "violations": [\n' +
      '          {\n' +
      '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_input_token_count",\n' +
      '            "quotaId": "GenerateContentInputTokensPerModelPerMinute-FreeTier",\n' +
      '            "quotaDimensions": {\n' +
      '              "location": "global",\n' +
      '              "model": "gemini-2.5-flash-preview-image"\n' +
      '            }\n' +
      '          },\n' +
      '          {\n' +
      '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
      '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
      '            "quotaDimensions": {\n' +
      '              "location": "global",\n' +
      '              "model": "gemini-2.5-flash-preview-image"\n' +
      '            }\n' +
      '          },\n' +
      '          {\n' +
      '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
      '            "quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier",\n' +
      '            "quotaDimensions": {\n' +
      '              "location": "global",\n' +
      '              "model": "gemini-2.5-flash-preview-image"\n' +
      '            }\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
      '        "links": [\n' +
      '          {\n' +
      '            "description": "Learn more about Gemini API quotas",\n' +
      '            "url": "https://ai.google.dev/gemini-api/docs/rate-limits"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
      '        "retryDelay": "44s"\n' +
      '      }\n' +
      '    ]\n' +
      '  }\n' +
      '}\n',
    isRetryable: true,
    data: { error: [Object] },
    [Symbol(vercel.ai.error)]: true,
    [Symbol(vercel.ai.error.AI_APICallError)]: true
  },
  [Symbol(vercel.ai.error)]: true,
  [Symbol(vercel.ai.error.AI_RetryError)]: true
}
Transformation error: Error: Image transformation failed: Failed after 3 attempts. Last error: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
Please retry in 44.781062091s.
    at callGeminiTransformationSDK (file:///D:/building%20apps/face%20ai/face-ai-dev/shared/gemini/geminiClientSDK.js:174:11)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)
    at async file:///D:/building%20apps/face%20ai/face-ai-dev/backend/server.js:433:36
[SECURITY] 2025-10-26T20:30:11.305Z - transformation_failed {
  userId: '700a8e65-fb59-4ebe-a2d8-1463f896d56c',
  error: 'Image transformation failed: Failed after 3 attempts. Last error: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit.\n' +
    '* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_input_token_count, limit: 0\n' +
    '* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\n' +
    '* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0\n' +
    'Please retry in 44.781062091s.'
}