import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

async function testLLM() {
  console.log('--- Testing LLM (gemini-2.5-flash) ---');
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const result = await model.generateContent('Say hello in one sentence.');
  console.log('result.response type:', typeof result.response);
  console.log('result.response.text() type:', typeof result.response.text());
  
  const textResult = result.response.text();
  console.log('text() returned:', JSON.stringify(textResult));
  
  // Check if it's a promise
  if (textResult instanceof Promise) {
    console.log('text() IS a Promise! Awaiting...');
    const resolved = await textResult;
    console.log('Resolved value:', JSON.stringify(resolved));
  } else {
    console.log('text() is NOT a promise, it is a:', typeof textResult);
  }
}

async function testEmbedding() {
  console.log('\n--- Testing Embedding (gemini-embedding-2) ---');
  const model = genAI.getGenerativeModel({ model: 'gemini-embedding-2' });
  const result = await model.embedContent('Hello world');
  console.log('Embedding length:', result.embedding.values.length);
  console.log('First 5 values:', result.embedding.values.slice(0, 5));
}

async function run() {
  try {
    await testEmbedding();
    await testLLM();
  } catch (err: any) {
    console.error('Error:', err.message);
    console.error('Full error:', err);
  }
}

run();
