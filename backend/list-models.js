import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.log("No API key found in .env");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(apiKey);

async function listModels() {
  try {
    // Actually, listModels is not directly exposed on GoogleGenerativeAI instance in the same way, but it is available via REST or experimental.
    // In newer SDK versions, we might need to fetch the models via fetch.
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await response.json();
    console.log(data);
  } catch (e) {
    console.error(e);
  }
}

listModels();
