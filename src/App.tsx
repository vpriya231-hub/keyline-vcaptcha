import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  ShieldCheck, 
  Activity, 
  Code, 
  Terminal, 
  Copy, 
  Check, 
  RotateCcw, 
  FileText, 
  BarChart2, 
  UserCheck, 
  Search, 
  Sparkles, 
  Database, 
  Smartphone, 
  MousePointer, 
  Clock, 
  Cpu, 
  Layers, 
  AlertTriangle,
  ExternalLink,
  Sliders,
  Play
} from 'lucide-react';

// Developer credential mock constants
const DEVELOPER_SITE_KEY = 'keyline_site_demo_abcdef';
const DEVELOPER_SECRET_KEY = 'keyline_secret_demo_123456';

export default function App() {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'playground' | 'analytics' | 'logs' | 'docs'>('playground');
  
  // Dashboard metrics state
  const [metrics, setMetrics] = useState<any>({
    overview: {
      totalRequests: 0,
      passedCount: 0,
      failedCount: 0,
      botCount: 0,
      avgRiskScore: 0,
      passRatePercent: 100
    },
    logs: [],
    timeline: [],
    distribution: []
  });
  
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Playground state variables
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [playgroundLogs, setPlaygroundLogs] = useState<string[]>([]);
  
  // Real-time mouse movement stats for playground monitor
  const [playgroundMousePoints, setPlaygroundMousePoints] = useState<{ x: number; y: number; t: number }[]>([]);
  const [playgroundMetrics, setPlaygroundMetrics] = useState({
    speed: 0,
    variance: 0,
    straightness: 0,
    count: 0
  });

  // Playground settings simulators
  const [simulateSuspicion, setSimulateSuspicion] = useState(false);
  const [simulateHoneypot, setSimulateHoneypot] = useState(false);

  // Documentation customizer state
  const [customLabel, setCustomLabel] = useState("I'm Human");
  const [customCallback, setCustomCallback] = useState("onCaptchaSuccess");
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  // Logs search and filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed'>('all');

  // Fetch admin analytics
  useEffect(() => {
    async function fetchMetrics() {
      setLoadingMetrics(true);
      try {
        const res = await fetch('/api/admin/metrics');
        if (res.ok) {
          const data = await res.json();
          setMetrics(data);
        }
      } catch (err) {
        console.error('Error fetching dashboard metrics:', err);
      } finally {
        setLoadingMetrics(false);
      }
    }
    fetchMetrics();
  }, [refreshTrigger, captchaToken]);

  // Load KeyLine widget assets to preview inside the Playground dynamically
  useEffect(() => {
    // Inject CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/cdn/widget.css';
    link.id = 'keyline-widget-css';
    document.head.appendChild(link);

    // Inject JS script
    const script = document.createElement('script');
    script.src = '/cdn/widget.js';
    script.async = true;
    script.id = 'keyline-widget-js';
    document.body.appendChild(script);

    // Hook up global callback for the CAPTCHA widget
    (window as any).onPlaygroundCaptchaComplete = (token: string) => {
      setCaptchaToken(token);
      setPlaygroundLogs(prev => [
        `[${new Date().toLocaleTimeString()}] ✔ Checkbox ticked. CAPTCHA token issued by backend.`,
        ...prev
      ]);
    };

    return () => {
      // Clean up injected DOM elements on unmount
      const existingLink = document.getElementById('keyline-widget-css');
      if (existingLink) existingLink.remove();
      const existingScript = document.getElementById('keyline-widget-js');
      if (existingScript) existingScript.remove();
      delete (window as any).onPlaygroundCaptchaComplete;
    };
  }, []);

  // Hook into re-rendering or triggering widget.js init
  const widgetContainerRef = useRef<HTMLDivElement>(null);
  const [widgetKey, setWidgetKey] = useState(0);

  const reloadWidget = () => {
    setCaptchaToken(null);
    setVerificationResult(null);
    setPlaygroundMousePoints([]);
    setPlaygroundMetrics({ speed: 0, variance: 0, straightness: 0, count: 0 });
    setPlaygroundLogs([]);
    setWidgetKey(prev => prev + 1);

    // Give it a brief moment to clear, then recreate & call initialize
    setTimeout(() => {
      if ((window as any).KeyLineCAPTCHA) {
        (window as any).KeyLineCAPTCHA.init();
        setPlaygroundLogs(prev => [
          `[${new Date().toLocaleTimeString()}] ⚙ KeyLine widget initialized. Active scanning system engaged.`,
          ...prev
        ]);
      }
    }, 50);
  };

  useEffect(() => {
    reloadWidget();
  }, [widgetKey, simulateSuspicion]);

  // Track playground mouse telemetry for real-time visual plotter
  const playgroundAreaRef = useRef<HTMLDivElement>(null);
  const handlePlaygroundMouseMove = (e: React.MouseEvent) => {
    if (!playgroundAreaRef.current) return;
    const rect = playgroundAreaRef.current.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);
    const t = Date.now();

    const newPoints = [...playgroundMousePoints, { x, y, t }];
    if (newPoints.length > 80) newPoints.shift();
    setPlaygroundMousePoints(newPoints);

    // Calculate micro-statistics
    if (newPoints.length > 2) {
      const speeds: number[] = [];
      let totalSpeed = 0;
      let straightnessDev = 0;

      for (let i = 1; i < newPoints.length; i++) {
        const prev = newPoints[i - 1];
        const curr = newPoints[i];
        const dist = Math.sqrt(Math.pow(curr.x - prev.x, 2) + Math.pow(curr.y - prev.y, 2));
        const dt = (curr.t - prev.t) || 1;
        const s = dist / dt;
        speeds.push(s);
        totalSpeed += s;
      }

      const avgSpeed = totalSpeed / speeds.length;
      const speedVar = speeds.reduce((acc, s) => acc + Math.pow(s - avgSpeed, 2), 0) / speeds.length;

      // Calculate simple curvature straightness deviation
      const pStart = newPoints[0];
      const pEnd = newPoints[newPoints.length - 1];
      const dx = pEnd.x - pStart.x;
      const dy = pEnd.y - pStart.y;
      const distTotal = Math.sqrt(dx * dx + dy * dy);

      let maxDeviation = 0;
      newPoints.forEach(pt => {
        if (distTotal > 10) {
          const num = Math.abs(dy * pt.x - dx * pt.y + pStart.x * pEnd.y - pEnd.x * pStart.y);
          const dev = num / distTotal;
          if (dev > maxDeviation) maxDeviation = dev;
        }
      });

      setPlaygroundMetrics({
        speed: +(avgSpeed * 10).toFixed(2), // scaled for display readability
        variance: +(speedVar * 100).toFixed(2),
        straightness: +maxDeviation.toFixed(1),
        count: newPoints.length
      });
    }
  };

  // Submit CAPTCHA token to verify API
  const handleVerifyToken = async () => {
    if (!captchaToken) return;
    setVerifyingToken(true);
    setPlaygroundLogs(prev => [
      `[${new Date().toLocaleTimeString()}] 🚀 Initiating backend verification query using token...`,
      ...prev
    ]);

    try {
      const res = await fetch('/api/captcha/verify-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: captchaToken,
          secretKey: DEVELOPER_SECRET_KEY
        })
      });

      if (res.ok) {
        const result = await res.json();
        setVerificationResult(result);
        setPlaygroundLogs(prev => [
          `[${new Date().toLocaleTimeString()}] 📡 Verify API response: ${result.success ? '✔ PASSED' : '❌ FAILED'} (Score: ${result.score})`,
          `[${new Date().toLocaleTimeString()}] 🔒 Verified under IP: ${result.ip || '127.0.0.1'}`,
          ...prev
        ]);
        setRefreshTrigger(prev => prev + 1); // reload logs dashboard
      } else {
        const errorData = await res.json();
        setPlaygroundLogs(prev => [
          `[${new Date().toLocaleTimeString()}] ❌ Verify API failure: ${errorData.message}`,
          ...prev
        ]);
      }
    } catch (err) {
      console.error(err);
      setPlaygroundLogs(prev => [
        `[${new Date().toLocaleTimeString()}] ❌ Network error trying to connect to Verify API.`,
        ...prev
      ]);
    } finally {
      setVerifyingToken(false);
    }
  };

  // Clear server logs and seed fresh logs
  const handleResetMetrics = async () => {
    if (!confirm('Are you sure you want to reset all server diagnostics logs to fresh mock metrics?')) return;
    try {
      const res = await fetch('/api/admin/reset', { method: 'POST' });
      if (res.ok) {
        setRefreshTrigger(prev => prev + 1);
        alert('Server logs reset successfully with gorgeous mock records.');
      }
    } catch (err) {
      console.error('Failed to reset logs:', err);
    }
  };

  // Helper copy code snippet to clipboard
  const handleCopyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(id);
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  // Dynamic installation snippets
  const htmlSnippet = `<!-- 1. Include KeyLine Styles inside <head> -->
<link rel="stylesheet" href="${window.location.origin}/cdn/widget.css" />

<!-- 2. Add target container inside your HTML form -->
<form action="/your-backend" method="POST">
  <div class="keyline-captcha" 
       data-sitekey="${DEVELOPER_SITE_KEY}" 
       data-callback="${customCallback}">
  </div>
  <button type="submit">Submit Form</button>
</form>

<!-- 3. Load KeyLine Integration Script before </body> -->
<script src="${window.location.origin}/cdn/widget.js" async></script>

<!-- 4. Implement your success callback listener -->
<script>
  function ${customCallback}(token) {
    console.log("CAPTCHA validated! Secure verification token received:", token);
  }
</script>`;

  const nodeSnippet = `// Server-side Route integration (Express Node.js example)
import express from 'express';
import fetch from 'node-fetch'; // or built-in fetch on modern Node

const app = express();
app.use(express.json());

app.post('/your-backend', async (req, res) => {
  // Grab the hidden token generated automatically by KeyLine widget
  const token = req.body['keyline-captcha-token'];
  
  if (!token) {
    return res.status(400).json({ success: false, message: 'CAPTCHA token is missing.' });
  }

  // Request secure check from KeyLine verify endpoint
  const response = await fetch('${window.location.origin}/api/captcha/verify-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: token,
      secretKey: 'YOUR_SECRET_KEY_HERE' // e.g. ${DEVELOPER_SECRET_KEY}
    })
  });

  const verification = await response.json();

  if (verification.success && verification.score < 0.5) {
    // CAPTCHA passed! Process transaction safely...
    res.json({ success: true, message: 'Transaction verified successfully!' });
  } else {
    // BOT or Suspicious attempt blocked
    res.status(403).json({ 
      success: false, 
      message: 'Access denied. Bot behavior detected.',
      score: verification.score 
    });
  }
});`;

  // Filtering recent logs
  const filteredLogs = metrics.logs.filter((log: any) => {
    const matchesSearch = 
      log.ip.toLowerCase().includes(searchTerm.toLowerCase()) || 
      log.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.userAgent.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (statusFilter === 'passed') return matchesSearch && log.status === 'passed';
    if (statusFilter === 'failed') return matchesSearch && log.status === 'failed';
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-orange-500 selection:text-white">
      {/* Top Banner Navigation Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-orange-600 p-2.5 rounded-lg flex items-center justify-center shadow-md shadow-orange-500/20">
            <Shield className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg text-slate-900 tracking-tight">KeyLine vCAPTCHA</span>
              <span className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-orange-200">v1.2.0</span>
            </div>
            <p className="text-xs text-slate-500 font-medium">Glowing Orange • Behavioral Bot Mitigation</p>
          </div>
        </div>

        {/* Global Stats bar */}
        <div className="hidden lg:flex items-center gap-6">
          <div className="flex items-center gap-2 text-xs border-r border-slate-200 pr-5">
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></div>
            <span className="text-slate-500 font-medium">Core Engine Status:</span>
            <span className="text-emerald-600 font-bold">ACTIVE & SCANNING</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Site Key:</span>
            <code className="bg-slate-100 text-slate-700 font-mono px-2 py-0.5 rounded text-[10px]">{DEVELOPER_SITE_KEY}</code>
          </div>
        </div>

        {/* Tab Switching Menu */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button 
            onClick={() => setActiveTab('playground')}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'playground' 
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' 
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            Playground
          </button>
          <button 
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'analytics' 
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' 
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            Analytics
          </button>
          <button 
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'logs' 
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' 
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Logs Explorer
          </button>
          <button 
            onClick={() => setActiveTab('docs')}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'docs' 
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' 
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            Integration
          </button>
        </div>
      </header>

      {/* Main Body Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 flex flex-col gap-6">
        
        {/* Row 1: Metrics Quick Snapshot */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-orange-200 transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Challenges</span>
              <Layers className="w-4 h-4 text-slate-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <div>
              <span className="text-3xl font-extrabold text-slate-950 font-mono tracking-tight">
                {loadingMetrics ? '...' : metrics.overview.totalRequests}
              </span>
              <p className="text-[10px] text-slate-500 mt-1 font-semibold">Verification attempts</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-emerald-200 transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pass Rate</span>
              <UserCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div>
              <span className="text-3xl font-extrabold text-slate-950 font-mono tracking-tight">
                {loadingMetrics ? '...' : `${metrics.overview.passRatePercent}%`}
              </span>
              <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
                <div 
                  className="bg-emerald-500 h-1.5 rounded-full" 
                  style={{ width: `${loadingMetrics ? 100 : metrics.overview.passRatePercent}%` }}
                ></div>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-red-200 transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bot Intercepts</span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <div>
              <span className="text-3xl font-extrabold text-slate-950 font-mono tracking-tight">
                {loadingMetrics ? '...' : metrics.overview.failedCount}
              </span>
              <p className="text-[10px] text-rose-500 mt-1 font-bold">
                Blocked {loadingMetrics ? '...' : +((metrics.overview.failedCount / Math.max(1, metrics.overview.totalRequests)) * 100).toFixed(1)}% of traffic
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-orange-200 transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Avg Risk Score</span>
              <ShieldCheck className="w-4 h-4 text-orange-500" />
            </div>
            <div>
              <span className="text-3xl font-extrabold text-slate-950 font-mono tracking-tight">
                {loadingMetrics ? '...' : metrics.overview.avgRiskScore}
              </span>
              <p className="text-[10px] text-slate-500 mt-1 font-semibold">Threshold set to &lt; 0.50</p>
            </div>
          </div>

          <div className="col-span-2 lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm hover:border-orange-200 transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">System Reset</span>
              <RotateCcw className="w-4 h-4 text-slate-400 hover:text-slate-900 cursor-pointer" onClick={handleResetMetrics} />
            </div>
            <div>
              <button 
                onClick={handleResetMetrics}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Flush Logs Cache
              </button>
              <p className="text-[9px] text-slate-400 text-center mt-1.5 font-medium">Re-seeds diagnostics log timeline</p>
            </div>
          </div>
        </section>

        {/* Tab content renderer */}
        {activeTab === 'playground' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Live widget and visual plotter sandbox */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col gap-6 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Live Captcha Sandbox</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Interact with the real CDN-linked widget and see biometric analytics in action.</p>
                </div>
                <button 
                  onClick={reloadWidget}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-1.5 rounded-lg border border-slate-200 transition-all flex items-center justify-center cursor-pointer"
                  title="Reload Captcha State"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Simulation Configuration Bar */}
              <div className="bg-orange-50/50 rounded-xl border border-orange-100 p-4 grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Sliders className="w-3.5 h-3.5 text-orange-500" />
                      Biometric Strictness
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input 
                      type="checkbox" 
                      id="sim-sus" 
                      checked={simulateSuspicion} 
                      onChange={(e) => setSimulateSuspicion(e.target.checked)}
                      className="rounded border-slate-300 text-orange-600 focus:ring-orange-500 h-4 w-4 cursor-pointer"
                    />
                    <label htmlFor="sim-sus" className="text-xs text-slate-600 font-semibold select-none cursor-pointer">
                      Force Stage 2 pattern puzzle
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-400">Triggers detailed hand-movement canvas trace challenge.</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <BugIcon className="w-3.5 h-3.5 text-orange-500" />
                    Honeypot Injection
                  </label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="checkbox" 
                      id="sim-hp" 
                      checked={simulateHoneypot} 
                      onChange={(e) => {
                        setSimulateHoneypot(e.target.checked);
                        // Inject value to hidden honeypot input inside the widget
                        setTimeout(() => {
                          const hpInp = document.querySelector('.keyline-hidden-hp-field') as HTMLInputElement;
                          if (hpInp) {
                            hpInp.value = e.target.checked ? "http://bot-automated-spammer.ru" : "";
                          }
                        }, 100);
                      }}
                      className="rounded border-slate-300 text-orange-600 focus:ring-orange-500 h-4 w-4 cursor-pointer"
                    />
                    <label htmlFor="sim-hp" className="text-xs text-slate-600 font-semibold select-none cursor-pointer">
                      Simulate Bot Form Fill
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-400">Fills the invisible honeypot, flagging instant bot risk score (1.00).</p>
                </div>
              </div>

              {/* Interactive Plotter Area & Captcha integration container */}
              <div className="flex flex-col gap-6 items-center py-6 justify-center bg-slate-50 border border-slate-200 border-dashed rounded-xl relative group">
                <span className="absolute top-3 left-3 bg-slate-900 text-white font-mono text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  Biometric Track Pad
                </span>
                
                {/* SVG Visual Cursor Tracker Plotter overlay */}
                <div 
                  ref={playgroundAreaRef}
                  onMouseMove={handlePlaygroundMouseMove}
                  className="w-full max-w-[400px] h-[220px] bg-white border border-slate-200 rounded-xl relative shadow-sm flex items-center justify-center p-6 overflow-hidden cursor-crosshair"
                >
                  {/* Draw mouse path in orange! */}
                  {playgroundMousePoints.length > 1 && (
                    <svg className="absolute inset-0 w-full h-full pointer-events-none">
                      <defs>
                        <linearGradient id="glowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#ff5a00" stopOpacity="0.8" />
                          <stop offset="100%" stopColor="#ffaa00" stopOpacity="0.2" />
                        </linearGradient>
                        <filter id="glowFilter">
                          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                          <feMerge>
                            <feMergeNode in="coloredBlur"/>
                            <feMergeNode in="SourceGraphic"/>
                          </feMerge>
                        </filter>
                      </defs>
                      <path
                        d={`M ${playgroundMousePoints[0].x} ${playgroundMousePoints[0].y} ` + 
                           playgroundMousePoints.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')}
                        fill="none"
                        stroke="url(#glowGrad)"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#glowFilter)"
                      />
                      {/* Anchor points */}
                      {playgroundMousePoints.slice(-5).map((p, i) => (
                        <circle 
                          key={i} 
                          cx={p.x} 
                          cy={p.y} 
                          r={i === 4 ? 4 : 2} 
                          fill="#ff6b00" 
                          opacity={0.3 + (i * 0.15)} 
                        />
                      ))}
                    </svg>
                  )}

                  {/* Absolute widget insert wrapper */}
                  <div key={`${widgetKey}-${simulateSuspicion}`} className="relative z-10 w-full max-w-[340px]">
                    <div 
                      className="keyline-captcha mx-auto" 
                      data-sitekey={DEVELOPER_SITE_KEY}
                      data-callback="onPlaygroundCaptchaComplete"
                    ></div>
                  </div>

                  {playgroundMousePoints.length === 0 && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 pointer-events-none select-none text-center p-6 gap-2">
                      <MousePointer className="w-8 h-8 text-slate-300 animate-bounce" />
                      <p className="text-xs font-semibold">Move your mouse inside this canvas</p>
                      <p className="text-[10px]">Your cursor trajectories will plot here in real-time</p>
                    </div>
                  )}
                </div>

                {/* Simulated Verification response area */}
                {captchaToken && (
                  <div className="w-full max-w-[400px] flex flex-col gap-3 px-6 animation-fade-in">
                    <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs text-emerald-800 font-bold">
                        <span className="flex items-center gap-1">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          1. Form Verification Token Issued (Client-Side)
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono px-2 py-0.5 rounded">JWT</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input 
                          type="text" 
                          readOnly 
                          value={captchaToken} 
                          className="flex-1 bg-white border border-emerald-200 text-[10px] font-mono p-2 rounded text-slate-600 select-all" 
                        />
                        <button 
                          onClick={() => handleCopyCode(captchaToken, 'payload-token')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded cursor-pointer"
                          title="Copy Token"
                        >
                          {copiedSnippet === 'payload-token' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        This signed token was loaded into the form's hidden input automatically. Submit it to your server backend route.
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button 
                        onClick={handleVerifyToken}
                        disabled={verifyingToken}
                        className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 text-white font-bold text-xs py-3 px-4 rounded-xl shadow-md shadow-orange-500/10 flex items-center justify-center gap-2 cursor-pointer transition-all"
                      >
                        {verifyingToken ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Querying Verify API...
                          </>
                        ) : (
                          <>
                            <Shield className="w-4 h-4" />
                            2. Query backend '/verify-token' API
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Final verify response card block */}
                {verificationResult && (
                  <div className="w-full max-w-[400px] px-6 animation-fade-in mt-2">
                    <div className={`p-4 rounded-xl border ${
                      verificationResult.success 
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}>
                      <h4 className="text-xs font-bold mb-2 flex items-center justify-between">
                        <span>Backend Decoupled Authentication Verification Output</span>
                        <span className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase ${
                          verificationResult.success ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-200 text-rose-800'
                        }`}>
                          {verificationResult.success ? 'Passed' : 'Blocked'}
                        </span>
                      </h4>
                      <div className="grid grid-cols-2 gap-3 text-[11px] mb-3 font-mono">
                        <div>
                          <span className="text-slate-500 block">Biometric Score</span>
                          <span className="font-extrabold text-sm">{verificationResult.score}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Verification Status</span>
                          <span className="font-extrabold text-sm">{verificationResult.success ? 'SAFE HUMAN' : 'SUSPICIOUS BOT'}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Request IP</span>
                          <span className="font-extrabold">{verificationResult.ip || '127.0.0.1'}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Token Exp</span>
                          <span className="font-extrabold">15 Minutes</span>
                        </div>
                      </div>
                      <p className="text-[10px] border-t pt-2 border-slate-200/50">
                        <strong>Diagnostics explanation:</strong> {verificationResult.success ? 'Natural micro-behaviors validated.' : 'Anomalous trajectory or trigger condition breached.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Live debug metrics terminal monitor */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Telemetry metrics monitor card */}
              <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 shadow-xl border border-slate-800 flex flex-col gap-4 relative">
                <div className="absolute top-4 right-4 bg-orange-600/20 border border-orange-500/50 text-orange-400 font-bold font-mono text-[9px] px-2 py-0.5 rounded">
                  REAL-TIME telemetry
                </div>
                <div>
                  <h3 className="text-sm font-extrabold tracking-tight text-white flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-orange-500" />
                    Biometric Analyzer Monitor
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1">Estimating risk calculations on the client interaction field...</p>
                </div>

                <div className="grid grid-cols-2 gap-4 border-y border-slate-800 py-4 font-mono text-xs">
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Trace Points</span>
                    <span className="text-base font-extrabold text-orange-400">{playgroundMetrics.count}</span>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Speed (px/ms)</span>
                    <span className="text-base font-extrabold text-orange-400">{playgroundMetrics.speed}</span>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Straightness Deviation</span>
                    <span className="text-base font-extrabold text-orange-400">{playgroundMetrics.straightness} px</span>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Velocity Jitter</span>
                    <span className="text-base font-extrabold text-orange-400">{playgroundMetrics.variance}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dynamic Risk Rules Evaluator</h4>
                  <ul className="text-[11px] space-y-1.5 font-mono text-slate-300">
                    <li className="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800">
                      <span>1. Honeypot check:</span>
                      <span className={simulateHoneypot ? 'text-red-500 font-bold' : 'text-emerald-500'}>
                        {simulateHoneypot ? 'TRIGGERED (1.00)' : 'CLEAN'}
                      </span>
                    </li>
                    <li className="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800">
                      <span>2. Coordinate linearity:</span>
                      <span className={playgroundMetrics.straightness > 0 && playgroundMetrics.straightness < 1.5 && playgroundMetrics.count > 5 ? 'text-red-400 font-bold' : 'text-emerald-500'}>
                        {playgroundMetrics.straightness > 0 && playgroundMetrics.straightness < 1.5 && playgroundMetrics.count > 5 ? 'SUSPICIOUS (Perfect line)' : 'CLEAN (Human curvature)'}
                      </span>
                    </li>
                    <li className="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800">
                      <span>3. Velocity variance:</span>
                      <span className={playgroundMetrics.variance > 0 && playgroundMetrics.variance < 1 ? 'text-red-400 font-bold' : 'text-emerald-500'}>
                        {playgroundMetrics.variance > 0 && playgroundMetrics.variance < 1 ? 'SUSPICIOUS (Constant speed)' : 'CLEAN'}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Event logging console */}
              <div className="bg-slate-950 rounded-2xl p-6 shadow-md border border-slate-900 font-mono text-xs text-slate-300 flex-1 flex flex-col gap-3 min-h-[220px]">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2.5">
                  <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-slate-400" />
                    Console Output Logs
                  </span>
                  <button 
                    onClick={() => setPlaygroundLogs([])}
                    className="text-[10px] text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    Clear Logs
                  </button>
                </div>
                
                <div className="flex-1 overflow-y-auto max-h-[260px] space-y-2 pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                  {playgroundLogs.length === 0 ? (
                    <div className="text-slate-600 text-center py-12">
                      Waiting for biometrics telemetry activity...
                    </div>
                  ) : (
                    playgroundLogs.map((log, index) => (
                      <div key={index} className="leading-relaxed border-l-2 border-slate-800 pl-2">
                        {log}
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Custom SVG Line Chart */}
            <div className="md:col-span-8 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Traffic Diagnostics Timeline</h3>
                <p className="text-xs text-slate-500 mt-0.5">Historical breakdown of human validations vs bot mitigations over the past 7 days.</p>
              </div>

              {loadingMetrics ? (
                <div className="h-[280px] flex items-center justify-center text-slate-400">
                  Loading telemetry analytics...
                </div>
              ) : metrics.timeline.length === 0 ? (
                <div className="h-[280px] flex items-center justify-center text-slate-400 border border-slate-100 rounded-xl bg-slate-50">
                  No traffic history registered yet. Click "Flush Logs Cache" to seed historical logs.
                </div>
              ) : (
                <div className="relative pt-4">
                  <div className="flex justify-end gap-4 text-xs font-bold mb-4">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 bg-emerald-500 rounded-full inline-block"></span>Passed Attempts</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 bg-rose-500 rounded-full inline-block"></span>Failed Bot Blocks</span>
                  </div>

                  {/* Responsive Beautiful SVG Graph */}
                  <div className="w-full overflow-x-auto">
                    <svg viewBox="0 0 700 240" className="w-full min-w-[600px] h-[240px]">
                      {/* Grid Lines */}
                      <line x1="40" y1="20" x2="680" y2="20" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="40" y1="75" x2="680" y2="75" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="40" y1="130" x2="680" y2="130" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="40" y1="185" x2="680" y2="185" stroke="#e2e8f0" strokeWidth="1.5" />
                      
                      {/* Axis Label */}
                      <text x="35" y="190" fontSize="10" textAnchor="end" fill="#94a3b8" className="font-mono">0</text>
                      <text x="35" y="135" fontSize="10" textAnchor="end" fill="#94a3b8" className="font-mono">10</text>
                      <text x="35" y="80" fontSize="10" textAnchor="end" fill="#94a3b8" className="font-mono">20</text>
                      <text x="35" y="25" fontSize="10" textAnchor="end" fill="#94a3b8" className="font-mono">30</text>

                      {/* Line paths calculation */}
                      {(() => {
                        const points = metrics.timeline;
                        const spacing = 640 / (points.length - 1 || 1);
                        const scale = (val: number) => 185 - (val / 30) * 165; // Scale max 30 attempts per bucket

                        let passCoords = '';
                        let failCoords = '';

                        points.forEach((pt: any, idx: number) => {
                          const x = 40 + idx * spacing;
                          const py = scale(pt.passed);
                          const fy = scale(pt.failed);

                          if (idx === 0) {
                            passCoords = `M ${x} ${py}`;
                            failCoords = `M ${x} ${fy}`;
                          } else {
                            passCoords += ` L ${x} ${py}`;
                            failCoords += ` L ${x} ${fy}`;
                          }
                        });

                        return (
                          <>
                            {/* Passed path (glowing green) */}
                            <path d={passCoords} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
                            {/* Failed path (glowing red) */}
                            <path d={failCoords} fill="none" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" />

                            {/* Data points */}
                            {points.map((pt: any, idx: number) => {
                              const x = 40 + idx * spacing;
                              const py = scale(pt.passed);
                              const fy = scale(pt.failed);

                              return (
                                <g key={idx}>
                                  <circle cx={x} cy={py} r="4.5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
                                  <circle cx={x} cy={fy} r="4.5" fill="#f43f5e" stroke="#ffffff" strokeWidth="2" />
                                  <text x={x} y="212" fontSize="9" textAnchor="middle" fill="#64748b" className="font-sans font-bold">
                                    {pt.date}
                                  </text>
                                </g>
                              );
                            })}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>
              )}
            </div>

            {/* Custom SVG Risk Score distribution chart */}
            <div className="md:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Risk Score Density</h3>
                <p className="text-xs text-slate-500 mt-0.5">Frequency count of biometrics risk scoring buckets.</p>
              </div>

              {loadingMetrics ? (
                <div className="h-[280px] flex items-center justify-center text-slate-400">
                  Loading density distribution...
                </div>
              ) : (
                <div className="flex flex-col gap-3 justify-center pt-2">
                  {metrics.distribution.map((dist: any, index: number) => {
                    const maxVal = Math.max(...metrics.distribution.map((d: any) => d.count), 1);
                    const pct = (dist.count / maxVal) * 100;
                    
                    return (
                      <div key={index} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                          <span>{dist.name}</span>
                          <span className="font-mono bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded text-[10px]">
                            {dist.count} triggers
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              index < 2 ? 'bg-emerald-500' : index === 2 ? 'bg-yellow-500' : 'bg-orange-500 shadow-sm shadow-orange-500/20'
                            }`}
                            style={{ width: `${pct}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                  
                  <div className="bg-slate-50 rounded-xl border border-slate-150 p-3 text-[10px] text-slate-500 leading-relaxed mt-4">
                    <strong>Notice:</strong> High frequency clustering above <strong>0.60 (High)</strong> indicates bot scans, successfully mitigated by the <strong>Stage 2 trace sequence</strong>.
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        {activeTab === 'logs' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
            
            {/* Filter and control panel */}
            <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Security Access Logs</h3>
                <p className="text-xs text-slate-500 mt-0.5">Real-time telemetry table detailing the latest visitor scans.</p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                {/* Search Bar */}
                <div className="relative w-full sm:w-64">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <Search className="w-4 h-4 text-slate-400" />
                  </span>
                  <input 
                    type="text" 
                    placeholder="Search by IP, UA, Reason..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                  />
                </div>

                {/* Filter Selector */}
                <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg p-1 bg-slate-50">
                  {(['all', 'passed', 'failed'] as const).map(status => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`text-[11px] font-bold px-3 py-1.5 rounded-md capitalize transition-all cursor-pointer ${
                        statusFilter === status 
                          ? 'bg-white text-slate-950 shadow-sm border border-slate-100' 
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Main Logs Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-bold">
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Client IP</th>
                    <th className="p-4">Browser User Agent</th>
                    <th className="p-4">Biometrics Risk</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Diagnostics Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingMetrics ? (
                    <tr>
                      <td colSpan={6} className="text-center p-12 text-slate-400">
                        Querying real-time records...
                      </td>
                    </tr>
                  ) : filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center p-12 text-slate-400">
                        No telemetry logs match current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 whitespace-nowrap text-slate-500 font-mono text-[10px]">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="p-4 whitespace-nowrap text-slate-800 font-mono font-semibold">
                          {log.ip}
                        </td>
                        <td className="p-4 max-w-[200px] truncate text-slate-500 font-medium" title={log.userAgent}>
                          {log.userAgent}
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-full ${
                              log.score < 0.2 ? 'bg-emerald-500' : log.score < 0.5 ? 'bg-yellow-500' : 'bg-rose-500 animate-pulse'
                            }`}></span>
                            <span className="font-mono font-bold text-slate-900">{log.score}</span>
                          </div>
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            log.status === 'passed' 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}>
                            {log.status === 'passed' ? 'PASSED' : 'BLOCKED'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-600 font-medium leading-relaxed max-w-[280px]">
                          {log.honeypotTriggered && (
                            <span className="bg-red-100 text-red-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-red-200 mr-1.5">
                              HONEYPOT
                            </span>
                          )}
                          {log.secondaryChallengePassed && (
                            <span className="bg-orange-100 text-orange-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-orange-200 mr-1.5">
                              STAGE 2 PASS
                            </span>
                          )}
                          {log.reason}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination / Size banner */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-400 font-semibold flex justify-between items-center">
              <span>Showing last {filteredLogs.length} attempts in recent memory.</span>
              <span>Securely compiled with ES6 standards.</span>
            </div>

          </div>
        )}

        {activeTab === 'docs' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Widget Interactive customizer settings */}
            <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-5">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                  <Sliders className="w-4.5 h-4.5 text-orange-600" />
                  Widget Customizer
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Tailor markup parameters inside KeyLine's tag attributes.</p>
              </div>

              <div className="flex flex-col gap-4 text-xs font-semibold">
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-700">Display Label Text</label>
                  <input 
                    type="text" 
                    value={customLabel} 
                    onChange={(e) => setCustomLabel(e.target.value)}
                    className="border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:bg-white text-xs outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                    placeholder="e.g. I'm Human"
                  />
                  <p className="text-[10px] text-slate-400">Injected inside the checkbox row.</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-700">Client Callback Handler Name</label>
                  <input 
                    type="text" 
                    value={customCallback} 
                    onChange={(e) => setCustomCallback(e.target.value)}
                    className="border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:bg-white text-xs outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 font-mono"
                    placeholder="e.g. onCaptchaSuccess"
                  />
                  <p className="text-[10px] text-slate-400">Gets dispatched with the resulting verification JWT.</p>
                </div>

                <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 flex flex-col gap-2">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Default Integration Keys</h4>
                  <div className="text-[11px] font-mono text-slate-700 space-y-1.5">
                    <div>
                      <span className="text-slate-400 block font-sans font-bold">Default Demo Site Key:</span>
                      <code>{DEVELOPER_SITE_KEY}</code>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-sans font-bold">Default Demo Secret Key:</span>
                      <code>{DEVELOPER_SECRET_KEY}</code>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Code snippets and deployment instructions */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              
              {/* Frontend HTML/JS block code */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Step 1: Frontend Client Integration</h3>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">Incorporate the KeyLine vCAPTCHA elements in any HTML form.</p>
                  </div>
                  <button 
                    onClick={() => handleCopyCode(htmlSnippet, 'client-code')}
                    className="bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold py-1.5 px-3 rounded-lg border border-slate-200 shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedSnippet === 'client-code' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedSnippet === 'client-code' ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
                <div className="bg-slate-950 p-4 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed max-h-[340px]">
                  <pre>{htmlSnippet}</pre>
                </div>
              </div>

              {/* Backend integration route */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Step 2: Backend Decoupled API Verification</h3>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">Verify incoming JWT validation tokens securely on your route handler.</p>
                  </div>
                  <button 
                    onClick={() => handleCopyCode(nodeSnippet, 'server-code')}
                    className="bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold py-1.5 px-3 rounded-lg border border-slate-200 shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedSnippet === 'server-code' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedSnippet === 'server-code' ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
                <div className="bg-slate-950 p-4 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed max-h-[340px]">
                  <pre>{nodeSnippet}</pre>
                </div>
              </div>

              {/* Deployment info card */}
              <div className="bg-slate-900 text-slate-200 p-6 rounded-2xl shadow-md border border-slate-800 flex flex-col gap-4">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-orange-500" />
                  KeyLine Deployment & Execution Instructions
                </h3>
                
                <div className="text-xs space-y-3 font-medium text-slate-300 leading-relaxed">
                  <div className="border-l-2 border-orange-500 pl-3">
                    <p className="text-white font-bold">1. Native Port Binding & Reverse Proxy</p>
                    <p className="text-slate-400 mt-0.5">The custom Express server is hardcoded to listen on port 3000 to meet platform specifications, acting as both backend API routes and host asset directory server.</p>
                  </div>

                  <div className="border-l-2 border-orange-500 pl-3">
                    <p className="text-white font-bold">2. Run Local Dev Server</p>
                    <p className="text-slate-400 mt-0.5">Execute <code>npm run dev</code>. The custom server loads, mounting Vite Dev server inside Express via native ESM. Your React code hot-reloads instantly alongside Express APIs.</p>
                  </div>

                  <div className="border-l-2 border-orange-500 pl-3">
                    <p className="text-white font-bold">3. Production Build & Start Command</p>
                    <p className="text-slate-400 mt-0.5">To deploy or host: run <code>npm run build</code> (which outputs React client-side assets inside <code>/dist</code>). Then trigger <code>npm run start</code> which starts the standalone custom Express server serving those pre-compiled static files.</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* Page Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-400 font-medium">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 KeyLine vCAPTCHA. Created under ES6 Enterprise and Google Cloud standards.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-slate-600">Privacy Policy</a>
            <a href="#" className="hover:text-slate-600">Terms of Service</a>
            <a href="#" className="hover:text-slate-600">Security Architecture</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Extra custom micro SVG icons to avoid missing packages
function BugIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m8 2 1.88 1.88" />
      <path d="M14.12 3.88 16 2" />
      <path d="M9 7.13v-1a3.001 3.001 0 1 1 6 0v1" />
      <path d="M12 20c-4.97 0-9-4.03-9-9 0-1.12.2-2.2.57-3.2" />
      <path d="M5.38 7C6.84 5.2 9.13 4 12 4s5.16 1.2 6.62 3" />
      <path d="M20.43 7.8c.37 1 .57 2.08.57 3.2 0 4.97-4.03 9-9 9" />
      <path d="M12 4v16" />
      <path d="M3 11h18" />
      <path d="m19 14 3-1" />
      <path d="m2 13 3 1" />
      <path d="m18 18 3 1" />
      <path d="M3 19l3-1" />
      <path d="M21 7.8 18 8" />
      <path d="M6 8 3 7.8" />
    </svg>
  );
}
