# KeyLine vCAPTCHA • Deployment & Integration Manual

KeyLine vCAPTCHA is a lightweight, ultra-modern, and highly secure biometric behavioral analysis CAPTCHA engine. Crafted in standard Node.js Express and React with a glowing white-and-orange design aesthetic, it actively tracks human/bot cursor vectors, honeypot interactions, and timing variance.

---

## 📂 Project Architecture

```bash
├── server.js              # Full-stack Node Express controller (hosts APIs, metrics, and Dev Middleware)
├── package.json           # Dual NPM configuration (Vite React + Express production scripts)
├── public/
│   └── cdn/
│       ├── widget.js      # Client integration script (biometric telemetry tracker & canvas stage)
│       └── widget.css     # Client integration styles (Glowing Orange theme layout rules)
├── src/
│   ├── App.tsx            # Admin Panel UI, Interactive Sandbox, & Visual Trajectory Plotter
│   └── index.css          # Styling rules
└── DEPLOYMENT.md          # This manual
```

---

## ⚙️ Environment Configuration

Define these variables in your host deployment (e.g., inside `.env` or container settings):

```env
# Server Port (Defaults to 3000 as per AI Studio specifications)
PORT=3000

# JSON Web Token Secret (used to sign verification tokens)
GEMINI_API_KEY="YOUR_SECURE_RANDOM_SECRET_KEY"
```

---

## 🚀 Execution Guide

### Local Development Mode
In development mode, the custom Express server mounts Vite's Reactive Hot Module Replacement (HMR) as middleware, combining backend APIs and frontend pages in a single-process thread on Port `3000`:

```bash
# 1. Install dependencies
npm install

# 2. Run developer server
npm run dev
```
Open `http://localhost:3000` inside your browser to view the Admin Dashboard and Live Playground.

---

## 📡 Web API Schema

### 1. Register Challenge Session
* **Route:** `POST /api/captcha/register-challenge`
* **Access:** Public (dispatched automatically by `widget.js`)
* **Response:**
  ```json
  {
    "challengeId": "3cb452b1-564a-4aad-9282-933f669c8c3d",
    "timestamp": 1719238140877,
    "secondaryRequired": false
  }
  ```

### 2. Verify Client-Side Biometrics
* **Route:** `POST /api/captcha/submit-verification`
* **Access:** Public (dispatched automatically by `widget.js`)
* **Request Payload:**
  ```json
  {
    "challengeId": "3cb452b1-564a-4aad-9282-933f669c8c3d",
    "honeypot": "",
    "timeElapsed": 2450,
    "mouseMovements": [
      {"x": 120, "y": 42, "t": 120},
      {"x": 124, "y": 44, "t": 140}
    ],
    "keyboardUsed": false,
    "secondaryCompleted": false,
    "secondarySuccess": false
  }
  ```
* **Response:**
  ```json
  {
    "success": true,
    "score": 0.05,
    "reason": "Natural behavioral vectors and normal pace",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
  ```

### 3. Public Verify Verification Token
* **Route:** `POST /api/captcha/verify-token`
* **Access:** Server-to-Server Private API (called by host backend controllers)
* **Request Payload:**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "secretKey": "keyline_secret_demo_123456"
  }
  ```
* **Response:**
  ```json
  {
    "success": true,
    "score": 0.05,
    "timestamp": 1719238145224,
    "ip": "127.0.0.1",
    "issuer": "KeyLine_vCAPTCHA",
    "error": null
  }
  ```

---

## 🔒 Scoring Risk Engine Metrics

The verification engine calculates a risk probability multiplier between `0.00` (Human) and `1.00` (Bot). It evaluates three distinct heuristic categories:

1. **Invisible Honeypot Check (Absolute Penalty):**
   * If the hidden input named `keyline_email_confirm` is filled, it immediately triggers an absolute risk score of `1.00`, flagging the submission as automated script injection.
2. **Timing Analysis Constraints:**
   * Forms completed in under `800ms` trigger a `0.95` risk penalty.
   * Actions resolved in under `1800ms` add a `0.25` warning modifier.
3. **Biometric Motion Jitter Deviation:**
   * Captchas ticked without mouse movements (and without keyboard tab sequences) are flagged as high risk (`0.70`).
   * Perfect mathematical straight-line movements (uniform cursor lines with zero tremor deviation) are flagged as mechanical vectors, adding `0.50` risk.
   * Mouse paths with zero velocity variation are categorized as synthetic inputs, adding `0.35` risk.
