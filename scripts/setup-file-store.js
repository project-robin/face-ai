// scripts/setup-file-store.js
import { GoogleGenerativeAI } from '@google/generative-ai';
import 'dotenv/config';

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
if (!apiKey) {
  throw new Error('Gemini API key not found in environment variables.');
}

const genAI = new GoogleGenerativeAI(apiKey);
const fileSearch = genAI.getFileSearch();

async function createStore() {
  console.log('Creating a new File Search Store...');
  try {
    const fileSearchStore = await fileSearch.createFileSearchStore({
      displayName: 'face-ai-knowledge-base',
    });
    console.log('Successfully created File Search Store:');
    console.log(`ID: ${fileSearchStore.name}`);
    console.log(`Display Name: ${fileSearchStore.displayName}`);
    console.log('\nACTION REQUIRED:');
    console.log('Please add the following line to your .env file:');
    console.log(`FILE_SEARCH_STORE_ID=${fileSearchStore.name}`);
  } catch (e) {
    console.error('Failed to create file search store:', e);
  }
}

createStore();
