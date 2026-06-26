// ============================================================
// GLOBAL LOADING SCREEN + IFRAME REDIRECT
// If accessed directly (not inside shell.html iframe), redirect
// to shell.html so audio and effects persist across navigation.
// ============================================================
(function () {
  var currentPage = location.pathname.split('/').pop() || 'index.html';
  var isInIframe = window.self !== window.top;
  var isShell = currentPage === 'shell.html';
  var isPopup = currentPage === 'popup-nhac.html';

  // If page is opened directly (not in iframe), redirect to shell
  if (!isInIframe && !isShell && !isPopup) {
    var fullPath = currentPage + location.search + location.hash;
    location.replace('shell.html?page=' + encodeURIComponent(fullPath));
    // Hide page immediately to prevent flash
    document.documentElement.style.display = 'none';
    return;
  }

  // --- Check if this is index.html AND first visit this session ---
  var isIndexPage = (currentPage === 'index.html' || currentPage === '');
  var alreadyShownIntro = sessionStorage.getItem('sh5_intro_done');
  var showPremiumLoading = isIndexPage && !alreadyShownIntro;

  // --- For non-index pages OR already shown intro: simple spinner only ---
  if (!showPremiumLoading) {
    var simpleStyle = document.createElement('style');
    simpleStyle.innerHTML = '\
      #global-loader {\
        position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;\
        background: #0a0a0c; z-index: 99999; display: flex; flex-direction: column;\
        align-items: center; justify-content: center; color: white;\
        font-family: "Oswald", sans-serif; transition: opacity 0.5s ease, visibility 0.5s ease;\
      }\
      #global-loader.hidden { opacity: 0; pointer-events: none; visibility: hidden; }\
      .loader-spinner {\
        width: 60px; height: 60px; border: 5px solid rgba(255,255,255,0.1);\
        border-top-color: #fff; border-radius: 50%; animation: spin 1s ease-in-out infinite;\
        margin-bottom: 25px;\
      }\
      @keyframes spin { 100% { transform: rotate(360deg); } }\
      .loader-text { font-size: 24px; letter-spacing: 3px; animation: pulse 1.5s infinite; text-transform: uppercase; }\
      @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }\
    ';
    document.head.appendChild(simpleStyle);

    var simpleLoader = document.createElement('div');
    simpleLoader.id = 'global-loader';
    simpleLoader.innerHTML = '\
      <div class="loader-spinner"></div>\
      <div class="loader-text">Đang tải...</div>\
    ';
    document.documentElement.appendChild(simpleLoader);

    window.addEventListener('DOMContentLoaded', function () {
      if (document.body) document.body.appendChild(simpleLoader);
    });

    window.addEventListener('load', function () {
      setTimeout(function () {
        simpleLoader.classList.add('hidden');
        setTimeout(function () {
          if (simpleLoader.parentNode) simpleLoader.remove();
        }, 500);
      }, 500);
    });

    // --- GLOBAL CLOCK (injected into bottom-bar) ---
    window.addEventListener('DOMContentLoaded', function () {
      var bottomBar = document.querySelector('.bottom-bar');
      if (bottomBar) {
        var clockContainer = document.createElement('div');
        clockContainer.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:"Oswald",sans-serif;pointer-events:none;';
        var timeEl = document.createElement('div');
        timeEl.style.cssText = 'font-size:24px;font-weight:700;letter-spacing:1px;line-height:1;';
        var dateEl = document.createElement('div');
        dateEl.style.cssText = 'font-size:12px;color:rgba(255,255,255,0.6);font-family:"Cascadia Mono",monospace;margin-top:2px;';
        clockContainer.appendChild(timeEl);
        clockContainer.appendChild(dateEl);
        bottomBar.appendChild(clockContainer);
        function updateClock() {
          var now = new Date();
          timeEl.textContent = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0') + ':' + String(now.getSeconds()).padStart(2,'0');
          dateEl.textContent = String(now.getDate()).padStart(2,'0') + '/' + String(now.getMonth()+1).padStart(2,'0') + '/' + now.getFullYear();
        }
        updateClock();
        setInterval(updateClock, 1000);
      }
    });

    return; // Stop here for non-index pages
  }

  // --- PREMIUM LOADING SCREEN (index.html only) ---
  var style = document.createElement('style');
  style.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@200..700&display=swap');

    #sh5-loading-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #050505;
      display: flex;
      justify-content: center;
      align-items: center;
      overflow: hidden;
      transition: opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1), visibility 0.8s;
    }

    #sh5-loading-overlay.hidden {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }

    /* Particle Canvas */
    #sh5-particle-canvas {
      position: absolute;
      inset: 0;
      z-index: 1;
    }

    /* Center Content */
    .sh5-center {
      position: relative;
      z-index: 5;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 18px;
      transform: scale(0.88);
      animation: sh5IntroZoom 5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    @keyframes sh5IntroZoom {
      0% { transform: scale(0.85); }
      100% { transform: scale(1); }
    }

    /* 3D Hat Container */
    .sh5-hat-stage {
      perspective: 900px;
      perspective-origin: center center;
      width: 420px;
      height: 420px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 30px;
      margin-bottom: -15px;
    }

    .sh5-hat-3d {
      width: 380px;
      height: 380px;
      position: relative;
      transform-style: preserve-3d;
      animation: sh5HatFloat 4s ease-in-out infinite;
    }

    .sh5-hat-3d img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 50%;
      filter:
        drop-shadow(0 0 8px rgba(255,255,255,0.08))
        drop-shadow(0 0 25px rgba(180,180,220,0.08));
      transition: filter 1s ease;
    }

    .sh5-hat-3d.active img {
      filter:
        drop-shadow(0 0 20px rgba(255,255,255,0.7))
        drop-shadow(0 0 50px rgba(200,200,255,0.5))
        drop-shadow(0 0 100px rgba(180,180,255,0.35));
    }



    /* Reflection under hat */
    .sh5-hat-reflection {
      width: 220px;
      height: 30px;
      background: radial-gradient(ellipse, rgba(255,255,255,0.08) 0%, transparent 70%);
      border-radius: 50%;
      margin-top: -10px;
      opacity: 0;
      transition: opacity 1s ease;
      filter: blur(4px);
    }

    .sh5-hat-reflection.active {
      opacity: 1;
    }

    @keyframes sh5HatFloat {
      0%, 100% {
        transform: rotateY(0deg) rotateX(3deg) translateY(0px);
      }
      25% {
        transform: rotateY(8deg) rotateX(-2deg) translateY(-8px);
      }
      50% {
        transform: rotateY(0deg) rotateX(-3deg) translateY(-4px);
      }
      75% {
        transform: rotateY(-8deg) rotateX(2deg) translateY(-8px);
      }
    }

    /* Title */
    .sh5-title {
      font-family: 'Oswald', sans-serif;
      font-size: 52px;
      font-weight: 700;
      letter-spacing: 10px;
      color: #1a1a1a;
      text-transform: uppercase;
      text-align: center;
      transition: color 0.8s ease, text-shadow 0.8s ease;
      line-height: 1;
      user-select: none;
    }

    .sh5-title.active {
      color: #fff;
      text-shadow:
        0 0 12px rgba(255,255,255,0.8),
        0 0 35px rgba(255,255,255,0.5),
        0 0 70px rgba(200,200,255,0.4);
    }

    /* Subtitle */
    .sh5-subtitle {
      font-family: 'Oswald', sans-serif;
      font-size: 20px;
      font-weight: 300;
      letter-spacing: 22px;
      color: #2a2a2a;
      text-transform: uppercase;
      text-align: center;
      transition: color 0.8s ease, text-shadow 0.8s ease;
      margin-left: 22px; /* compensate for letter-spacing on last char */
      user-select: none;
    }

    .sh5-subtitle.active {
      color: rgba(255,255,255,0.85);
      text-shadow:
        0 0 8px rgba(255,255,255,0.5),
        0 0 25px rgba(255,255,255,0.3),
        0 0 50px rgba(200,200,255,0.25);
    }

    /* Progress Bar */
    .sh5-progress-wrap {
      width: 280px;
      height: 2px;
      background: rgba(255,255,255,0.06);
      border-radius: 999px;
      overflow: hidden;
      margin-top: 16px;
    }

    .sh5-progress-bar {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #333, #fff, #333);
      background-size: 200% 100%;
      border-radius: 999px;
      animation: sh5Shine 1.2s linear infinite;
      transition: width 0.05s linear;
    }

    @keyframes sh5Shine {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }

    /* Percentage */
    .sh5-progress-pct {
      font-family: 'Oswald', sans-serif;
      font-size: 13px;
      font-weight: 400;
      letter-spacing: 4px;
      color: rgba(255,255,255,0.15);
      margin-top: 6px;
      transition: color 0.5s ease;
      user-select: none;
    }

    .sh5-progress-pct.active {
      color: rgba(255,255,255,0.5);
    }

    /* Sweep Light */
    .sh5-sweep {
      position: absolute;
      top: -50%;
      left: -40%;
      width: 22%;
      height: 200%;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent);
      filter: blur(15px);
      transform: skewX(-25deg);
      z-index: 20;
      pointer-events: none;
      opacity: 0;
    }

    .sh5-sweep.run {
      animation: sh5SweepMove 2s ease forwards;
    }

    @keyframes sh5SweepMove {
      0% { left: -40%; opacity: 0; }
      10% { opacity: 1; }
      100% { left: 140%; opacity: 0; }
    }

    /* Lens Flare */
    .sh5-flare {
      position: absolute;
      top: 50%;
      left: -200px;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255,255,255,0.9), rgba(220,220,255,0.3), transparent);
      filter: blur(8px);
      z-index: 25;
      opacity: 0;
      pointer-events: none;
    }

    .sh5-flare.run {
      animation: sh5FlareMove 2s ease forwards;
    }

    @keyframes sh5FlareMove {
      0% { left: -200px; opacity: 0; }
      15% { opacity: 0.8; }
      100% { left: 120%; opacity: 0; }
    }

    /* Flash */
    .sh5-flash {
      position: absolute;
      inset: 0;
      background: white;
      opacity: 0;
      pointer-events: none;
      z-index: 50;
    }

    .sh5-flash.run {
      animation: sh5Flash 0.5s ease;
    }

    @keyframes sh5Flash {
      0% { opacity: 0; }
      40% { opacity: 0.85; }
      100% { opacity: 0; }
    }

    /* Responsive */
    @media (max-width: 600px) {
      .sh5-hat-stage {
        width: 280px;
        height: 280px;
        margin-top: 20px;
        margin-bottom: -5px;
      }
      .sh5-hat-3d {
        width: 250px;
        height: 250px;
      }
      .sh5-title {
        font-size: 34px;
        letter-spacing: 6px;
      }
      .sh5-subtitle {
        font-size: 14px;
        letter-spacing: 14px;
        margin-left: 14px;
      }
      .sh5-progress-wrap {
        width: 200px;
      }
    }
  `;
  document.head.appendChild(style);

  // Build loader HTML
  var loader = document.createElement('div');
  loader.id = 'sh5-loading-overlay';
  loader.innerHTML = `
    <canvas id="sh5-particle-canvas"></canvas>
    <div class="sh5-sweep" id="sh5-sweep"></div>
    <div class="sh5-flare" id="sh5-flare"></div>
    <div class="sh5-flash" id="sh5-flash"></div>
    <div class="sh5-center">
      <div class="sh5-hat-stage">
        <div class="sh5-hat-3d" id="sh5-hat">
          <img src="sh5load.png" alt="Silver Hat 5" draggable="false">
        </div>
      </div>
      <div class="sh5-hat-reflection" id="sh5-reflection"></div>
      <div class="sh5-title" id="sh5-title">SILVER HAT 5</div>
      <div class="sh5-subtitle" id="sh5-sub">SH5 COMMUNITY</div>
      <div class="sh5-progress-wrap">
        <div class="sh5-progress-bar" id="sh5-bar"></div>
      </div>
      <div class="sh5-progress-pct" id="sh5-pct">0%</div>
    </div>
  `;
  document.documentElement.appendChild(loader);

  // Move to body once DOM is ready
  window.addEventListener('DOMContentLoaded', function () {
    if (document.body) document.body.appendChild(loader);
    initLoadingScreen();
  });

  function initLoadingScreen() {
    // --- Particles ---
    var canvas = document.getElementById('sh5-particle-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    var particles = [];
    for (var i = 0; i < 100; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.8 + 0.2,
        v: Math.random() * 0.35 + 0.08,
        o: Math.random() * 0.4 + 0.1
      });
    }

    var animating = true;
    function animateParticles() {
      if (!animating) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(function (p) {
        p.y -= p.v;
        if (p.y < -5) {
          p.y = canvas.height + 5;
          p.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + p.o + ')';
        ctx.fill();
      });
      requestAnimationFrame(animateParticles);
    }
    animateParticles();

    // --- Progress ---
    var bar = document.getElementById('sh5-bar');
    var pct = document.getElementById('sh5-pct');
    var progress = 0;

    var timer = setInterval(function () {
      progress += 1;
      if (bar) bar.style.width = progress + '%';
      if (pct) pct.textContent = progress + '%';

      // At 50% — trigger sweep, flare, and activate visuals
      if (progress === 50) {
        var sweep = document.getElementById('sh5-sweep');
        var flare = document.getElementById('sh5-flare');
        if (sweep) sweep.classList.add('run');
        if (flare) flare.classList.add('run');

        setTimeout(function () {
          var hat = document.getElementById('sh5-hat');
          if (hat) hat.classList.add('active');
          var ref = document.getElementById('sh5-reflection');
          if (ref) ref.classList.add('active');
        }, 200);

        setTimeout(function () {
          var title = document.getElementById('sh5-title');
          if (title) title.classList.add('active');
          var pctEl = document.getElementById('sh5-pct');
          if (pctEl) pctEl.classList.add('active');
        }, 400);

        setTimeout(function () {
          var sub = document.getElementById('sh5-sub');
          if (sub) sub.classList.add('active');
        }, 600);
      }

      // At 100% — flash and fade out
      if (progress >= 100) {
        clearInterval(timer);
        sessionStorage.setItem('sh5_intro_done', 'true');

        var flash = document.getElementById('sh5-flash');
        if (flash) flash.classList.add('run');

        setTimeout(function () {
          var overlay = document.getElementById('sh5-loading-overlay');
          if (overlay) overlay.classList.add('hidden');

          setTimeout(function () {
            animating = false;
            if (overlay && overlay.parentNode) overlay.remove();
          }, 800);
        }, 500);
      }
    }, 40);
  }

  // Fallback: if page loads very fast, make sure loading finishes
  window.addEventListener('load', function () {
    // If progress isn't done yet, speed it up
    setTimeout(function () {
      var overlay = document.getElementById('sh5-loading-overlay');
      if (overlay && !overlay.classList.contains('hidden')) {
        // Force completion after extra wait
        setTimeout(function () {
          if (overlay && !overlay.classList.contains('hidden')) {
            sessionStorage.setItem('sh5_intro_done', 'true');
            overlay.classList.add('hidden');
            setTimeout(function () {
              if (overlay && overlay.parentNode) overlay.remove();
            }, 800);
          }
        }, 2000);
      }
    }, 5000);
  });

  // --- GLOBAL CLOCK (injected into bottom-bar) ---
  window.addEventListener('DOMContentLoaded', function () {
    const bottomBar = document.querySelector('.bottom-bar');
    if (bottomBar) {
      const clockContainer = document.createElement('div');
      clockContainer.style.position = 'absolute';
      clockContainer.style.left = '50%';
      clockContainer.style.transform = 'translateX(-50%)';
      clockContainer.style.display = 'flex';
      clockContainer.style.flexDirection = 'column';
      clockContainer.style.alignItems = 'center';
      clockContainer.style.justifyContent = 'center';
      clockContainer.style.color = '#fff';
      clockContainer.style.fontFamily = '"Oswald", sans-serif';
      clockContainer.style.pointerEvents = 'none';

      const timeEl = document.createElement('div');
      timeEl.style.fontSize = '24px';
      timeEl.style.fontWeight = '700';
      timeEl.style.letterSpacing = '1px';
      timeEl.style.lineHeight = '1';

      const dateEl = document.createElement('div');
      dateEl.style.fontSize = '12px';
      dateEl.style.color = 'rgba(255,255,255,0.6)';
      dateEl.style.fontFamily = '"Cascadia Mono", monospace';
      dateEl.style.marginTop = '2px';

      clockContainer.appendChild(timeEl);
      clockContainer.appendChild(dateEl);
      bottomBar.appendChild(clockContainer);

      function updateClock() {
        const now = new Date();
        const hrs = String(now.getHours()).padStart(2, '0');
        const mins = String(now.getMinutes()).padStart(2, '0');
        const secs = String(now.getSeconds()).padStart(2, '0');
        timeEl.textContent = `${hrs}:${mins}:${secs}`;

        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        dateEl.textContent = `${day}/${month}/${year}`;
      }

      updateClock();
      setInterval(updateClock, 1000);
    }
  });

})();
