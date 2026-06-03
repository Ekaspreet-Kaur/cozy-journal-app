const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:5001';
const JOURNAL_SERVICE_URL = process.env.JOURNAL_SERVICE_URL || 'http://localhost:5002';

app.use(cors());
app.use(express.json());

// Serve static files from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// 1. REVERSE PROXY: Auth Routes -> Route to http://localhost:5001
app.all('/api/auth/*', async (req, res) => {
  const targetUrl = `${AUTH_SERVICE_URL}${req.originalUrl}`;
  console.log(`[Gateway Proxy] Forwarding ${req.method} to Auth Service: ${targetUrl}`);

  try {
    const fetchOptions = {
      method: req.method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      fetchOptions.body = JSON.stringify(req.body);
    }

    const response = await fetch(targetUrl, fetchOptions);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('[Gateway Proxy] Error contacting Auth Service:', error.message);
    res.status(502).json({
      success: false,
      message: 'Oh dear! The Authentication Service seems to be offline at the moment.'
    });
  }
});

// 2. REVERSE PROXY: Journal Routes -> Route to http://localhost:5002
app.all('/api/journal/*', async (req, res) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Oh, you seem to have forgotten your diary key. Please log in!'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Verify token with Auth Microservice first
    console.log(`[Gateway Filter] Verifying token with Auth Service...`);
    const verifyResponse = await fetch(`${AUTH_SERVICE_URL}/api/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    });

    const verifyData = await verifyResponse.json();

    if (!verifyResponse.ok || !verifyData.success) {
      return res.status(401).json({
        success: false,
        message: 'Your diary key has expired, darling. Please log in again.'
      });
    }

    // Token is valid! Inject user identity header and proxy to Journal Service
    const username = verifyData.user.username;
    const targetUrl = `${JOURNAL_SERVICE_URL}${req.originalUrl}`;
    console.log(`[Gateway Proxy] Forwarding verified user "${username}" to Journal Service: ${targetUrl}`);

    const fetchOptions = {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'x-user-username': username // Injected identity header
      }
    };

    if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'DELETE') {
      fetchOptions.body = JSON.stringify(req.body);
    }

    const response = await fetch(targetUrl, fetchOptions);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('[Gateway Proxy] Error proxying to Journal Service:', error.message);
    res.status(502).json({
      success: false,
      message: 'Apologies! The Journal Service is currently daydreaming (offline).'
    });
  }
});

// Serve frontend home page
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log('\n======================================================');
  console.log(`✨🌸  COZY JOURNAL REVERSE PROXY GATEWAY ONLINE 🌸✨`);
  console.log(`       Main UI: http://localhost:${PORT}`);
  console.log('======================================================\n');
});