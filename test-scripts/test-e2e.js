const PDFDocument = require('pdfkit');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const path = require('path');

const API_URL = 'http://localhost:5000/api';
let authToken = '';
let orgId = '';

const api = axios.create({ baseURL: API_URL });
api.interceptors.request.use((config) => {
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

async function createTestPDF() {
  return new Promise((resolve) => {
    const doc = new PDFDocument();
    const filePath = path.join(__dirname, 'test-company-docs.pdf');
    doc.pipe(fs.createWriteStream(filePath));
    doc.fontSize(25).text('NexusAI Corp Employee Handbook', 100, 100);
    doc.fontSize(12).text('\n\nWelcome to NexusAI! Our company is dedicated to building the future of support systems. Our headquarters is located in San Francisco, California. The CEO is Jane Doe.');
    // Add some random text to make it longer
    for (let i = 0; i < 200; i++) {
      doc.text(`This is paragraph ${i} which details that employees get 20 days of paid time off (PTO) per year and can work remotely on Fridays.`);
    }
    doc.end();
    
    // wait a bit for file stream to finish
    setTimeout(() => resolve(filePath), 1000);
  });
}

async function runTests() {
  console.log('--- Starting E2E Tests ---');
  try {
    const randomSuffix = Math.random().toString(36).substring(7);
    const email = `test-${randomSuffix}@example.com`;

    // 1. Register & Login
    console.log(`\n1. Registering user: ${email}...`);
    const regRes = await api.post('/auth/register', {
      name: 'Test User',
      email,
      password: 'Password123!',
      organizationName: `Test Org ${randomSuffix}`
    });
    console.log('Registration success!');

    const loginRes = await api.post('/auth/login', {
      email,
      password: 'Password123!'
    });
    authToken = loginRes.data.data.accessToken;
    orgId = loginRes.data.data.user.organizationId;
    console.log(`Login success! OrgId: ${orgId}`);

    // 2. Create and Upload PDF
    console.log('\n2. Creating and Uploading PDF...');
    const pdfPath = await createTestPDF();
    const formData = new FormData();
    formData.append('file', fs.createReadStream(pdfPath));
    
    const uploadRes = await api.post('/documents/upload', formData, {
      headers: { ...formData.getHeaders() }
    });
    let docId = uploadRes.data.data.document._id;
    console.log(`Document uploaded! ID: ${docId}`);

    // 3. Poll for processing completion
    console.log('\n3. Polling for RAG processing completion...');
    let processed = false;
    for (let i = 0; i < 15; i++) {
      const docsRes = await api.get('/documents');
      const doc = docsRes.data.data.documents.find(d => d._id === docId);
      if (doc && doc.status === 'ready') {
        console.log(`Document is fully processed and embedded! Chunks created: ${doc.chunkCount}`);
        processed = true;
        break;
      }
      if (doc && doc.status === 'error') {
        console.error('Document processing failed.');
        return;
      }
      console.log('Still processing... waiting 3s');
      await new Promise(r => setTimeout(r, 3000));
    }

    if (!processed) {
      console.error('Timed out waiting for processing.');
      return;
    }

    // 4. Test RAG / Chat endpoint
    console.log('\n4. Testing Live Chat & RAG Pipeline...');
    const customerId = 'cust_' + randomSuffix;
    
    // Init chat
    const initRes = await api.post('/chat/init', { orgId, customerId });
    const conversationId = initRes.data.data.conversation._id;
    console.log(`Chat initialized! Conversation ID: ${conversationId}`);

    // Customer asks question
    const question = "Where is the company headquarters located?";
    console.log(`\nCustomer asks: "${question}"`);
    
    await api.post(`/chat/${conversationId}/messages`, {
      content: question,
      customerId
    });

    // Poll for AI reply
    let botReply = null;
    for (let i = 0; i < 10; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const historyRes = await api.get(`/chat/${conversationId}/messages`);
      const messages = historyRes.data.data.messages;
      botReply = messages.reverse().find(m => m.senderType === 'bot');
      if (botReply) break;
    }

    console.log(`\nAI Reply: "${botReply?.content}"`);

    if (botReply?.content.includes('San Francisco')) {
      console.log('✅ RAG PIPELINE WORKING! AI successfully retrieved the answer.');
    } else {
      console.log('❌ RAG PIPELINE FAILED! AI did not retrieve the expected answer.');
    }

    // 5. Test Analytics
    console.log('\n5. Testing Analytics...');
    const statsRes = await api.get('/analytics/overview');
    console.log('Analytics stats:', statsRes.data.data.stats);
    console.log('✅ Analytics working!');

  } catch (err) {
    console.error('Test failed with error:');
    if (err.response) {
      console.error(err.response.data);
    } else {
      console.error(err.message);
    }
  }
}

runTests();
