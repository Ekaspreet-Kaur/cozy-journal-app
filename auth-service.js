const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 5001;
const JWT_SECRET = 'cozy_vintage_secret_key_12345';
const USERS_FILE = path.join(__dirname, 'users.json');

app.use(cors());
app.use(express.json());

// Helper function to read users
function readUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) {
      fs.writeFileSync(USERS_FILE, JSON.stringify([]));
      return [];
    }
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (error) {
    console.error('Error reading users file:', error);
    return [];
  }
}

// Helper function to write users
function writeUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  } catch (error) {
    console.error('Error writing users file:', error);
  }
}

// 1. User Registration Endpoint
app.post('/api/auth/register', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Please provide both username and password.' });
  }

  const cleanedUsername = username.trim().toLowerCase();
  if (cleanedUsername.length < 3) {
    return res.status(400).json({ success: false, message: 'Username must be at least 3 characters long.' });
  }
  if (password.length < 4) {
    return res.status(400).json({ success: false, message: 'Password must be at least 4 characters long.' });
  }

  const users = readUsers();
  const userExists = users.some(u => u.username === cleanedUsername);

  if (userExists) {
    return res.status(400).json({ success: false, message: 'Alas, this sweet username is already taken!' });
  }

  const hashedPassword = bcrypt.hashSync(password, 8);
  const newUser = {
    username: cleanedUsername,
    password: hashedPassword,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  writeUsers(users);

  console.log(`[Auth Service] User registered successfully: ${cleanedUsername}`);
  res.status(201).json({ success: true, message: 'Your diary account has been created!' });
});

// 2. User Login Endpoint
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Please fill in both fields.' });
  }

  const cleanedUsername = username.trim().toLowerCase();
  const users = readUsers();
  const user = users.find(u => u.username === cleanedUsername);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ success: false, message: 'Incorrect username or password. Please try again, darling.' });
  }

  // Generate secure JWT token (valid for 24 hours)
  const token = jwt.sign({ username: user.username }, JWT_SECRET, { expiresIn: '24h' });

  console.log(`[Auth Service] User logged in: ${cleanedUsername}`);
  res.json({
    success: true,
    message: 'Welcome back, lovely!',
    token,
    username: user.username
  });
});

// 3. Token Verification Endpoint (Internal use by Gateway)
app.post('/api/auth/verify', (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ success: false, message: 'No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ success: true, user: { username: decoded.username } });
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth-service' });
});

app.listen(PORT, () => {
  console.log(`🌸 [Auth Microservice] is listening elegantly on port ${PORT}`);
});