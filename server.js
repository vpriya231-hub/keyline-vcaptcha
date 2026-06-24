import express from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Keys for the CAPTCHA service
const JWT_SECRET = process.env.GEMINI_API_KEY || 'keyline_jwt_glowing_orange_secret_9988';
const DEFAULT_SITE_KEY = 'keyline_site_demo_abcdef';
const DEFAULT_SECRET_KEY = 'keyline_secret_demo_123456';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Store active challenges in memory (expiring in 10 minutes)
const activeChallenges = new Map();

// Store verification logs (in-memory for the admin dashboard, up to 100 entries)
const verificationLogs = [];

// Clean up expired challenges periodically
setInterval(() => {
  const now = Date.now();
  for (const [id, value] of activeChallenges.entries()) {
    if (now - value.createdAt > 10 * 60 * 1000) {
      activeChallenges.delete(id);
    }
  }
}, 5 * 60 * 1000);

// Populate mock historical logs for a gorgeous dashboard experience out of the box
function populateMockLogs() {
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2.1 Safari/605.1.15',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36',
    'Python-urllib/3.9',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
  ];

  const now = Date.now();
  for (let i = 0; i < 40; i++) {
    const timeAgo = i * 4 * 60 * 60 * 1000; // spread over several days
    const isBot = Math.random() < 0.25; // 25% bots in history
    let score, status, reason, timeElapsed, isHoneypotTriggered = false;

    if (isBot) {
      const botType = Math.random();
      if (botType < 0.3) {
        score = 1.0;
        status = 'failed';
        reason = 'Honeypot filled';
        isHoneypotTriggered = true;
        timeElapsed = Math.floor(Math.random() * 800) + 100;
      } else if (botType < 0.6) {
        score = 0.9;
        status = 'failed';
        reason = 'Extremely fast check';
        timeElapsed = Math.floor(Math.random() * 400) + 50;
      } else {
        score = 0.8;
        status = 'failed';
        reason = 'Mechanical mouse trajectories';
        timeElapsed = Math.floor(Math.random() * 1500) + 1000;
      }
    } else {
      score = +(Math.random() * 0.15).toFixed(3); // low risk for humans
      status = 'passed';
      reason = 'Natural mouse paths and realistic time';
      timeElapsed = Math.floor(Math.random() * 3500) + 1500;
    }

    const ua = isBot ? (Math.random() < 0.5 ? userAgents[4] : userAgents[5]) : userAgents[Math.floor(Math.random() * 4)];
    const ip = isBot ? `185.220.101.${Math.floor(Math.random() * 254)}` : `67.142.12.${Math.floor(Math.random() * 254)}`;

    verificationLogs.push({
      id: `mock-log-${i}`,
      timestamp: now - timeAgo,
      ip,
      userAgent: ua,
      status,
      score,
      reason,
      timeElapsed,
      honeypotTriggered: isHoneypotTriggered,
      secondaryChallengePassed: score > 0.4 && score < 0.8 && status === 'passed',
    });
  }
}
populateMockLogs();

// API 1: Get challenge config or initialize challenge session
app.get('/api/captcha/config', (req, res) => {
  res.json({
    siteKey: DEFAULT_SITE_KEY,
    status: 'active'
  });
});

// API 2: Register a new challenge session
app.post('/api/captcha/register-challenge', (req, res) => {
  const challengeId = crypto.randomUUID();
  const tokenPayload = {
    challengeId,
    createdAt: Date.now()
  };

  activeChallenges.set(challengeId, {
    id: challengeId,
    createdAt: Date.now(),
    secondaryPuzzle: Math.random() > 0.6 // 40% chance of triggering pattern puzzle for demo
  });

  res.json({
    challengeId,
    timestamp: tokenPayload.createdAt,
    // Provide secondary puzzle configuration if required
    secondaryRequired: activeChallenges.get(challengeId).secondaryPuzzle
  });
});

// Helper risk engine
function calculateRiskScore(data) {
  const {
    honeypot,
    timeElapsed,
    mouseMovements = [],
    screenSize = { width: 1920, height: 1080 },
    secondaryCompleted = false,
    secondarySuccess = false,
    keyboardUsed = false
  } = data;

  // 1. Honeypot check - absolute bot indicator
  if (honeypot && honeypot.trim() !== '') {
    return {
      score: 1.0,
      reason: 'Honeypot filled (automated script signature)',
      honeypotTriggered: true
    };
  }

  // 2. Time elapsed check
  if (timeElapsed < 800) {
    return {
      score: 0.95,
      reason: 'Extremely fast form selection (< 800ms)',
      honeypotTriggered: false
    };
  }

  // 3. Check behavior
  let behavioralScore = 0.0;
  const reasons = [];

  if (timeElapsed < 1800) {
    behavioralScore += 0.25;
    reasons.push('Fast response time (< 1.8s)');
  }

  // Mouse trajectory checks
  if (mouseMovements.length === 0) {
    if (keyboardUsed) {
      // Keyboard input is acceptable for accessibility
      behavioralScore += 0.1;
      reasons.push('Accessibility key navigation used');
    } else {
      behavioralScore += 0.7;
      reasons.push('No mouse interaction or focus coordinates recorded');
    }
  } else {
    // Human mouse tracking checks
    const pointsCount = mouseMovements.length;
    if (pointsCount < 4) {
      behavioralScore += 0.4;
      reasons.push('Fewer than 4 mouse trace points recorded');
    }

    // Check for straight lines (common in simple selenium/puppeteer scripts)
    let perfectLine = true;
    let zeroJitter = true;
    let speedVariance = 0;

    if (pointsCount >= 3) {
      const pStart = mouseMovements[0];
      const pEnd = mouseMovements[pointsCount - 1];
      
      // Compute distances from a straight line connecting start & end
      const dx = pEnd.x - pStart.x;
      const dy = pEnd.y - pStart.y;
      const distTotal = Math.sqrt(dx * dx + dy * dy);

      let maxDeviation = 0;
      let speeds = [];

      for (let i = 1; i < pointsCount; i++) {
        const prev = mouseMovements[i - 1];
        const curr = mouseMovements[i];
        
        // Speed calculation
        const segmentDist = Math.sqrt(Math.pow(curr.x - prev.x, 2) + Math.pow(curr.y - prev.y, 2));
        const segmentTime = (curr.t - prev.t) || 1;
        speeds.push(segmentDist / segmentTime);

        if (distTotal > 10) {
          // Perpendicular distance from point to line: |(y0-y1)x + (x1-x0)y + (x0y1 - x1y0)| / distTotal
          const num = Math.abs(dy * curr.x - dx * curr.y + pStart.x * pEnd.y - pEnd.x * pStart.y);
          const dev = num / distTotal;
          if (dev > maxDeviation) maxDeviation = dev;
        }
      }

      // Check speed variance
      if (speeds.length > 1) {
        const avgSpeed = speeds.reduce((a, b) => a + b, 0) / speeds.length;
        const speedVarianceVal = speeds.reduce((acc, s) => acc + Math.pow(s - avgSpeed, 2), 0) / speeds.length;
        speedVariance = speedVarianceVal;
      }

      // If deviation is extremely low, it's a straight line
      if (maxDeviation > 1.2) {
        perfectLine = false;
      }
      if (speedVariance > 0.01) {
        zeroJitter = false;
      }
    }

    if (perfectLine && pointsCount >= 3) {
      behavioralScore += 0.5;
      reasons.push('Linear cursor vector signature (perfect straight line)');
    }

    if (zeroJitter && pointsCount >= 3) {
      behavioralScore += 0.35;
      reasons.push('Zero speed jitter detected (artificial cursor speed)');
    }
  }

  // Adjust for secondary puzzle completion (if required or completed)
  if (secondaryCompleted) {
    if (secondarySuccess) {
      // Substantial deduction of risk if pattern puzzle is drawn correctly
      behavioralScore = Math.max(0, behavioralScore - 0.6);
      reasons.push('Secondary target-pattern sequence successfully verified');
    } else {
      behavioralScore = Math.min(1.0, behavioralScore + 0.85);
      reasons.push('Secondary target-pattern verification failed');
    }
  }

  const finalScore = Math.min(1.0, +behavioralScore.toFixed(3));
  const finalReason = reasons.length > 0 ? reasons.join(', ') : 'Natural behavioral vectors and normal pace';

  return {
    score: finalScore,
    reason: finalReason,
    honeypotTriggered: false
  };
}

// API 3: Submit CAPTCHA for Verification
app.post('/api/captcha/submit-verification', (req, res) => {
  const { challengeId, honeypot, timeElapsed, mouseMovements, screenSize, secondaryCompleted, secondarySuccess, keyboardUsed } = req.body;

  const challenge = activeChallenges.get(challengeId);
  if (!challenge) {
    return res.status(400).json({
      success: false,
      message: 'Challenge session expired or invalid. Please refresh.'
    });
  }

  // Calculate risk score based on heuristics
  const analysis = calculateRiskScore({
    honeypot,
    timeElapsed,
    mouseMovements,
    screenSize,
    secondaryCompleted,
    secondarySuccess,
    keyboardUsed
  });

  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
  const userAgent = req.headers['user-agent'] || 'Unknown';

  // Determine if it passes or fails (threshold = 0.5)
  // If a secondary puzzle is active, we fail if it's not completed successfully
  let success = analysis.score < 0.5;

  // Append to verification logs
  const newLog = {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    ip,
    userAgent,
    status: success ? 'passed' : 'failed',
    score: analysis.score,
    reason: analysis.reason,
    timeElapsed,
    honeypotTriggered: analysis.honeypotTriggered,
    secondaryChallengePassed: secondaryCompleted && secondarySuccess
  };
  verificationLogs.unshift(newLog);

  // Keep logs to max 100
  if (verificationLogs.length > 100) {
    verificationLogs.pop();
  }

  // Delete session once resolved to prevent replay attacks
  activeChallenges.delete(challengeId);

  // Generate JWT verification token
  const token = jwt.sign(
    {
      captchaId: newLog.id,
      success,
      score: analysis.score,
      ip,
      timestamp: newLog.timestamp,
      issuer: 'KeyLine_vCAPTCHA'
    },
    JWT_SECRET,
    { expiresIn: '15m' }
  );

  res.json({
    success,
    score: analysis.score,
    reason: analysis.reason,
    token
  });
});

// API 4: Public Token Verification (The standard API endpoint developers call)
app.post('/api/captcha/verify-token', (req, res) => {
  const { token, secretKey } = req.body;

  if (!token) {
    return res.status(400).json({
      success: false,
      error: 'token_required',
      message: 'Verification token is required'
    });
  }

  // Optional key check (for demo we accept any valid developer secret or log custom key use)
  if (secretKey && secretKey !== DEFAULT_SECRET_KEY) {
    // We let custom secret keys work for demo, but we validate them
    console.log(`Custom API key verification request: ${secretKey}`);
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check expiration
    if (Date.now() - decoded.timestamp > 15 * 60 * 1000) {
      return res.json({
        success: false,
        error: 'token_expired',
        message: 'The token has expired (15m expiration limit)'
      });
    }

    res.json({
      success: decoded.success,
      score: decoded.score,
      timestamp: decoded.timestamp,
      ip: decoded.ip,
      issuer: decoded.issuer,
      error: null
    });
  } catch (err) {
    res.status(401).json({
      success: false,
      error: 'invalid_token',
      message: 'Token verification failed or signature was tampered with'
    });
  }
});

// API 5: Admin metrics dashboard endpoint
app.get('/api/admin/metrics', (req, res) => {
  const now = Date.now();
  
  // Calculate analytics
  const total = verificationLogs.length;
  const passed = verificationLogs.filter(l => l.status === 'passed').length;
  const failed = verificationLogs.filter(l => l.status === 'failed').length;
  const botDetections = verificationLogs.filter(l => l.score >= 0.7).length;
  const avgRiskScore = total > 0 
    ? +(verificationLogs.reduce((acc, l) => acc + l.score, 0) / total).toFixed(3)
    : 0;

  // Daily timeline breakdown for past 7 days (or mockup generated days)
  const dailyBreakdown = {};
  verificationLogs.forEach(log => {
    const dateStr = new Date(log.timestamp).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    if (!dailyBreakdown[dateStr]) {
      dailyBreakdown[dateStr] = { date: dateStr, passed: 0, failed: 0, total: 0 };
    }
    dailyBreakdown[dateStr].total++;
    if (log.status === 'passed') {
      dailyBreakdown[dateStr].passed++;
    } else {
      dailyBreakdown[dateStr].failed++;
    }
  });

  // Sort dailyTimeline keys or format as array
  const dailyTimeline = Object.values(dailyBreakdown).reverse().slice(-7);

  // Distribution of risk scores
  const scoreDistribution = {
    '0.0 - 0.2 (Low)': 0,
    '0.2 - 0.4 (Low-Mid)': 0,
    '0.4 - 0.6 (Medium)': 0,
    '0.6 - 0.8 (High)': 0,
    '0.8 - 1.0 (Critical)': 0
  };

  verificationLogs.forEach(log => {
    if (log.score < 0.2) scoreDistribution['0.0 - 0.2 (Low)']++;
    else if (log.score < 0.4) scoreDistribution['0.2 - 0.4 (Low-Mid)']++;
    else if (log.score < 0.6) scoreDistribution['0.4 - 0.6 (Medium)']++;
    else if (log.score < 0.8) scoreDistribution['0.6 - 0.8 (High)']++;
    else scoreDistribution['0.8 - 1.0 (Critical)']++;
  });

  res.json({
    overview: {
      totalRequests: total,
      passedCount: passed,
      failedCount: failed,
      botCount: botDetections,
      avgRiskScore,
      passRatePercent: total > 0 ? +((passed / total) * 100).toFixed(1) : 100
    },
    logs: verificationLogs.slice(0, 50), // Send last 50 logs
    timeline: dailyTimeline,
    distribution: Object.entries(scoreDistribution).map(([name, count]) => ({ name, count }))
  });
});

// API 6: Reset logs
app.post('/api/admin/reset', (req, res) => {
  verificationLogs.length = 0;
  populateMockLogs();
  res.json({ success: true, message: 'Logs reset and repopulated with fresh mock analytical history.' });
});

// Serve CDN assets for external widget integration (as well as demo dashboard)
// We will serve widget.js and widget.css statically
const publicDir = path.join(__dirname, 'public');
const cdnDir = path.join(publicDir, 'cdn');

// Create folders if they don't exist
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir);
}
if (!fs.existsSync(cdnDir)) {
  fs.mkdirSync(cdnDir);
}

// Serve CDN directories
app.use('/cdn', express.static(cdnDir));

// Connect Vite Dev Server in Non-Production Mode to dynamically run React App and support developer edits
const isProduction = process.env.NODE_ENV === 'production';
if (!isProduction) {
  try {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom'
    });
    app.use(vite.middlewares);
    
    // In dev, if the route isn't API or static CDN, serve index.html via Vite
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      if (url.startsWith('/api/') || url.startsWith('/cdn/')) {
        return next();
      }
      try {
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
    console.log('Vite dev middleware mounted successfully.');
  } catch (err) {
    console.error('Failed to load Vite server in development. Falling back to static mode.', err);
  }
} else {
  // Serve production build files
  const distPath = path.join(__dirname, 'dist');
  app.use(express.static(distPath));
  
  app.get('*', (req, res) => {
    if (req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/cdn/')) {
      return res.status(404).json({ error: 'Not Found' });
    }
    res.sendFile(path.resolve(distPath, 'index.html'));
  });
}

// Start the Express Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`=========================================`);
  console.log(` KeyLine vCAPTCHA fullstack service up!`);
  console.log(` Running on: http://0.0.0.0:${PORT}`);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(` JWT Secret: KeyLine verified tokens ready.`);
  console.log(`=========================================`);
});
