/* ==========================================================================
   🌸 Cozy Vintage Girly Journal - Frontend Application Script 🌸
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Identify active page components
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  
  const entryForm = document.getElementById('entry-form');
  const entriesList = document.getElementById('entries-list');
  const entriesCount = document.getElementById('entries-count');
  
  const appContainer = document.getElementById('app-container');
  const loadingOverlay = document.getElementById('loading-overlay');
  const displayUsername = document.getElementById('display-username');
  const logoutBtn = document.getElementById('logout-btn');
  
  const alertBanner = document.getElementById('alert-banner');
  const toastBanner = document.getElementById('toast-banner');

  // Toggle Forms (auth.html)
  const goToRegister = document.getElementById('go-to-register');
  const goToLogin = document.getElementById('go-to-login');
  const loginSection = document.getElementById('login-section');
  const registerSection = document.getElementById('register-section');

  if (goToRegister && goToLogin) {
    goToRegister.addEventListener('click', (e) => {
      e.preventDefault();
      loginSection.classList.add('hidden');
      registerSection.classList.remove('hidden');
      clearAlert();
    });

    goToLogin.addEventListener('click', (e) => {
      e.preventDefault();
      registerSection.classList.add('hidden');
      loginSection.classList.remove('hidden');
      clearAlert();
    });
  }

  // --- Auth Verification / Route Guard ---
  const token = localStorage.getItem('cozy_diary_token');
  const username = localStorage.getItem('cozy_diary_username');
  const isAuthPage = window.location.pathname.includes('auth.html');

  if (!isAuthPage) {
    // We are on index.html (Dashboard)
    if (!token) {
      // No token found, redirect to auth.html
      window.location.href = 'auth.html';
    } else {
      // Validate token via gateway proxy & load entries
      if (displayUsername) displayUsername.textContent = capitalize(username);
      verifyTokenAndLoadData();
    }
  } else {
    // We are on auth.html
    if (token && username) {
      // User is already logged in, skip auth.html and go to dashboard
      window.location.href = 'index.html';
    }
  }

  // --- Form Handlers ---

  // User Registration
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = document.getElementById('register-username').value;
      const pass = document.getElementById('register-password').value;

      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: user, password: pass })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
          showAlert(data.message, 'success');
          registerForm.reset();
          // Auto switch to login form after 2 seconds
          setTimeout(() => {
            registerSection.classList.add('hidden');
            loginSection.classList.remove('hidden');
            clearAlert();
          }, 2000);
        } else {
          showAlert(data.message || 'Registration failed.', 'error');
        }
      } catch (err) {
        showAlert('Oh dear! Could not reach the registration service.', 'error');
      }
    });
  }

  // User Login
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = document.getElementById('login-username').value;
      const pass = document.getElementById('login-password').value;

      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: user, password: pass })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
          showAlert(data.message, 'success');
          // Save credentials
          localStorage.setItem('cozy_diary_token', data.token);
          localStorage.setItem('cozy_diary_username', data.username);
          
          loginForm.reset();
          // Redirect to home dashboard
          setTimeout(() => {
            window.location.href = 'index.html';
          }, 1000);
        } else {
          showAlert(data.message || 'Login failed.', 'error');
        }
      } catch (err) {
        showAlert('Oh dear! Could not reach the login service.', 'error');
      }
    });
  }

  // --- Dashboard Logic (index.html) ---

  // Set current date in left page
  const currentDateEl = document.getElementById('current-date');
  if (currentDateEl) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);
  }

  // Write new Journal entry
  if (entryForm) {
    entryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = document.getElementById('entry-content').value;
      const mood = document.querySelector('input[name="mood"]:checked').value;

      try {
        const response = await fetch('/api/journal/entries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ content, mood })
        });

        const data = await response.json();

        if (response.ok && data.success) {
          showToast(data.message, 'success');
          entryForm.reset();
          // Reset mood picker to 'happy'
          const happyRadio = document.querySelector('input[name="mood"][value="happy"]');
          if (happyRadio) happyRadio.checked = true;
          
          // Re-load and display entries
          loadJournalEntries();
        } else {
          showToast(data.message || 'Could not record your thought.', 'error');
        }
      } catch (err) {
        showToast('Oh dear! The Journal service seems offline.', 'error');
      }
    });
  }

  // Log out button
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('cozy_diary_token');
      localStorage.removeItem('cozy_diary_username');
      window.location.href = 'auth.html';
    });
  }

  // --- API Fetch & Render Helpers ---

  // Verify token with backend via Gateway Reverse Proxy
  async function verifyTokenAndLoadData() {
    try {
      const response = await fetch('/api/journal/entries', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        // Token has expired or is invalid
        localStorage.removeItem('cozy_diary_token');
        localStorage.removeItem('cozy_diary_username');
        window.location.href = 'auth.html';
        return;
      }

      // Valid token! Reveal the app and hide loader
      if (loadingOverlay) loadingOverlay.classList.add('hidden');
      if (appContainer) appContainer.classList.remove('hidden');

      // Load journal entries list
      loadJournalEntries();
    } catch (err) {
      console.error('Error verifying token:', err);
      showToast('Connection error. Trying to open the lock...', 'error');
      if (loadingOverlay) {
        loadingOverlay.innerHTML = `<p class="handwritten-subtitle" style="color: var(--rose-dark)">Oh dear! The services are sleeping. Retrying...</p>`;
      }
    }
  }

  // Load journal entries
  async function loadJournalEntries() {
    const entriesLoading = document.getElementById('entries-loading');
    const emptyState = document.getElementById('empty-state');
    
    try {
      const response = await fetch('/api/journal/entries', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (entriesLoading) entriesLoading.classList.add('hidden');

      if (response.ok && data.success) {
        const entries = data.entries;
        
        // Update total counter
        if (entriesCount) {
          entriesCount.textContent = `${entries.length} moment${entries.length === 1 ? '' : 's'} saved`;
        }

        if (entries.length === 0) {
          if (emptyState) emptyState.classList.remove('hidden');
          if (entriesList) entriesList.innerHTML = '';
        } else {
          if (emptyState) emptyState.classList.add('hidden');
          renderEntries(entries);
        }
      } else {
        showToast('Failed to load past diary entries.', 'error');
      }
    } catch (err) {
      if (entriesLoading) entriesLoading.classList.add('hidden');
      showToast('Could not load past memories at this moment.', 'error');
    }
  }

  // Render entries into scrap cards
  function renderEntries(entries) {
    if (!entriesList) return;
    
    entriesList.innerHTML = '';

    entries.forEach(entry => {
      const formattedDate = formatDateString(entry.createdAt);
      const moodBadge = getMoodBadge(entry.mood);

      const card = document.createElement('div');
      card.className = 'diary-card';
      card.innerHTML = `
        <div class="diary-card-header">
          <span class="diary-card-date">${formattedDate}</span>
          <span class="diary-card-mood">${moodBadge}</span>
        </div>
        <div class="diary-card-content">${escapeHTML(entry.content)}</div>
        <div class="diary-card-footer">
          <button class="delete-entry-btn" data-id="${entry.id}">
            <span>🌸 Forget</span>
          </button>
        </div>
      `;

      // Set up click listener for deletion
      const deleteBtn = card.querySelector('.delete-entry-btn');
      deleteBtn.addEventListener('click', () => {
        deleteJournalEntry(entry.id);
      });

      entriesList.appendChild(card);
    });
  }

  // Delete journal entry
  async function deleteJournalEntry(id) {
    if (!confirm('Darling, are you sure you want to forget this beautiful moment forever?')) {
      return;
    }

    try {
      const response = await fetch(`/api/journal/entries/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (response.ok && data.success) {
        showToast(data.message, 'success');
        loadJournalEntries();
      } else {
        showToast(data.message || 'Could not delete entry.', 'error');
      }
    } catch (err) {
      showToast('Oh dear! Could not contact the journal service.', 'error');
    }
  }

  // --- Common Helper Functions ---

  function showAlert(msg, type = 'error') {
    if (!alertBanner) return;
    alertBanner.textContent = msg;
    alertBanner.className = `alert-banner ${type}`;
    alertBanner.classList.remove('hidden');
  }

  function clearAlert() {
    if (!alertBanner) return;
    alertBanner.classList.add('hidden');
    alertBanner.textContent = '';
  }

  function showToast(msg, type = 'error') {
    if (!toastBanner) return;
    toastBanner.textContent = msg;
    toastBanner.className = `alert-banner ${type}`;
    toastBanner.classList.remove('hidden');
    
    // Auto-dismiss toast after 3.5 seconds
    setTimeout(() => {
      toastBanner.classList.add('hidden');
    }, 3500);
  }

  function getMoodBadge(mood) {
    const moods = {
      happy: '☀️ Happy',
      cozy: '☕ Cozy',
      dreamy: '🌙 Dreamy',
      reflective: '🍂 Thoughtful',
      sad: '🌧️ Sad'
    };
    return moods[mood.toLowerCase()] || '🌸 Daydreaming';
  }

  function formatDateString(isoString) {
    const date = new Date(isoString);
    const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return date.toLocaleDateString('en-US', options);
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});