// api/file-search/query.js
import { queryFileStore } from '../../shared/gemini/geminiFileSearchClient.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { question } = req.body;

  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid "question" in request body.' });
  }

  try {
    const result = await queryFileStore(question);
    const response = result.response;
    
    // Extract the generated text and grounding metadata (citations)
    const text = response.text();
    const citations = response.candidates[0]?.groundingMetadata?.groundingAttributions;

    res.status(200).json({
      answer: text,
      citations: citations || [],
    });

  } catch (error) {
    console.error('File search query error:', error);
    res.status(500).json({ error: 'Failed to query file store.' });
  }
}
