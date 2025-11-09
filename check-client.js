import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, 'backend/.env') });

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const client = new GoogleGenAI({ apiKey });

console.log('Client properties:', Object.keys(client));
console.log('\nClient methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(client)));
