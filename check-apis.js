import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, 'backend/.env') });

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const client = new GoogleGenAI({ apiKey });

console.log('\nFiles API methods:');
if (client.files) {
  console.log('files properties:', Object.keys(client.files));
  console.log('files methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(client.files)));
}

console.log('\nModels API methods:');
if (client.models) {
  console.log('models properties:', Object.keys(client.models));
  const proto = Object.getPrototypeOf(client.models);
  console.log('models methods:', Object.getOwnPropertyNames(proto).filter(m => m !== 'constructor'));
}
