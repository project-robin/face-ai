// api/file-search/upload.js
import { formidable } from 'formidable';
import { uploadFileToStore } from '../../shared/gemini/geminiFileSearchClient.js';

// Disable the default body parser for this route so formidable can parse the stream.
export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const form = formidable({});

  try {
    const [fields, files] = await form.parse(req);
    
    const file = files.file?.[0];
    const displayName = fields.displayName?.[0] || file?.originalFilename || 'Untitled File';

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    // Use the temporary path provided by formidable
    const tempFilePath = file.filepath;

    // Asynchronously upload and index the file, without making the client wait
    uploadFileToStore(tempFilePath, displayName)
      .then(() => {
        console.log(`Successfully queued ${displayName} for indexing.`);
      })
      .catch(err => {
        // Log the error on the server, as the client has already received a response
        console.error(`Failed to index file '${displayName}':`, err);
      });

    // Immediately respond to the client that the upload is being processed.
    // The actual indexing happens in the background.
    res.status(202).json({ 
      message: 'File upload received and is being processed for indexing.',
      fileName: displayName,
    });

  } catch (error) {
    console.error('File upload processing error:', error);
    res.status(500).json({ error: 'Failed to process file upload.' });
  }
}
