/**
 * KeyLine vCAPTCHA client-side integration widget.
 * Respects pure HTML-based widgets or JS declarations.
 */
(function() {
  // Ensure we only initialize once per script load
  if (window.KeyLineCAPTCHA) return;

  const KeyLineCAPTCHA = {
    // Initialize standard elements on page load
    init() {
      const widgets = document.querySelectorAll('.keyline-captcha');
      widgets.forEach((container, index) => {
        if (container.getAttribute('data-initialized')) return;
        this.renderWidget(container, index);
      });
    },

    // Renders the glowing orange CAPTCHA container
    renderWidget(container, index) {
      container.setAttribute('data-initialized', 'true');
      
      const siteKey = container.getAttribute('data-sitekey') || 'keyline_site_demo_abcdef';
      const callbackName = container.getAttribute('data-callback');

      // Create unique ID
      const widgetId = `keyline-captcha-widget-${index}-${Math.floor(Math.random() * 10000)}`;
      container.id = widgetId;

      // HTML template structure
      container.innerHTML = `
        <div class="keyline-captcha-container" id="${widgetId}-card">
          <!-- Honeypot protection to catch automation scripts -->
          <input type="text" name="keyline_email_confirm" class="keyline-hidden-hp-field" id="${widgetId}-hp" tabindex="-1" autocomplete="off" />
          
          <div class="keyline-captcha-row">
            <div class="keyline-captcha-left">
              <!-- Animated custom glowing orange checkbox -->
              <div class="keyline-checkbox-wrapper" id="${widgetId}-checkbox-container">
                <input type="checkbox" class="keyline-checkbox-input" id="${widgetId}-checkbox" />
                <span class="keyline-checkbox-custom" id="${widgetId}-checkbox-custom"></span>
                <div class="keyline-captcha-spinner" id="${widgetId}-spinner"></div>
              </div>
              <span class="keyline-captcha-label" id="${widgetId}-label">I'm Human</span>
            </div>
            
            <div class="keyline-captcha-brand">
              <a href="#" class="keyline-captcha-logo" target="_blank" rel="noopener noreferrer">
                <span class="keyline-captcha-logo-glowing"></span>KeyLine vCAPTCHA
              </a>
              <div class="keyline-captcha-privacy">Behavior Protection</div>
            </div>
          </div>

          <!-- Secondary Pattern Sequence validation panel (Active only for suspicious traffic) -->
          <div class="keyline-secondary-panel" id="${widgetId}-secondary-panel">
            <div class="keyline-secondary-title">
              <span>Behavioral Check Required</span>
              <span style="color: #ff6b00; font-size: 10px; font-weight: bold;">STAGE 2</span>
            </div>
            <div class="keyline-puzzle-instruction">
              Trace any continuous line connecting at least <strong>3 dots</strong> to verify your motion coordinates.
            </div>
            <div class="keyline-pattern-canvas-container">
              <canvas class="keyline-pattern-canvas" id="${widgetId}-canvas" width="280" height="150"></canvas>
            </div>
            <div class="keyline-secondary-actions">
              <button type="button" class="keyline-btn-action keyline-btn-reset" id="${widgetId}-btn-reset">Reset</button>
              <button type="button" class="keyline-btn-action keyline-btn-verify" id="${widgetId}-btn-verify">Submit Motion</button>
            </div>
          </div>

          <!-- Success / Error Info Alerts -->
          <div class="keyline-captcha-alert" id="${widgetId}-alert"></div>
          
          <!-- Hidden response token input -->
          <input type="hidden" name="keyline-captcha-token" id="${widgetId}-token-input" value="" />
        </div>
      `;

      // Set up variables for behavioral tracking
      const startTime = Date.now();
      const mouseMovements = [];
      let keyboardUsed = false;
      let isVerified = false;
      let challengeId = null;

      // Grab elements
      const card = document.getElementById(`${widgetId}-card`);
      const checkbox = document.getElementById(`${widgetId}-checkbox`);
      const checkboxCustom = document.getElementById(`${widgetId}-checkbox-custom`);
      const spinner = document.getElementById(`${widgetId}-spinner`);
      const checkboxContainer = document.getElementById(`${widgetId}-checkbox-container`);
      const label = document.getElementById(`${widgetId}-label`);
      const secondaryPanel = document.getElementById(`${widgetId}-secondary-panel`);
      const canvas = document.getElementById(`${widgetId}-canvas`);
      const btnReset = document.getElementById(`${widgetId}-btn-reset`);
      const btnVerify = document.getElementById(`${widgetId}-btn-verify`);
      const tokenInput = document.getElementById(`${widgetId}-token-input`);
      const alertDiv = document.getElementById(`${widgetId}-alert`);
      const honeypotInput = document.getElementById(`${widgetId}-hp`);

      // Track mouse/touch vectors inside widget boundary
      const trackMovements = (e) => {
        if (isVerified) return;
        const rect = card.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        mouseMovements.push({
          x: Math.round(clientX - rect.left),
          y: Math.round(clientY - rect.top),
          t: Date.now() - startTime
        });

        // Limit data overhead to last 200 coordinates
        if (mouseMovements.length > 200) {
          mouseMovements.shift();
        }
      };

      card.addEventListener('mousemove', trackMovements);
      card.addEventListener('touchmove', trackMovements, { passive: true });

      // Check if user navigates with keyboard keys (accessibility)
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') {
          keyboardUsed = true;
        }
      });

      // Handle checkbox check trigger
      checkbox.addEventListener('change', async () => {
        if (!checkbox.checked) return;

        // Hide any previous alert state
        alertDiv.style.display = 'none';
        alertDiv.className = 'keyline-captcha-alert';

        // Set card UI state to scanning
        card.classList.add('active-scanning');
        checkboxCustom.style.display = 'none';
        spinner.style.display = 'block';
        label.textContent = 'Analyzing...';
        checkbox.disabled = true;

        try {
          // Initialize challenge session on the server
          const initRes = await fetch('/api/captcha/register-challenge', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          
          if (!initRes.ok) throw new Error('Challenge session initialization failed.');
          const initData = await initRes.json();
          challengeId = initData.challengeId;

          // If server triggers Stage 2 secondary challenge
          if (initData.secondaryRequired) {
            // Unmask the secondary pattern panel
            secondaryPanel.style.display = 'block';
            label.textContent = 'Verification Required';
            this.initPatternPuzzle(canvas, widgetId);
            
            // Re-enable and reset checkbox selection to allow user visual flow
            spinner.style.display = 'none';
            checkboxCustom.style.display = 'block';
            checkbox.checked = false;
            checkbox.disabled = false;
            return;
          }

          // Otherwise, perform direct evaluation
          const timeElapsed = Date.now() - startTime;
          const honeypotVal = honeypotInput.value;

          const verifyRes = await fetch('/api/captcha/submit-verification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              challengeId,
              honeypot: honeypotVal,
              timeElapsed,
              mouseMovements,
              screenSize: { width: window.innerWidth, height: window.innerHeight },
              keyboardUsed,
              secondaryCompleted: false,
              secondarySuccess: false
            })
          });

          const verifyResult = await verifyRes.json();
          
          if (verifyResult.success) {
            // Pass!
            this.handleSuccess(widgetId, verifyResult.token, callbackName);
          } else {
            // Fail!
            this.handleFailure(widgetId, verifyResult.reason || 'High risk score calculated.');
          }

        } catch (err) {
          console.error(err);
          this.handleFailure(widgetId, 'Server connection error. Please try again.');
        } finally {
          card.classList.remove('active-scanning');
        }
      });

      // Reset button inside Stage 2 panel
      btnReset.addEventListener('click', () => {
        this.resetPatternPuzzle(canvas, widgetId);
      });

      // Submit Stage 2 verification
      btnVerify.addEventListener('click', async () => {
        if (!challengeId) return;

        btnVerify.disabled = true;
        btnVerify.textContent = 'Verifying...';

        try {
          const dotsPassed = this.getPatternPuzzlePassedCount(widgetId);
          const drawCompleted = dotsPassed >= 3;

          const timeElapsed = Date.now() - startTime;
          const honeypotVal = honeypotInput.value;

          const verifyRes = await fetch('/api/captcha/submit-verification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              challengeId,
              honeypot: honeypotVal,
              timeElapsed,
              mouseMovements,
              screenSize: { width: window.innerWidth, height: window.innerHeight },
              keyboardUsed,
              secondaryCompleted: true,
              secondarySuccess: drawCompleted
            })
          });

          const verifyResult = await verifyRes.json();

          if (verifyResult.success) {
            secondaryPanel.style.display = 'none';
            this.handleSuccess(widgetId, verifyResult.token, callbackName);
          } else {
            this.handleFailure(widgetId, verifyResult.reason || 'Pattern verification failed.');
            this.resetPatternPuzzle(canvas, widgetId);
          }
        } catch (err) {
          console.error(err);
          this.handleFailure(widgetId, 'Network error. Please try again.');
        } finally {
          btnVerify.disabled = false;
          btnVerify.textContent = 'Submit Motion';
        }
      });
    },

    // Handle verification success status
    handleSuccess(widgetId, token, callbackName) {
      const checkbox = document.getElementById(`${widgetId}-checkbox`);
      const checkboxCustom = document.getElementById(`${widgetId}-checkbox-custom`);
      const spinner = document.getElementById(`${widgetId}-spinner`);
      const label = document.getElementById(`${widgetId}-label`);
      const tokenInput = document.getElementById(`${widgetId}-token-input`);
      const alertDiv = document.getElementById(`${widgetId}-alert`);

      checkbox.checked = true;
      checkbox.disabled = true;
      checkboxCustom.style.display = 'block';
      spinner.style.display = 'none';
      label.textContent = 'Verified Human';
      label.style.color = '#10b981';

      // Insert token into hidden field
      tokenInput.value = token;

      // Display clean toast
      alertDiv.textContent = 'CAPTCHA Passed successfully.';
      alertDiv.className = 'keyline-captcha-alert success';

      // Fire developer-provided callback if it exists
      if (callbackName && typeof window[callbackName] === 'function') {
        try {
          window[callbackName](token);
        } catch (e) {
          console.error('Error in KeyLine CAPTCHA callback:', e);
        }
      }
    },

    // Handle verification failure status
    handleFailure(widgetId, reason) {
      const checkbox = document.getElementById(`${widgetId}-checkbox`);
      const checkboxCustom = document.getElementById(`${widgetId}-checkbox-custom`);
      const spinner = document.getElementById(`${widgetId}-spinner`);
      const label = document.getElementById(`${widgetId}-label`);
      const alertDiv = document.getElementById(`${widgetId}-alert`);

      checkbox.checked = false;
      checkbox.disabled = false;
      checkboxCustom.style.display = 'block';
      spinner.style.display = 'none';
      label.textContent = 'Security Scan Failed';
      label.style.color = '#ef4444';

      alertDiv.textContent = reason || 'Suspicious behavior detected. Please retry.';
      alertDiv.className = 'keyline-captcha-alert error';
    },

    // Interactive Stage 2 Pattern Logic
    puzzleStates: {},

    initPatternPuzzle(canvas, widgetId) {
      const ctx = canvas.getContext('2d');
      const dots = [
        { x: 50, y: 35, id: 1, radius: 8 },
        { x: 140, y: 35, id: 2, radius: 8 },
        { x: 230, y: 35, id: 3, radius: 8 },
        { x: 50, y: 115, id: 4, radius: 8 },
        { x: 140, y: 115, id: 5, radius: 8 },
        { x: 230, y: 115, id: 6, radius: 8 }
      ];

      this.puzzleStates[widgetId] = {
        dots,
        path: [],
        isDrawing: false,
        lastX: 0,
        lastY: 0
      };

      const state = this.puzzleStates[widgetId];

      const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw connecting path lines
        if (state.path.length > 0) {
          ctx.beginPath();
          ctx.strokeStyle = '#ff6b00';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowColor = 'rgba(255, 107, 0, 0.4)';
          ctx.shadowBlur = 6;

          ctx.moveTo(state.path[0].x, state.path[0].y);
          for (let i = 1; i < state.path.length; i++) {
            ctx.lineTo(state.path[i].x, state.path[i].y);
          }
          if (state.isDrawing && state.lastX !== 0) {
            ctx.lineTo(state.lastX, state.lastY);
          }
          ctx.stroke();
          ctx.shadowBlur = 0; // reset
        }

        // Draw dots
        dots.forEach(dot => {
          const isSelected = state.path.some(p => p.id === dot.id);
          
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, isSelected ? 12 : 8, 0, Math.PI * 2);
          ctx.fillStyle = isSelected ? '#ff6b00' : '#d4d4d8';
          ctx.fill();

          // Add a glow ring for selected ones
          if (isSelected) {
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, 16, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 107, 0, 0.25)';
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            // Hover effect ring
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, 12, 0, Math.PI * 2);
            ctx.strokeStyle = '#fafafa';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        });
      };

      const getCoordinates = (e) => {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
          x: clientX - rect.left,
          y: clientY - rect.top
        };
      };

      const checkDotCollision = (x, y) => {
        for (const dot of dots) {
          const dist = Math.sqrt(Math.pow(x - dot.x, 2) + Math.pow(y - dot.y, 2));
          if (dist < 20) { // wider hit boundary for mobile touch ease
            return dot;
          }
        }
        return null;
      };

      const handleStart = (e) => {
        state.isDrawing = true;
        const coords = getCoordinates(e);
        state.lastX = coords.x;
        state.lastY = coords.y;

        const collidedDot = checkDotCollision(coords.x, coords.y);
        if (collidedDot) {
          state.path.push(collidedDot);
        }
        draw();
      };

      const handleMove = (e) => {
        if (!state.isDrawing) return;
        e.preventDefault(); // stop scroll issues on touch
        
        const coords = getCoordinates(e);
        state.lastX = coords.x;
        state.lastY = coords.y;

        const collidedDot = checkDotCollision(coords.x, coords.y);
        if (collidedDot) {
          const alreadyAdded = state.path.some(p => p.id === collidedDot.id);
          if (!alreadyAdded) {
            state.path.push(collidedDot);
          }
        }
        draw();
      };

      const handleEnd = () => {
        state.isDrawing = false;
        draw();
      };

      // Register canvas events
      canvas.addEventListener('mousedown', handleStart);
      canvas.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);

      canvas.addEventListener('touchstart', handleStart, { passive: false });
      canvas.addEventListener('touchmove', handleMove, { passive: false });
      canvas.addEventListener('touchend', handleEnd);

      // Initial Draw
      draw();
    },

    resetPatternPuzzle(canvas, widgetId) {
      const state = this.puzzleStates[widgetId];
      if (state) {
        state.path = [];
        state.isDrawing = false;
        state.lastX = 0;
        state.lastY = 0;
        
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        this.initPatternPuzzle(canvas, widgetId);
      }
    },

    getPatternPuzzlePassedCount(widgetId) {
      const state = this.puzzleStates[widgetId];
      return state ? state.path.length : 0;
    }
  };

  // Assign to global namespace
  window.KeyLineCAPTCHA = KeyLineCAPTCHA;

  // Auto initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => KeyLineCAPTCHA.init());
  } else {
    KeyLineCAPTCHA.init();
  }
})();
