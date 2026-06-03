# 🌸 Cozy Vintage Journal

A charming, vintage-girly styled journal and diary web application featuring a robust **Microservices Architecture** and **API Gateway / Reverse Proxy**. It allows users to create accounts, log in, and record daily reflections onto scrapbook-style notebook pages with custom mood stamps.

---

## 🧸 Tech Stack Used

- **Frontend**: 
  - **HTML5**: Semantic markup for layout structure.
  - **Vanilla CSS3**: Styling implementing a high-fidelity vintage girly aesthetic (floral details, creamy paper sheets, drop shadows, wax stamps, washi tape effects, and smooth micro-animations).
  - **Vanilla JavaScript**: Token lifecycle management, client-side route guards, API fetching, and dynamic DOM manipulation.
- **Backend**:
  - **Node.js**: Server runtime environment.
  - **Express.js**: Web frameworks for the services.
  - **jsonwebtoken (JWT)**: Security token signing and authentication checks.
  - **bcryptjs**: Password hashing for secure user registration.
- **Microservices Orchestration**:
  - Node `child_process` for concurrent dev boot.

---

## 🎀 Microservices Architecture & Reverse Proxy

The application is decomposed into three isolated servers:

1. **`server.js` (Reverse Proxy / API Gateway - Port 5000)**:
   - Serves the static assets in `public/`.
   - Intercepts `/api/auth/*` requests and proxies them to the Auth Service (`http://localhost:5001`).
   - Intercepts `/api/journal/*` requests, contacts the Auth Service to verify the JWT token, and if successful, forwards the request to the Journal Service (`http://localhost:5002`) with the injected `x-user-username` identity header.
2. **`auth-service.js` (Auth Microservice - Port 5001)**:
   - Manages user login, registration, and token validation.
   - Independent local database file: `users.json`.
3. **`journal-service.js` (Journal Microservice - Port 5002)**:
   - Manages diary records (fetching, creation, and deletion).
   - Independent local database file: `journal.json`.

---

## 🌸 Local Development

### 1. Installation
Ensure you have [Node.js](https://nodejs.org/) installed.
Navigate to the root directory and install dependencies:
```bash
npm install
```

### 2. Running Services
Launch the entire microservices mesh with one command:
```bash
npm start
```
This runs `node start.js`, which spawns the API Gateway and the backing services, channeling their colored outputs into your active console.
Open **[http://localhost:5000](http://localhost:5000)** in your browser.

---

## 🚀 GitHub Setup

Follow these steps to add your cozy journal project to your GitHub:

1. **Initialize Git**:
   ```bash
   git init
   ```
2. **Add a `.gitignore` file**:
   Create a `.gitignore` file to avoid tracking local files like `node_modules` or database records. Put these lines inside:
   ```text
   node_modules/
   users.json
   journal.json
   ```
3. **Add files and commit**:
   ```bash
   git add .
   git commit -m "Initial commit: Cozy Vintage Journal microservices"
   ```
4. **Link to GitHub repository**:
   Create a new blank repository on [GitHub](https://github.com/), copy its URL, and link it:
   ```bash
   git remote add origin <YOUR_GITHUB_REPO_URL>
   git branch -M main
   git push -u origin main
   ```

---

## 🌐 Live Deployment Guide

Since this is a multi-service Node.js app, you have two simple paths for deploying it live:

### Option A: Render (Monorepo Setup) - Recommended Free Tier
[Render](https://render.com/) is a developer-friendly cloud platform. You can deploy this project as **three separate Web Services** (all linked to the same GitHub repository but with different start commands):

1. **Auth Service**:
   - **Service Type**: Web Service
   - **Build Command**: `npm install`
   - **Start Command**: `node auth-service.js`
   - **Environment Variable**: Set `PORT` = `5001` (or let Render assign it).
2. **Journal Service**:
   - **Service Type**: Web Service
   - **Build Command**: `npm install`
   - **Start Command**: `node journal-service.js`
   - **Environment Variable**: Set `PORT` = `5002`.
3. **API Gateway / Proxy**:
   - **Service Type**: Web Service (This serves your UI!)
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Environment Variable**:
     - Render's Auth URL: Set the URL of your deployed Auth Service (e.g. `https://my-auth-service.onrender.com`).
     - Render's Journal URL: Set the URL of your deployed Journal Service (e.g. `https://my-journal-service.onrender.com`).
     *(Note: Update the fetch targets in your gateway `server.js` to read from environment variables rather than hardcoded `localhost` URLs).*

### Option B: Railway (Unified App Setup)
[Railway](https://railway.app/) is a deployment tool that excels at running multiple services easily.
1. Sign up on Railway and link your GitHub repository.
2. Click **New Project** -> **Deploy from GitHub**.
3. Railway will read your repository. You can duplicate the service in Railway's dashboard to run the Gateway, Auth Service, and Journal Service concurrently with their respective start commands (`node server.js`, `node auth-service.js`, `node journal-service.js`).
