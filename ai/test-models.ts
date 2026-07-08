import { GoogleGenerativeAI } from '@google/generative-ai';
import https from 'https';

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
  
  https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      const response = JSON.parse(data);
      console.log('All available models:');
      response.models.forEach((m: any) => {
        console.log(`- ${m.name}`);
      });
    });
  }).on('error', (err) => {
    console.error('Error:', err.message);
  });
}

listModels();
