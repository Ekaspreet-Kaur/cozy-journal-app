const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5002;
const JOURNAL_FILE = path.join(__dirname, 'journal.json');

app.use(cors());
app.use(express.json());

// Helper function to read journal entries
function readJournal() {
  try {
    if (!fs.existsSync(JOURNAL_FILE)) {
      fs.writeFileSync(JOURNAL_FILE, JSON.stringify([]));
      return [];
    }
    const data = fs.readFileSync(JOURNAL_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (error) {
    console.error('Error reading journal file:', error);
    return [];
  }
}

// Helper function to write journal entries
function writeJournal(entries) {
  try {
    fs.writeFileSync(JOURNAL_FILE, JSON.stringify(entries, null, 2));
  } catch (error) {
    console.error('Error writing journal file:', error);
  }
}

// Middleware to extract user from Gateway headers
function requireGatewayUser(req, res, next) {
  const username = req.headers['x-user-username'];
  if (!username) {
    return res.status(401).json({ success: false, message: 'Unauthorized. Gateway must provide user context.' });
  }
  req.username = username;
  next();
}

// 1. Get all journal entries for the current user
app.get('/api/journal/entries', requireGatewayUser, (req, res) => {
  const entries = readJournal();
  // Filter entries matching the logged-in user
  const userEntries = entries.filter(entry => entry.username === req.username);
  
  // Sort entries: newest first
  userEntries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    success: true,
    entries: userEntries
  });
});

// 2. Add a new journal entry
app.post('/api/journal/entries', requireGatewayUser, (req, res) => {
  const { content, mood } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, message: 'Please write a snippet of your heart first.' });
  }

  const entries = readJournal();
  const newEntry = {
    id: 'entry_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    username: req.username,
    content: content.trim(),
    mood: mood || 'cozy', // happy, cozy, dreamy, reflective, melancholic
    createdAt: new Date().toISOString()
  };

  entries.push(newEntry);
  writeJournal(entries);

  console.log(`[Journal Service] Added diary entry for user: ${req.username}`);
  res.status(201).json({
    success: true,
    message: 'Your thought has been pressed into the diary page.',
    entry: newEntry
  });
});

// 3. Delete a journal entry
app.delete('/api/journal/entries/:id', requireGatewayUser, (req, res) => {
  const { id } = req.params;
  const entries = readJournal();
  
  const entryIndex = entries.findIndex(entry => entry.id === id && entry.username === req.username);

  if (entryIndex === -1) {
    return res.status(404).json({ success: false, message: 'Alas, that diary entry could not be found or you do not own it!' });
  }

  entries.splice(entryIndex, 1);
  writeJournal(entries);

  console.log(`[Journal Service] Deleted entry ${id} for user: ${req.username}`);
  res.json({
    success: true,
    message: 'The page has been gently torn out and forgotten.'
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'journal-service' });
});

app.listen(PORT, () => {
  console.log(`🌸 [Journal Microservice] is listening elegantly on port ${PORT}`);
});