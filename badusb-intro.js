/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v4.0 — Kinowe Intro w 5 Ujęciach (Cinematic)
   Plik: badusb-intro.js (Etap 1/9 v4.0 — Letterbox 2.35:1, 5 oddzielnych ujęć:
   01 Makro USB-C, 02 LCD CRT + Laser Scan + Telemetria, 03 Terminal CLI +
   Widmo FFT 48-band, 04 Holograficzny Blueprint v4.0, 05 Finał BRAAAM z falą
   uderzeniową i rozsuwanym letterboxem; pełna synchronizacja z badusb-audio.js)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBIntro (metoda .replay())
   ========================================================================== */
(function () {
  'use strict';

  const STYLE_ID = 'bu-intro-styles';
  const OVERLAY_ID = 'buIntroOverlay';
  const MIN_DURATION_MS = 10200;
  const MAX_DURATION_MS = 13800;

  let activeCleanup = null;

  function A() {
    return window.BadUSBAudio || null;
  }

  // =========================================================================
  // 1. TELEMETRIA URZĄDZENIA I NARZĘDZIA POMOCNICZE (100% LOKALNIE)
  // =========================================================================
  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function detectGpuName() {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return 'Canvas 2D';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      let raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      raw = String(raw || 'WebGL GPU')
        .replace(/^ANGLE\s*\(([^,]+,\s*)?/i, '')
        .replace(/\s*\(0x[0-9a-f]+\).*$/i, '')
        .replace(/Direct3D11.*$/i, '')
        .replace(/vs_\d+_\d+.*$/i, '')
        .replace(/\)+$/g, '')
        .trim();
      return raw.length > 26 ? raw.slice(0, 25) + '…' : (raw || 'WebGL GPU');
    } catch (_e) {
      return 'Canvas 2D';
    }
  }

  function collectDeviceTelemetry() {
    const ua = navigator.userAgent || '';
    const uad = navigator.userAgentData || null;

    let os = 'Nieznany OS';
    const plat = (uad && uad.platform) ? String(uad.platform) : (navigator.platform || '');
    if (/android/i.test(ua)) os = 'Android';
    else if (/iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(plat) && navigator.maxTouchPoints > 1)) os = 'iOS / iPadOS';
    else if (/Win/i.test(plat) || /Windows/i.test(ua)) os = 'Windows';
    else if (/Mac/i.test(plat) || /Macintosh/i.test(ua)) os = 'macOS';
    else if (/CrOS/i.test(ua)) os = 'ChromeOS';
    else if (/Linux/i.test(plat) || /Linux/i.test(ua)) os = 'Linux';

    let browser = 'Przeglądarka';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
    else if (navigator.brave && typeof navigator.brave.isBrave === 'function') browser = 'Brave';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Chrome\//i.test(ua) || /CriOS/i.test(ua)) browser = 'Chrome';
    else if (/Safari/i.test(ua)) browser = 'Safari';

    const scrW = (window.screen && window.screen.width) || window.innerWidth || 0;
    const scrH = (window.screen && window.screen.height) || window.innerHeight || 0;
    const vpW = window.innerWidth || scrW;
    const dpr = Number((window.devicePixelRatio || 1).toFixed(2));
    const colorDepth = (window.screen && window.screen.colorDepth) ? `${window.screen.colorDepth}-bit` : '24-bit';

    const cores = Number(navigator.hardwareConcurrency) || 0;
    const ramGb = Number(navigator.deviceMemory) || 0;

    const isCoarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const isMobile = isCoarse || vpW <= 900 || /Android|iPhone|iPad|Mobile/i.test(ua);
    const formFactor = isMobile ? 'MOBILE / DOTYK' : 'DESKTOP / HID';

    const serialOk = Boolean(window.isSecureContext && 'serial' in navigator && navigator.serial);
    const lang = (navigator.language || 'pl-PL').toUpperCase();
    let tz = 'LOCAL';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'LOCAL'; } catch (_e) {}

    const online = navigator.onLine !== false;
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    const netType = conn && conn.effectiveType ? String(conn.effectiveType).toUpperCase() : (online ? 'ONLINE' : 'OFFLINE');
    const gpu = detectGpuName();

    return {
      os,
      browser,
      screenRes: `${scrW}x${scrH}`,
      dpr,
      colorDepth,
      coresLabel: cores ? `${cores} thr` : 'N/D',
      ramLabel: ramGb ? `${ramGb} GB` : 'N/D',
      gpu,
      batteryLabel: 'AC / N/D',
      formFactor,
      isMobile,
      serialOk,
      serialLabel: serialOk ? 'READY' : 'BRAK',
      lang,
      tz,
      netType
    };
  }

  function hashChunkHex(seed, str) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h;
  }

  function scrambleReveal(el, finalText, durationMs = 760) {
    if (!el) return;
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*_';
    const start = performance.now();

    function step(now) {
      const p = Math.min(1, (now - start) / durationMs);
      const locked = Math.floor(p * finalText.length);
      let out = '';
      for (let i = 0; i < finalText.length; i++) {
        const ch = finalText[i];
        if (ch === ' ' || ch === '/' || ch === '.' || i < locked) out += ch;
        else out += chars[Math.floor(Math.random() * chars.length)];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = finalText;
    }

    requestAnimationFrame(step);
  }

  // =========================================================================
  // 2. STYLE CSS KINOWEGO INTRO v4.0 (WSTRZYKIWANE NATYCHMIAST — ZERO FOUC)
  // =========================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      html.bu-intro-lock,
      html.bu-intro-lock body {
        overflow: hidden !important;
      }

      /* Kaskadowe wejście właściwego interfejsu po rozsunięciu pasów letterbox */
      html.bu-intro-reveal .bu-hud {
        animation: bi4HudIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      html.bu-intro-reveal .bu-theme-banner {
        animation: bi4BlockIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.05s both;
      }
      html.bu-intro-reveal .bu-workspace > .bu-col:nth-child(1) {
        animation: bi4BlockIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.10s both;
      }
      html.bu-intro-reveal .bu-workspace > .bu-col:nth-child(2) {
        animation: bi4BlockIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.18s both;
      }
      html.bu-intro-reveal .bu-workspace > .bu-col:nth-child(3) {
        animation: bi4BlockIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.26s both;
      }

      @keyframes bi4HudIn {
        from { opacity: 0; transform: translateY(-14px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @keyframes bi4BlockIn {
        from { opacity: 0; transform: translateY(16px) scale(0.985); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }

      /* Główna kurtyna kinowa */
      .bi4-overlay {
        position: fixed;
        inset: 0;
        z-index: 99990;
        background: #030407;
        color: #f3f4f6;
        font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        overflow: hidden;
        user-select: none;
        opacity: 1;
        transition: opacity 0.58s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi4-overlay.is-leaving {
        opacity: 0;
        pointer-events: none;
      }

      /* Tła techniczne */
      .bi4-bg-canvas {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 0;
        pointer-events: none;
        opacity: 0.48;
      }

      .bi4-vignette {
        position: fixed;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background:
          radial-gradient(ellipse 65% 58% at 50% 50%, rgba(255, 130, 0, 0.08), transparent 65%),
          radial-gradient(ellipse 90% 85% at 50% 50%, transparent 45%, rgba(0, 0, 0, 0.88) 100%);
      }

      .bi4-grid-bg {
        position: fixed;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(255, 130, 0, 0.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 130, 0, 0.04) 1px, transparent 1px);
        background-size: 42px 42px;
        mask-image: radial-gradient(ellipse 80% 75% at 50% 50%, #000 30%, transparent 100%);
        animation: bi4GridDrift 16s linear infinite;
      }

      @keyframes bi4GridDrift {
        from { background-position: 0 0; }
        to   { background-position: 42px 42px; }
      }

      .bi4-scanlines {
        position: fixed;
        inset: 0;
        z-index: 2;
        pointer-events: none;
        background: repeating-linear-gradient(
          to bottom,
          rgba(255, 255, 255, 0.016) 0px,
          rgba(255, 255, 255, 0.016) 1px,
          transparent 1px,
          transparent 4px
        );
      }

      /* Błysk cięcia / CRT / BRAAAM */
      .bi4-flash {
        position: fixed;
        inset: 0;
        z-index: 8;
        pointer-events: none;
        opacity: 0;
        background: radial-gradient(circle at 50% 50%, rgba(255, 180, 82, 0.62), rgba(255, 130, 0, 0.22) 45%, transparent 78%);
        transition: opacity 0.28s ease;
      }
      .bi4-flash.is-on {
        opacity: 1;
        transition: opacity 0.04s ease;
      }
      .bi4-flash.is-cut {
        background: rgba(255, 255, 255, 0.1);
        opacity: 1;
        transition: opacity 0.05s ease;
      }

      /* --- PASY KINOWE LETTERBOX (2.35:1) --- */
      .bi4-bar {
        position: relative;
        z-index: 10;
        width: 100%;
        background: #020305;
        flex-shrink: 0;
        transition: transform 0.62s cubic-bezier(0.65, 0, 0.35, 1);
      }

      .bi4-bar-top {
        height: 58px;
        border-bottom: 1px solid rgba(255, 130, 0, 0.22);
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 24px;
        gap: 12px;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.7rem;
      }

      .bi4-bar-bottom {
        height: 58px;
        border-top: 1px solid rgba(255, 130, 0, 0.22);
        display: flex;
        flex-direction: column;
        justify-content: center;
        padding: 0 24px;
        gap: 6px;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.7rem;
      }

      .bi4-overlay.is-parting .bi4-bar-top {
        transform: translateY(-100%);
      }
      .bi4-overlay.is-parting .bi4-bar-bottom {
        transform: translateY(100%);
      }

      .bi4-hud-left,
      .bi4-hud-right {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .bi4-rec-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ff8200;
        box-shadow: 0 0 12px #ff8200;
        animation: bi4BlinkDot 1s ease-in-out infinite;
        flex-shrink: 0;
      }

      @keyframes bi4BlinkDot {
        0%, 100% { opacity: 1; }
        50%      { opacity: 0.28; }
      }

      .bi4-scene-badge {
        padding: 3px 8px;
        border-radius: 4px;
        border: 1px solid rgba(255, 130, 0, 0.48);
        background: rgba(255, 130, 0, 0.14);
        color: #ffb057;
        font-weight: 700;
        letter-spacing: 0.1em;
        white-space: nowrap;
      }

      .bi4-scene-name {
        color: #94a3b8;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .bi4-pill {
        padding: 3px 8px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(16, 20, 30, 0.9);
        color: #7dd3fc;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      .bi4-pill-fps {
        color: #86efac;
        border-color: rgba(34, 197, 94, 0.25);
      }

      .bi4-ctrl-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 10px;
        border-radius: 5px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(14, 17, 24, 0.92);
        color: #cbd5e1;
        font-family: inherit;
        font-size: 0.7rem;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.16s ease;
      }

      .bi4-ctrl-btn svg {
        width: 14px;
        height: 14px;
        stroke: currentColor;
        stroke-width: 2;
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      .bi4-ctrl-btn:hover {
        border-color: #ff8200;
        color: #ffffff;
        background: rgba(255, 130, 0, 0.18);
      }

      .bi4-ctrl-btn.is-audio-on {
        border-color: rgba(34, 197, 94, 0.45);
        color: #bbf7d0;
        background: rgba(34, 197, 94, 0.12);
      }

      .bi4-ctrl-btn.is-audio-prompt {
        border-color: #ff8200;
        color: #fff3e0;
        background: rgba(255, 130, 0, 0.22);
        box-shadow: 0 0 16px rgba(255, 130, 0, 0.45);
      }

      .bi4-ctrl-btn kbd {
        padding: 1px 4px;
        border-radius: 3px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        color: #94a3b8;
        font-size: 0.62rem;
      }

      .bi4-prog-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        color: #94a3b8;
      }

      .bi4-prog-row span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .bi4-prog-row strong {
        color: #ff9a2e;
        font-variant-numeric: tabular-nums;
      }

      .bi4-prog-track {
        height: 4px;
        width: 100%;
        background: rgba(255, 255, 255, 0.08);
        overflow: hidden;
        position: relative;
      }

      .bi4-prog-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #ff8200 0%, #ffbe5c 62%, #22c55e 100%);
        box-shadow: 0 0 12px rgba(255, 130, 0, 0.7);
      }

      /* --- SCENA CENTRALNA (KADR KINOWY Z 5 WARSTWAMI UJĘĆ) --- */
      .bi4-viewport {
        position: relative;
        z-index: 4;
        flex: 1;
        width: 100%;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .bi4-scene {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 20px 28px;
        opacity: 0;
        visibility: hidden;
        transform: scale(1.045);
        filter: blur(6px);
        transition:
          opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1),
          transform 0.65s cubic-bezier(0.22, 1, 0.36, 1),
          filter 0.42s ease,
          visibility 0.42s ease;
      }

      .bi4-scene.is-active {
        opacity: 1;
        visibility: visible;
        transform: scale(1);
        filter: blur(0);
      }

      .bi4-scene.is-exit {
        opacity: 0;
        visibility: hidden;
        transform: scale(0.95);
        filter: blur(5px);
      }

      /* Narożniki kadrujące (Tactical Viewfinder Brackets) */
      .bi4-viewfinder {
        position: absolute;
        inset: 18px 26px;
        pointer-events: none;
        z-index: 3;
      }
      .bi4-vf-corner {
        position: absolute;
        width: 22px;
        height: 22px;
        border-color: rgba(255, 130, 0, 0.42);
        border-style: solid;
        border-width: 0;
      }
      .bi4-vf-tl { top: 0; left: 0; border-top-width: 2px; border-left-width: 2px; }
      .bi4-vf-tr { top: 0; right: 0; border-top-width: 2px; border-right-width: 2px; }
      .bi4-vf-bl { bottom: 0; left: 0; border-bottom-width: 2px; border-left-width: 2px; }
      .bi4-vf-br { bottom: 0; right: 0; border-bottom-width: 2px; border-right-width: 2px; }

      /* =============================================================
         UJĘCIE 1: MAKRO NA PORT USB-C FLIPPER ZERO
         ============================================================= */
      .bi4-s1-wrap {
        width: 100%;
        max-width: 820px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 18px;
      }

      .bi4-macro-stage {
        position: relative;
        width: 100%;
        max-width: 760px;
        aspect-ratio: 820 / 340;
        filter: drop-shadow(0 28px 54px rgba(0, 0, 0, 0.9));
      }

      .bi4-macro-svg {
        width: 100%;
        height: 100%;
        display: block;
      }

      .bi4-macro-cable {
        transform: translateX(-168px);
        transition: transform 0.72s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .bi4-s1-wrap.is-plugged .bi4-macro-cable {
        transform: translateX(0);
      }

      .bi4-macro-spark {
        opacity: 0;
        transform-origin: 288px 170px;
        transform: scale(0.3);
        transition: opacity 0.2s ease, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .bi4-s1-wrap.is-plugged .bi4-macro-spark {
        opacity: 1;
        transform: scale(1.15);
      }

      .bi4-macro-led-halo {
        opacity: 0;
        transition: opacity 0.45s ease 0.25s;
      }
      .bi4-s1-wrap.is-plugged .bi4-macro-led-halo {
        opacity: 1;
      }

      .bi4-macro-caption {
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.82rem;
        letter-spacing: 0.22em;
        text-transform: uppercase;
        color: #94a3b8;
        text-align: center;
      }
      .bi4-macro-caption strong {
        color: #ff9a2e;
      }

      /* =============================================================
         UJĘCIE 2: PEŁNY FLIPPER + ZAPŁON LCD + LASER SCAN + TELEMETRIA
         ============================================================= */
      .bi4-s2-wrap {
        width: 100%;
        max-width: 960px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 20px;
        perspective: 1200px;
      }

      .bi4-device-wrap {
        position: relative;
        width: 100%;
        max-width: 640px;
        aspect-ratio: 880 / 390;
        transform-style: preserve-3d;
        will-change: transform, filter;
        filter: drop-shadow(0 28px 54px rgba(0, 0, 0, 0.86))
                drop-shadow(0 0 42px rgba(255, 130, 0, 0.22));
      }

      .bi4-device-svg {
        width: 100%;
        height: 100%;
        display: block;
      }

      .bi4-lcd {
        position: absolute;
        left: 11.36%;
        top: 16.92%;
        width: 50.45%;
        height: 58.46%;
        border-radius: 5px;
        display: block;
        pointer-events: none;
      }

      .bi4-laser-sweep {
        position: absolute;
        top: 4%;
        bottom: 4%;
        left: -4%;
        width: 4px;
        border-radius: 4px;
        background: linear-gradient(180deg, transparent, #ff9a2e 20%, #ffffff 50%, #38bdf8 80%, transparent);
        box-shadow: 0 0 22px 5px rgba(255, 130, 0, 0.78), 0 0 36px rgba(56, 189, 248, 0.55);
        opacity: 0;
        pointer-events: none;
        z-index: 5;
      }
      .bi4-device-wrap.is-scanning .bi4-laser-sweep {
        animation: bi4LaserRun 1.45s cubic-bezier(0.4, 0, 0.2, 1) forwards;
      }

      @keyframes bi4LaserRun {
        0%   { left: 2%; opacity: 0; }
        12%  { opacity: 1; }
        88%  { opacity: 1; }
        100% { left: 97%; opacity: 0; }
      }

      .bi4-tel-ribbon {
        width: 100%;
        max-width: 920px;
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 8px;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
      }

      .bi4-tel-item {
        padding: 8px 10px;
        background: rgba(11, 14, 21, 0.9);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-top: 2px solid rgba(255, 130, 0, 0.45);
        display: flex;
        flex-direction: column;
        gap: 2px;
        opacity: 0;
        transform: translateY(10px);
        transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi4-tel-item.is-live {
        opacity: 1;
        transform: translateY(0);
      }

      .bi4-tel-item span {
        font-size: 0.57rem;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: #64748b;
      }

      .bi4-tel-item strong {
        font-size: 0.71rem;
        color: #e2e8f0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .bi4-tel-item strong.is-ok   { color: #4ade80; }
      .bi4-tel-item strong.is-warn { color: #fbbf24; }

      /* =============================================================
         UJĘCIE 3: PEŁNY TERMINAL CLI + ANALIZATOR WIDMA FFT 48-BAND
         ============================================================= */
      .bi4-s3-wrap {
        width: 100%;
        max-width: 980px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .bi4-term-box {
        background: rgba(8, 10, 15, 0.96);
        border: 1px solid rgba(255, 130, 0, 0.42);
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 180, 90, 0.16);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .bi4-term-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 16px;
        background: linear-gradient(90deg, rgba(255, 130, 0, 0.18), rgba(14, 18, 28, 0.96));
        border-bottom: 1px solid rgba(255, 130, 0, 0.3);
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.72rem;
      }

      .bi4-term-title {
        color: #ffbe78;
        font-weight: 700;
        letter-spacing: 0.08em;
      }

      .bi4-term-stats {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 0.68rem;
      }
      .bi4-crc { color: #a78bfa; font-variant-numeric: tabular-nums; }
      .bi4-tx  { color: #38bdf8; font-variant-numeric: tabular-nums; }

      .bi4-term-body {
        height: 220px;
        padding: 14px 18px;
        overflow: hidden;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.78rem;
        line-height: 1.62;
        display: flex;
        flex-direction: column;
        gap: 4px;
        background: #06080d;
      }

      .bi4-tline {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        animation: bi4LineIn 0.15s ease both;
      }
      @keyframes bi4LineIn {
        from { opacity: 0; transform: translateX(-8px); }
        to   { opacity: 1; transform: translateX(0); }
      }

      .bi4-ts    { color: #475569; margin-right: 9px; }
      .bi4-prmt  { color: #ff8200; font-weight: 700; margin-right: 7px; }
      .bi4-cmd   { color: #f8fafc; font-weight: 600; }
      .bi4-tag-b { color: #38bdf8; font-weight: 700; margin-right: 7px; }
      .bi4-tag-a { color: #c084fc; font-weight: 700; margin-right: 7px; }
      .bi4-ok    { color: #22c55e; font-weight: 700; }
      .bi4-dim   { color: #8b9ab2; }

      .bi4-cursor {
        display: inline-block;
        width: 8px;
        height: 14px;
        vertical-align: -2px;
        margin-left: 4px;
        background: #ff8200;
        animation: bi4BlinkDot 0.65s steps(2, start) infinite;
      }

      .bi4-fft-panel {
        background: rgba(8, 10, 15, 0.94);
        border: 1px solid rgba(56, 189, 248, 0.34);
        padding: 10px 14px 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .bi4-fft-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.67rem;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #7dd3fc;
      }

      .bi4-fft-canvas {
        width: 100%;
        height: 104px;
        display: block;
        background: #04060a;
      }

      /* =============================================================
         UJĘCIE 4: HOLOGRAFICZNY BLUEPRINT INTERFEJSU v4.0
         ============================================================= */
      .bi4-s4-wrap {
        width: 100%;
        max-width: 980px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .bi4-bp-title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.74rem;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }
      .bi4-bp-title-row span { color: #94a3b8; }
      .bi4-bp-title-row strong { color: #ff9a2e; }

      .bi4-bp-frame {
        border: 1px solid rgba(56, 189, 248, 0.38);
        background: rgba(6, 9, 15, 0.92);
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        box-shadow: 0 0 50px -18px rgba(56, 189, 248, 0.36);
      }

      .bi4-bp-hud {
        height: 28px;
        border: 1px dashed rgba(255, 255, 255, 0.16);
        background: rgba(255, 255, 255, 0.02);
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 12px;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.65rem;
        color: #64748b;
        opacity: 0.25;
        transition: all 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi4-bp-hud.is-built {
        opacity: 1;
        border-style: solid;
        border-color: rgba(255, 130, 0, 0.6);
        background: rgba(255, 130, 0, 0.12);
        color: #ffbe78;
      }

      .bi4-bp-grid {
        display: grid;
        grid-template-columns: 0.88fr 1.24fr 0.96fr;
        gap: 12px;
        min-height: 220px;
      }

      .bi4-bp-col {
        border: 1px dashed rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.018);
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        opacity: 0.18;
        transform: translateY(12px) scale(0.97);
        transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi4-bp-col.is-built {
        opacity: 1;
        transform: translateY(0) scale(1);
        border-style: solid;
      }

      .bi4-bp-col-1.is-built { border-color: rgba(255, 130, 0, 0.62); background: rgba(255, 130, 0, 0.08); }
      .bi4-bp-col-2.is-built { border-color: rgba(56, 189, 248, 0.62); background: rgba(56, 189, 248, 0.08); }
      .bi4-bp-col-3.is-built { border-color: rgba(34, 197, 94, 0.62); background: rgba(34, 197, 94, 0.08); }

      .bi4-bp-col-lbl {
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: #e2e8f0;
      }

      .bi4-bp-row {
        height: 16px;
        background: rgba(255, 255, 255, 0.07);
        border-left: 2px solid currentColor;
        transform: scaleX(0.15);
        transform-origin: left center;
        transition: transform 0.48s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi4-bp-col.is-built .bi4-bp-row {
        transform: scaleX(1);
      }

      .bi4-bp-col-1 .bi4-bp-row { color: #ff8200; background: rgba(255, 130, 0, 0.16); }
      .bi4-bp-col-2 .bi4-bp-row { color: #38bdf8; background: rgba(56, 189, 248, 0.16); }
      .bi4-bp-col-3 .bi4-bp-row { color: #22c55e; background: rgba(34, 197, 94, 0.16); }

      .bi4-bp-metrics {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.68rem;
        color: #94a3b8;
      }
      .bi4-bp-metrics strong { color: #4ade80; }

      /* =============================================================
         UJĘCIE 5: FINAŁOWY TYTUŁ + UDERZENIE BRAAAM + FALA UDERZENIOWA
         ============================================================= */
      .bi4-s5-wrap {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 14px;
        max-width: 960px;
      }

      .bi4-shockwave {
        position: absolute;
        width: 140px;
        height: 140px;
        border-radius: 50%;
        border: 3px solid rgba(255, 130, 0, 0.85);
        box-shadow: 0 0 40px rgba(255, 130, 0, 0.75), inset 0 0 30px rgba(56, 189, 248, 0.4);
        opacity: 0;
        pointer-events: none;
        transform: scale(0.4);
      }

      .bi4-s5-wrap.is-hit .bi4-shockwave {
        animation: bi4Shock 1.15s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }

      @keyframes bi4Shock {
        0%   { opacity: 0.95; transform: scale(0.35); border-width: 5px; }
        100% { opacity: 0;    transform: scale(6.8);  border-width: 1px; }
      }

      .bi4-final-kicker {
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.8rem;
        font-weight: 700;
        letter-spacing: 0.34em;
        text-transform: uppercase;
        color: #ff9a2e;
        opacity: 0;
        transform: translateY(-10px);
        transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .bi4-s5-wrap.is-hit .bi4-final-kicker {
        opacity: 1;
        transform: translateY(0);
      }

      .bi4-final-title {
        margin: 0;
        font-family: 'Space Grotesk', 'Inter', system-ui, sans-serif;
        font-size: clamp(1.9rem, 5.2vw, 4.1rem);
        font-weight: 700;
        letter-spacing: 0.1em;
        line-height: 1.06;
        text-transform: uppercase;
        background: linear-gradient(105deg, #ffffff 10%, #ffbe78 44%, #ff8200 58%, #ffffff 90%);
        background-size: 220% auto;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: bi4Sweep 2.6s linear infinite;
        opacity: 0;
        transform: scale(1.18);
        transition: opacity 0.25s ease, transform 0.55s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .bi4-s5-wrap.is-hit .bi4-final-title {
        opacity: 1;
        transform: scale(1);
      }

      @keyframes bi4Sweep {
        0%   { background-position: 0% center; }
        100% { background-position: 220% center; }
      }

      .bi4-final-sub {
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: clamp(0.72rem, 1.3vw, 0.92rem);
        letter-spacing: 0.18em;
        color: #cbd5e1;
        text-transform: uppercase;
        opacity: 0;
        transform: translateY(10px);
        transition: all 0.5s ease 0.12s;
      }
      .bi4-s5-wrap.is-hit .bi4-final-sub {
        opacity: 1;
        transform: translateY(0);
      }

      .bi4-final-ready {
        margin-top: 8px;
        padding: 5px 14px;
        border: 1px solid rgba(34, 197, 94, 0.55);
        background: rgba(34, 197, 94, 0.14);
        color: #86efac;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.2em;
        opacity: 0;
        transition: opacity 0.45s ease 0.24s;
      }
      .bi4-s5-wrap.is-hit .bi4-final-ready {
        opacity: 1;
      }

      /* Responsywność — tablety i telefony */
      @media (max-width: 900px) {
        .bi4-bar-top,
        .bi4-bar-bottom {
          height: 48px;
          padding: 0 12px;
        }
        .bi4-scene-name,
        .bi4-pill {
          display: none;
        }
        .bi4-viewfinder {
          inset: 10px 10px;
        }
        .bi4-scene {
          padding: 12px 14px;
        }
        .bi4-tel-ribbon {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px;
        }
        .bi4-term-body {
          height: 165px;
          font-size: 0.68rem;
          padding: 10px 12px;
        }
        .bi4-fft-canvas {
          height: 68px;
        }
        .bi4-bp-grid {
          grid-template-columns: 1fr;
          min-height: 0;
        }
        .bi4-bp-col {
          padding: 9px 10px;
          gap: 6px;
        }
        .bi4-bp-row {
          height: 10px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 3. WEKTOROWE SCENY SVG (UJĘCIE 1: MAKRO USB-C | UJĘCIE 2: PEŁNY FLIPPER)
  // =========================================================================
  function buildMacroUsbSvg() {
    return `
      <svg class="bi4-macro-svg" viewBox="0 0 820 340" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="bi4MacShell" x1="0" y1="20" x2="0" y2="320" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="16%" stop-color="#e8edf5"/>
            <stop offset="84%" stop-color="#cfd8e4"/>
            <stop offset="100%" stop-color="#aeb9c9"/>
          </linearGradient>
          <linearGradient id="bi4MacCable" x1="0" y1="130" x2="0" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#2a3140"/>
            <stop offset="50%" stop-color="#141821"/>
            <stop offset="100%" stop-color="#090b10"/>
          </linearGradient>
          <linearGradient id="bi4MacMetal" x1="0" y1="142" x2="0" y2="198" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#e2e8f0"/>
            <stop offset="45%" stop-color="#94a3b8"/>
            <stop offset="100%" stop-color="#475569"/>
          </linearGradient>
          <radialGradient id="bi4MacLed" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ff9a2e" stop-opacity="1"/>
            <stop offset="45%" stop-color="#ff8200" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#ff8200" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="bi4MacSpark" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
            <stop offset="40%" stop-color="#ff9a2e" stop-opacity="0.7"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <!-- Linie techniczne i miarka makro -->
        <g stroke="rgba(255,130,0,0.22)" stroke-width="1">
          <line x1="20" y1="170" x2="290" y2="170" stroke-dasharray="5 5"/>
          <line x1="295" y1="36" x2="295" y2="304" stroke-dasharray="3 6"/>
        </g>

        <!-- Wsuwany wtyk USB-C z kablem -->
        <g class="bi4-macro-cable">
          <rect x="-40" y="156" width="146" height="28" rx="6" fill="#0d1118" stroke="#334155" stroke-width="2"/>
          <line x1="-20" y1="170" x2="100" y2="170" stroke="#ff8200" stroke-width="3" stroke-dasharray="6 6" opacity="0.85"/>
          <rect x="98" y="132" width="132" height="76" rx="12" fill="url(#bi4MacCable)" stroke="#64748b" stroke-width="2.2"/>
          <rect x="118" y="146" width="12" height="48" rx="3" fill="#334155"/>
          <rect x="138" y="146" width="12" height="48" rx="3" fill="#334155"/>
          <rect x="158" y="146" width="12" height="48" rx="3" fill="#334155"/>
          <!-- Złącze USB-C -->
          <rect x="230" y="144" width="66" height="52" rx="8" fill="url(#bi4MacMetal)" stroke="#cbd5e1" stroke-width="1.8"/>
          <rect x="242" y="158" width="44" height="6" rx="2" fill="#f59e0b"/>
          <rect x="242" y="176" width="44" height="6" rx="2" fill="#38bdf8"/>
        </g>

        <!-- Zbliżenie lewej połowy obudowy Flipper Zero -->
        <g>
          <rect x="295" y="22" width="560" height="296" rx="48" fill="url(#bi4MacShell)" stroke="#ffffff" stroke-width="2.5"/>
          <rect x="306" y="33" width="538" height="274" rx="40" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="1.4"/>

          <!-- Gniazdo USB-C w obudowie -->
          <rect x="291" y="138" width="18" height="64" rx="5" fill="#0f172a" stroke="#475569" stroke-width="2"/>

          <!-- Okienko IR (ciemny rubin) -->
          <rect x="295" y="64" width="14" height="62" rx="5" fill="#4c0f15" stroke="#7f1d1d" stroke-width="1.2"/>
          <rect x="295" y="214" width="14" height="62" rx="5" fill="#4c0f15" stroke="#7f1d1d" stroke-width="1.2"/>

          <!-- Dioda LED statusu (makro) -->
          <circle cx="362" cy="86" r="42" fill="url(#bi4MacLed)" class="bi4-macro-led-halo"/>
          <circle cx="362" cy="86" r="14" fill="#1e293b" stroke="#94a3b8" stroke-width="2.4"/>
          <circle cx="362" cy="86" r="9" fill="#ff8200"/>
          <circle cx="358" cy="82" r="2.8" fill="#ffffff" opacity="0.85"/>

          <!-- Fragment czarnej ramki LCD -->
          <rect x="406" y="54" width="430" height="232" rx="22" fill="#12161f" stroke="#334155" stroke-width="2.4"/>
          <rect x="424" y="72" width="394" height="196" rx="10" fill="#0c0906" stroke="#1e293b" stroke-width="1.5"/>

          <!-- Napisy inżynieryjne na ciemnym ekranie przed zapłonem -->
          <text x="454" y="142" fill="#ff9a2e" font-family="'JetBrains Mono', monospace" font-size="16" font-weight="700" letter-spacing="2">USB-C HID // 5V VBUS</text>
          <text x="454" y="176" fill="#64748b" font-family="'JetBrains Mono', monospace" font-size="14">VID:0x0483 · PID:0x5740 · CDC_ACM</text>
          <text x="454" y="210" fill="#38bdf8" font-family="'JetBrains Mono', monospace" font-size="14">MECEPY STUDIO v4.0 — COLD BOOT</text>
        </g>

        <!-- Impuls styku po wpięciu wtyku -->
        <circle cx="295" cy="170" r="54" fill="url(#bi4MacSpark)" class="bi4-macro-spark"/>
      </svg>
    `;
  }

  function buildFullFlipperSvg() {
    return `
      <svg class="bi4-device-svg" viewBox="0 0 880 390" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="bi4ShellGrad" x1="0" y1="0" x2="0" y2="390" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="14%" stop-color="#eef2f7"/>
            <stop offset="86%" stop-color="#dce3ed"/>
            <stop offset="100%" stop-color="#bfc9d6"/>
          </linearGradient>
          <linearGradient id="bi4RimGrad" x1="0" y1="24" x2="880" y2="366" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
            <stop offset="50%" stop-color="#cbd5e1" stop-opacity="0.5"/>
            <stop offset="100%" stop-color="#64748b" stop-opacity="0.85"/>
          </linearGradient>
          <linearGradient id="bi4BezelGrad" x1="88" y1="42" x2="548" y2="314" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#1e2430"/>
            <stop offset="50%" stop-color="#12161f"/>
            <stop offset="100%" stop-color="#0b0e14"/>
          </linearGradient>
          <radialGradient id="bi4DpadWell" cx="50%" cy="46%" r="55%">
            <stop offset="0%" stop-color="#cfd6e0"/>
            <stop offset="72%" stop-color="#dfe5ee"/>
            <stop offset="100%" stop-color="#b8c2d0"/>
          </radialGradient>
          <linearGradient id="bi4BtnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#d8e0ea"/>
          </linearGradient>
          <linearGradient id="bi4OrangeRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffa940"/>
            <stop offset="55%" stop-color="#ff8200"/>
            <stop offset="100%" stop-color="#d46200"/>
          </linearGradient>
          <linearGradient id="bi4IrGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#2a0a0d"/>
            <stop offset="55%" stop-color="#5a1218"/>
            <stop offset="100%" stop-color="#1c0507"/>
          </linearGradient>
          <linearGradient id="bi4GoldPin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fde68a"/>
            <stop offset="50%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#92400e"/>
          </linearGradient>
          <radialGradient id="bi4LedHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ff8200" stop-opacity="0.95"/>
            <stop offset="45%" stop-color="#ff8200" stop-opacity="0.4"/>
            <stop offset="100%" stop-color="#ff8200" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <g opacity="0.92">
          <rect x="136" y="12" width="380" height="16" rx="4" fill="#181c24" stroke="#334155" stroke-width="1.4"/>
          <g fill="url(#bi4GoldPin)">
            <rect x="150" y="16" width="12" height="7" rx="1.5"/>
            <rect x="171" y="16" width="12" height="7" rx="1.5"/>
            <rect x="192" y="16" width="12" height="7" rx="1.5"/>
            <rect x="213" y="16" width="12" height="7" rx="1.5"/>
            <rect x="234" y="16" width="12" height="7" rx="1.5"/>
            <rect x="255" y="16" width="12" height="7" rx="1.5"/>
            <rect x="276" y="16" width="12" height="7" rx="1.5"/>
            <rect x="297" y="16" width="12" height="7" rx="1.5"/>
            <rect x="318" y="16" width="12" height="7" rx="1.5"/>
            <rect x="339" y="16" width="12" height="7" rx="1.5"/>
            <rect x="360" y="16" width="12" height="7" rx="1.5"/>
            <rect x="381" y="16" width="12" height="7" rx="1.5"/>
            <rect x="402" y="16" width="12" height="7" rx="1.5"/>
            <rect x="423" y="16" width="12" height="7" rx="1.5"/>
            <rect x="444" y="16" width="12" height="7" rx="1.5"/>
            <rect x="465" y="16" width="12" height="7" rx="1.5"/>
            <rect x="486" y="16" width="12" height="7" rx="1.5"/>
          </g>
        </g>

        <g>
          <rect x="2" y="164" width="26" height="62" rx="6" fill="#1e2430" stroke="#64748b" stroke-width="1.8"/>
          <rect x="8" y="177" width="14" height="36" rx="2" fill="#334155"/>
          <line x1="2" y1="195" x2="26" y2="195" stroke="#ff8200" stroke-width="2.4" stroke-dasharray="3 3"/>
        </g>

        <rect x="26" y="24" width="826" height="344" rx="46" fill="url(#bi4ShellGrad)" stroke="url(#bi4RimGrad)" stroke-width="2.6"/>
        <rect x="35" y="33" width="808" height="326" rx="39" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
        <rect x="26" y="114" width="14" height="162" rx="6" fill="url(#bi4IrGrad)" stroke="#471016" stroke-width="1.2"/>

        <g stroke="#38bdf8" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.8">
          <path d="M858 168 a26 26 0 0 1 0 54"/>
          <path d="M866 150 a42 42 0 0 1 0 90" opacity="0.55"/>
        </g>

        <g fill="#9aa5b6">
          <rect x="64" y="328" width="28" height="4.5" rx="2.2"/>
          <rect x="100" y="328" width="28" height="4.5" rx="2.2"/>
          <rect x="136" y="328" width="28" height="4.5" rx="2.2"/>
          <rect x="64" y="339" width="28" height="4.5" rx="2.2"/>
          <rect x="100" y="339" width="28" height="4.5" rx="2.2"/>
          <rect x="136" y="339" width="28" height="4.5" rx="2.2"/>
        </g>

        <text x="540" y="344" fill="#8b97a9" font-family="'Space Grotesk', Inter, sans-serif" font-size="14" font-weight="700" letter-spacing="3.2" text-anchor="end">FLIPPER ZERO · MECEPY</text>
        <rect x="786" y="54" width="32" height="15" rx="7.5" fill="#181c24" stroke="#b6c0cf" stroke-width="2"/>

        <rect x="80" y="48" width="484" height="264" rx="22" fill="url(#bi4BezelGrad)" stroke="#334155" stroke-width="2"/>
        <rect x="89" y="57" width="466" height="246" rx="15" fill="#0d1118" stroke="#1e293b" stroke-width="1.5"/>
        <rect x="100" y="66" width="444" height="228" rx="8" fill="#1a120a"/>

        <g>
          <circle cx="58" cy="76" r="26" fill="url(#bi4LedHalo)"/>
          <circle cx="58" cy="76" r="8.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.6"/>
          <circle cx="58" cy="76" r="5.5" fill="#ff8200"/>
          <circle cx="56" cy="74" r="1.8" fill="#ffffff" opacity="0.8"/>
        </g>

        <circle cx="702" cy="182" r="102" fill="url(#bi4DpadWell)" stroke="#aeb9c9" stroke-width="2"/>
        <circle cx="702" cy="182" r="95" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.4"/>
        <g>
          <path d="M674 96 h56 a12 12 0 0 1 12 12 v34 h-80 v-34 a12 12 0 0 1 12 -12 z" fill="url(#bi4BtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
          <polygon points="702,110 692,126 712,126" fill="#ff8200"/>
          <path d="M662 222 h80 v34 a12 12 0 0 1 -12 12 h-56 a12 12 0 0 1 -12 -12 z" fill="url(#bi4BtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
          <polygon points="702,254 692,238 712,238" fill="#ff8200"/>
          <path d="M616 154 a12 12 0 0 1 12 -12 h34 v80 h-34 a12 12 0 0 1 -12 -12 z" fill="url(#bi4BtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
          <polygon points="630,182 646,172 646,192" fill="#ff8200"/>
          <path d="M742 142 h34 a12 12 0 0 1 12 12 v56 a12 12 0 0 1 -12 12 h-34 z" fill="url(#bi4BtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
          <polygon points="774,182 758,172 758,192" fill="#ff8200"/>
        </g>

        <g>
          <circle cx="702" cy="182" r="39" fill="url(#bi4OrangeRing)"/>
          <circle cx="702" cy="182" r="31" fill="url(#bi4BtnGrad)" stroke="#f8fafc" stroke-width="1.5"/>
          <circle cx="702" cy="182" r="10" fill="none" stroke="#ff8200" stroke-width="2.6"/>
        </g>

        <g>
          <circle cx="792" cy="306" r="34" fill="url(#bi4DpadWell)" stroke="#b5c0cf" stroke-width="1.8"/>
          <circle cx="792" cy="306" r="27" fill="url(#bi4BtnGrad)" stroke="#ffffff" stroke-width="1.4"/>
          <path d="M783 301 h14 a7 7 0 0 1 0 14 h-11" stroke="#ff8200" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          <polyline points="788,295 781,301 788,307" stroke="#ff8200" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </g>

        <g fill="url(#bi4GoldPin)" opacity="0.88">
          <rect x="846" y="156" width="6" height="16" rx="2"/>
          <rect x="846" y="187" width="6" height="16" rx="2"/>
          <rect x="846" y="218" width="6" height="16" rx="2"/>
        </g>
      </svg>
    `;
  }

  // =========================================================================
  // 4. RENDERERY CANVAS 60 FPS (HEX MATRIX, LCD UJĘCIA 2, WIDMO FFT UJĘCIA 3)
  // =========================================================================
  function initBgHexCanvas(canvas) {
    if (!canvas) return { drawFrame: () => {}, destroy: () => {} };
    const ctx = canvas.getContext('2d');
    const HEX = ['0x00', '0x4A', '0xFF', 'HID', 'BLE', 'USB', 'TX', 'ACK', 'FFT', 'OS', 'QR', 'CRC'];
    let cols = [];
    let w = 0;
    let h = 0;

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(36, Math.max(12, Math.floor(w / 46)));
      cols = Array.from({ length: count }, (_, i) => ({
        x: (i + 0.5) * (w / count) + (Math.random() - 0.5) * 14,
        y: Math.random() * h,
        spd: 0.45 + Math.random() * 0.9,
        alpha: 0.07 + Math.random() * 0.14,
        tok: HEX[Math.floor(Math.random() * HEX.length)],
        cyan: Math.random() < 0.35
      }));
    }

    resize();
    window.addEventListener('resize', resize);

    function drawFrame(bassBoost = 0) {
      ctx.clearRect(0, 0, w, h);
      ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
      const mult = 1 + bassBoost * 1.5;
      for (const c of cols) {
        c.y += c.spd * mult;
        if (c.y > h + 20) {
          c.y = -18;
          c.tok = HEX[Math.floor(Math.random() * HEX.length)];
        }
        const a = Math.min(0.42, c.alpha + bassBoost * 0.14);
        ctx.fillStyle = c.cyan ? `rgba(56, 189, 248, ${a})` : `rgba(255, 130, 0, ${a})`;
        ctx.fillText(c.tok, c.x, c.y);
      }
    }

    return {
      drawFrame,
      destroy: () => window.removeEventListener('resize', resize)
    };
  }

  const LCD_W = 512;
  const LCD_H = 256;
  const PIX_EMBLEM = [
    '0000111111110000',
    '0011000000001100',
    '0100110000110010',
    '1001001001001001',
    '1001000110001001',
    '1000000000000001',
    '0100111111110010',
    '0011000000001100',
    '0000111111110000'
  ];

  function drawBitmap(ctx, grid, sx, sy, cell, col) {
    ctx.fillStyle = col;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] === '1') ctx.fillRect(sx + c * cell, sy + r * cell, cell, cell);
      }
    }
  }

  function renderLcdShot2(canvas, sceneElapsedMs, sceneDurMs, tel) {
    if (!canvas) return;
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    const tw = Math.round(LCD_W * dpr);
    const th = Math.round(LCD_H * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#120a03';
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    // Zapłon CRT w pierwszych 240 ms ujęcia 2
    if (sceneElapsedMs < 240) {
      const lw = Math.round((sceneElapsedMs / 240) * LCD_W);
      ctx.fillStyle = '#ffbe5c';
      ctx.fillRect((LCD_W - lw) / 2, LCD_H / 2 - 4, lw, 8);
      ctx.restore();
      return;
    }

    const bg = ctx.createRadialGradient(LCD_W * 0.5, LCD_H * 0.45, 22, LCD_W * 0.5, LCD_H * 0.5, LCD_W * 0.72);
    bg.addColorStop(0, '#ffa828');
    bg.addColorStop(0.65, '#ff8b08');
    bg.addColorStop(1, '#e66c00');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    // Siatka STN
    ctx.fillStyle = 'rgba(26, 13, 0, 0.05)';
    for (let x = 0; x < LCD_W; x += 4) ctx.fillRect(x, 0, 1, LCD_H);
    for (let y = 0; y < LCD_H; y += 4) ctx.fillRect(0, y, LCD_W, 1);

    const dark = '#1a0d00';
    const ratio = Math.min(1, sceneElapsedMs / Math.max(1, sceneDurMs));

    if (ratio < 0.36) {
      drawBitmap(ctx, PIX_EMBLEM, 212, 34, 5.5, dark);
      ctx.fillStyle = dark;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 25px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('MECEPY OS // v4.0', LCD_W * 0.5, 130);
      ctx.font = '600 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('TACTICAL BADKB BOOTLOADER', LCD_W * 0.5, 166);
      const sx = ((sceneElapsedMs * 0.55) % (LCD_W - 80)) + 40;
      ctx.fillRect(40, 204, LCD_W - 80, 4);
      ctx.fillRect(sx - 28, 198, 56, 16);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('HOST HARDWARE SCAN', 14, 20);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(ratio * 100)}%`, LCD_W - 14, 20);
      ctx.textAlign = 'left';

      ctx.fillStyle = dark;
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`OS:   ${tel.os.toUpperCase()} (${tel.browser.toUpperCase()})`, 20, 70);
      ctx.fillText(`DISP: ${tel.screenRes} @${tel.dpr}x ${tel.colorDepth}`, 20, 102);
      ctx.fillText(`CPU:  ${tel.coresLabel} | RAM: ${tel.ramLabel}`, 20, 134);
      ctx.fillText(`GPU:  ${tel.gpu.slice(0, 26)}`, 20, 166);
      ctx.fillText(`USB:  WEB SERIAL ${tel.serialLabel} | 40ms SAFE`, 20, 198);

      ctx.strokeStyle = dark;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(20, 220, LCD_W - 40, 18);
      ctx.fillRect(24, 224, Math.round((LCD_W - 48) * ratio), 10);
    }

    const sheen = ctx.createLinearGradient(0, 0, LCD_W * 0.65, LCD_H * 0.75);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
    sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
    sheen.addColorStop(0.46, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    ctx.restore();
  }

  function renderBigFft(canvas, elapsedMs, levels) {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width || 900));
    const h = Math.max(54, Math.round(rect.height || 104));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Siatka dB
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let gy = 1; gy < 4; gy++) {
      const y = Math.round((h / 4) * gy);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const barCount = w < 520 ? 28 : 48;
    const gap = 3;
    const barW = Math.max(3, (w - gap * (barCount + 1)) / barCount);

    for (let i = 0; i < barCount; i++) {
      let norm = 0;
      if (levels && levels.active && levels.freq) {
        const bin = Math.min(levels.freq.length - 1, Math.floor(i * (80 / barCount)));
        norm = levels.freq[bin] / 255;
      } else {
        norm = 0.18 + 0.62 * Math.abs(Math.sin(elapsedMs * 0.0062 + i * 0.34)) * Math.sin(((i + 0.5) / barCount) * Math.PI);
      }

      const bh = Math.max(4, Math.round(norm * (h - 10)));
      const x = gap + i * (barW + gap);
      const y = h - bh - 2;

      ctx.fillStyle = i % 6 === 0
        ? `rgba(56, 189, 248, ${0.32 + norm * 0.56})`
        : `rgba(255, 130, 0, ${0.26 + norm * 0.58})`;
      ctx.fillRect(x, y, barW, bh);

      // Szczytowy piksel (peak cap)
      ctx.fillStyle = i % 6 === 0 ? '#bae6fd' : '#ffd8a8';
      ctx.fillRect(x, Math.max(1, y - 3), barW, 2);
    }

    // Fala czasowa na pierwszym planie
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (levels && levels.active && levels.wave) {
      const len = levels.wave.length;
      for (let i = 0; i < len; i += 2) {
        const x = (i / (len - 1)) * w;
        const v = (levels.wave[i] - 128) / 128;
        const y = h / 2 + v * (h * 0.44);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else {
      const t = elapsedMs * 0.007;
      for (let x = 0; x <= w; x += 4) {
        const env = Math.sin((x / w) * Math.PI);
        const y = h / 2 + Math.sin(x * 0.038 + t) * Math.cos(x * 0.014 - t * 0.7) * (h * 0.34) * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    ctx.restore();
  }

  // =========================================================================
  // 5. GŁÓWNA SEKWENCJA KINOWA W 5 UJĘCIACH
  // =========================================================================
  const SCENE_META = Object.freeze([
    null,
    { code: 'SCENE 01/05', name: 'COLD BOOT // USB-C MACRO' },
    { code: 'SCENE 02/05', name: 'HARDWARE SCAN // LCD & LASER' },
    { code: 'SCENE 03/05', name: 'BUS HIJACK // CLI & FFT DSP' },
    { code: 'SCENE 04/05', name: 'ARCHITECTURE // TACTICAL BLUEPRINT' },
    { code: 'SCENE 05/05', name: 'SYSTEM ONLINE // MECEPY STUDIO' }
  ]);

  function runIntro() {
    if (typeof activeCleanup === 'function') {
      activeCleanup(true);
    }

    injectStyles();

    const old = document.getElementById(OVERLAY_ID);
    if (old) old.remove();

    const tel = collectDeviceTelemetry();
    const totalDurationMs = Math.round(MIN_DURATION_MS + Math.random() * (MAX_DURATION_MS - MIN_DURATION_MS));
    const atPct = (p) => Math.round(totalDurationMs * p);

    // Granice 5 ujęć filmowych
    const tS2 = atPct(0.18);
    const tS3 = atPct(0.40);
    const tS4 = atPct(0.66);
    const tS5 = atPct(0.86);
    const tPart = atPct(0.955);

    document.documentElement.classList.add('bu-intro-lock');
    document.documentElement.classList.remove('bu-intro-reveal');

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = 'bi4-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Kinowe intro MECEPY BadUSB Studio v4.0');

    overlay.innerHTML = `
      <canvas class="bi4-bg-canvas" id="bi4BgCanvas" aria-hidden="true"></canvas>
      <div class="bi4-grid-bg" aria-hidden="true"></div>
      <div class="bi4-vignette" aria-hidden="true"></div>
      <div class="bi4-scanlines" aria-hidden="true"></div>
      <div class="bi4-flash" id="bi4Flash" aria-hidden="true"></div>

      <!-- GÓRNY PAS KINOWY (LETTERBOX TOP) -->
      <div class="bi4-bar bi4-bar-top">
        <div class="bi4-hud-left">
          <span class="bi4-rec-dot" aria-hidden="true"></span>
          <span class="bi4-scene-badge" id="bi4SceneBadge">SCENE 01/05</span>
          <span class="bi4-scene-name" id="bi4SceneName">COLD BOOT // USB-C MACRO</span>
        </div>
        <div class="bi4-hud-right">
          <span class="bi4-pill bi4-pill-fps" id="bi4FpsPill">60 FPS</span>
          <span class="bi4-pill" id="bi4TimerPill">0.0s / ${(totalDurationMs / 1000).toFixed(1)}s</span>
          <button type="button" class="bi4-ctrl-btn" id="bi4AudioBtn" title="Włącz lub wycisz dźwięk intro">
            <svg viewBox="0 0 24 24" id="bi4AudioIco"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/></svg>
            <span id="bi4AudioLbl">Audio</span>
          </button>
          <button type="button" class="bi4-ctrl-btn" id="bi4SkipBtn">
            <span>Pomiń</span>
            <kbd>ESC</kbd>
          </button>
        </div>
      </div>

      <!-- KADR KINOWY (5 ODDZIELNYCH UJĘĆ) -->
      <div class="bi4-viewport">
        <div class="bi4-viewfinder" aria-hidden="true">
          <span class="bi4-vf-corner bi4-vf-tl"></span>
          <span class="bi4-vf-corner bi4-vf-tr"></span>
          <span class="bi4-vf-corner bi4-vf-bl"></span>
          <span class="bi4-vf-corner bi4-vf-br"></span>
        </div>

        <!-- UJĘCIE 1: MAKRO USB-C -->
        <section class="bi4-scene is-active" id="bi4Scene1" aria-label="Ujęcie 1: Podłączenie USB-C">
          <div class="bi4-s1-wrap" id="bi4S1Wrap">
            <div class="bi4-macro-stage">${buildMacroUsbSvg()}</div>
            <div class="bi4-macro-caption" id="bi4MacroCaption">INICJALIZACJA MAGISTRALI <strong>USB-C HID</strong>...</div>
          </div>
        </section>

        <!-- UJĘCIE 2: FLIPPER ZERO + ZAPŁON LCD + LASER SCAN + TELEMETRIA -->
        <section class="bi4-scene" id="bi4Scene2" aria-label="Ujęcie 2: Rozruch Flipper Zero i skanowanie hosta">
          <div class="bi4-s2-wrap">
            <div class="bi4-device-wrap" id="bi4DeviceWrap">
              <div class="bi4-laser-sweep" aria-hidden="true"></div>
              ${buildFullFlipperSvg()}
              <canvas class="bi4-lcd" id="bi4LcdCanvas"></canvas>
            </div>
            <div class="bi4-tel-ribbon">
              <div class="bi4-tel-item" data-tel="0"><span>System / Host</span><strong>${escHtml(tel.os)} · ${escHtml(tel.browser)}</strong></div>
              <div class="bi4-tel-item" data-tel="1"><span>Ekran / DPR</span><strong>${escHtml(tel.screenRes)} @${tel.dpr}x</strong></div>
              <div class="bi4-tel-item" data-tel="2"><span>CPU / RAM</span><strong>${escHtml(tel.coresLabel)} · ${escHtml(tel.ramLabel)}</strong></div>
              <div class="bi4-tel-item" data-tel="3"><span>GPU Render</span><strong>${escHtml(tel.gpu)}</strong></div>
              <div class="bi4-tel-item" data-tel="4"><span>Zasilanie / Sieć</span><strong id="bi4TelPower">${escHtml(tel.batteryLabel)} · ${escHtml(tel.netType)}</strong></div>
              <div class="bi4-tel-item" data-tel="5"><span>Web Serial USB</span><strong class="${tel.serialOk ? 'is-ok' : 'is-warn'}">${tel.serialOk ? 'DOSTĘPNY' : 'TYLKO .TXT'}</strong></div>
            </div>
          </div>
        </section>

        <!-- UJĘCIE 3: TERMINAL CLI + ANALIZATOR WIDMA FFT -->
        <section class="bi4-scene" id="bi4Scene3" aria-label="Ujęcie 3: Terminal CLI i analizator widma FFT">
          <div class="bi4-s3-wrap">
            <div class="bi4-term-box">
              <div class="bi4-term-head">
                <span class="bi4-term-title">FLIPPER@MECEPY // /ext/badusb/ — TACTICAL CLI</span>
                <div class="bi4-term-stats">
                  <span class="bi4-crc" id="bi4CrcTag">CRC:811C9DC5</span>
                  <span class="bi4-tx" id="bi4TxTag">0.0 kB</span>
                </div>
              </div>
              <div class="bi4-term-body" id="bi4TermBody">
                <div class="bi4-tline"><span class="bi4-dim">MECEPY BadUSB Kernel v4.0 — Otwieranie kanału USB CDC &amp; Audio DSP...</span></div>
              </div>
            </div>

            <div class="bi4-fft-panel">
              <div class="bi4-fft-head">
                <span id="bi4FftLabel">ANALIZATOR WIDMA FFT 48-BAND // HID + AUDIO DSP</span>
                <span id="bi4FftRate">SYNC · 126 BPM</span>
              </div>
              <canvas class="bi4-fft-canvas" id="bi4FftCanvas"></canvas>
            </div>
          </div>
        </section>

        <!-- UJĘCIE 4: HOLOGRAFICZNY BLUEPRINT INTERFEJSU v4.0 -->
        <section class="bi4-scene" id="bi4Scene4" aria-label="Ujęcie 4: Schemat interfejsu v4.0">
          <div class="bi4-s4-wrap">
            <div class="bi4-bp-title-row">
              <span>SYNTEZA ARCHITEKTURY TACTICAL STUDIO v4.0</span>
              <strong id="bi4BpPhase">KALIBRACJA...</strong>
            </div>

            <div class="bi4-bp-frame">
              <div class="bi4-bp-hud" id="bi4BpHud">
                <span>HUD // OFW · MOMENTUM · UNLEASHED · QUICK FLASH · CTRL+K</span>
                <span>40ms SAFE</span>
              </div>
              <div class="bi4-bp-grid">
                <div class="bi4-bp-col bi4-bp-col-1" id="bi4BpCol1">
                  <span class="bi4-bp-col-lbl">01 // 30 Bloków + Tooltips</span>
                  <div class="bi4-bp-row" style="width:92%;"></div>
                  <div class="bi4-bp-row" style="width:78%;"></div>
                  <div class="bi4-bp-row" style="width:100%;"></div>
                  <div class="bi4-bp-row" style="width:84%;"></div>
                  <div class="bi4-bp-row" style="width:66%;"></div>
                </div>
                <div class="bi4-bp-col bi4-bp-col-2" id="bi4BpCol2">
                  <span class="bi4-bp-col-lbl">02 // Edytor + Auto-Fix + Smart Paste</span>
                  <div class="bi4-bp-row" style="width:100%;height:22px;"></div>
                  <div class="bi4-bp-row" style="width:88%;"></div>
                  <div class="bi4-bp-row" style="width:96%;"></div>
                  <div class="bi4-bp-row" style="width:74%;"></div>
                  <div class="bi4-bp-row" style="width:90%;"></div>
                </div>
                <div class="bi4-bp-col bi4-bp-col-3" id="bi4BpCol3">
                  <span class="bi4-bp-col-lbl">03 // Virtual Flipper OS + CRC</span>
                  <div class="bi4-bp-row" style="width:100%;height:44px;"></div>
                  <div class="bi4-bp-row" style="width:86%;"></div>
                  <div class="bi4-bp-row" style="width:100%;"></div>
                  <div class="bi4-bp-row" style="width:72%;"></div>
                </div>
              </div>
            </div>

            <div class="bi4-bp-metrics">
              <span>PROGI CZASOWE: <strong>≥ 40 ms VERIFIED</strong></span>
              <span>FULLSCREEN FLIPPER: <strong>ARMED</strong></span>
              <span>WATERMARK: <strong>FNV-1a CRC READY</strong></span>
            </div>
          </div>
        </section>

        <!-- UJĘCIE 5: FINAŁOWY TYTUŁ + UDERZENIE BRAAAM -->
        <section class="bi4-scene" id="bi4Scene5" aria-label="Ujęcie 5: System gotowy">
          <div class="bi4-s5-wrap" id="bi4S5Wrap">
            <div class="bi4-shockwave" aria-hidden="true"></div>
            <span class="bi4-final-kicker">BY MECEPY STUDIO // TACTICAL EDITION</span>
            <h1 class="bi4-final-title" id="bi4FinalTitle">MECEPY // BADUSB v4.0</h1>
            <div class="bi4-final-sub">VIRTUAL FLIPPER OS · SMART ASSIST · WEB SERIAL · QR &amp; CRC</div>
            <div class="bi4-final-ready">SYSTEM READY · 100%</div>
          </div>
        </section>
      </div>

      <!-- DOLNY PAS KINOWY (LETTERBOX BOTTOM) -->
      <div class="bi4-bar bi4-bar-bottom">
        <div class="bi4-prog-row">
          <span id="bi4PhaseLabel">Ujęcie 1/5 — Podłączanie portu USB-C Flipper Zero...</span>
          <strong id="bi4PctLabel">0%</strong>
        </div>
        <div class="bi4-prog-track">
          <div class="bi4-prog-fill" id="bi4ProgFill"></div>
        </div>
      </div>
    `;

    document.body.insertBefore(overlay, document.body.firstChild);

    // Asynchroniczny odczyt baterii hosta
    const telPowerEl = overlay.querySelector('#bi4TelPower');
    if (typeof navigator.getBattery === 'function') {
      navigator.getBattery().then((bat) => {
        if (!bat || !telPowerEl) return;
        const pctBat = Math.round((bat.level || 0) * 100);
        tel.batteryLabel = `${pctBat}%${bat.charging ? ' CHG' : ''}`;
        telPowerEl.textContent = `${tel.batteryLabel} · ${tel.netType}`;
      }).catch(() => {});
    }

    // Referencje DOM
    const bgCanvas    = overlay.querySelector('#bi4BgCanvas');
    const flashEl     = overlay.querySelector('#bi4Flash');
    const sceneBadge  = overlay.querySelector('#bi4SceneBadge');
    const sceneName   = overlay.querySelector('#bi4SceneName');
    const fpsPill     = overlay.querySelector('#bi4FpsPill');
    const timerPill   = overlay.querySelector('#bi4TimerPill');
    const audioBtn    = overlay.querySelector('#bi4AudioBtn');
    const audioLbl    = overlay.querySelector('#bi4AudioLbl');
    const audioIco    = overlay.querySelector('#bi4AudioIco');
    const skipBtn     = overlay.querySelector('#bi4SkipBtn');
    const phaseLabel  = overlay.querySelector('#bi4PhaseLabel');
    const pctLabel    = overlay.querySelector('#bi4PctLabel');
    const progFill    = overlay.querySelector('#bi4ProgFill');

    const s1Wrap      = overlay.querySelector('#bi4S1Wrap');
    const macroCap    = overlay.querySelector('#bi4MacroCaption');
    const deviceWrap  = overlay.querySelector('#bi4DeviceWrap');
    const lcdCanvas   = overlay.querySelector('#bi4LcdCanvas');
    const termBody    = overlay.querySelector('#bi4TermBody');
    const crcTag      = overlay.querySelector('#bi4CrcTag');
    const txTag       = overlay.querySelector('#bi4TxTag');
    const fftCanvas   = overlay.querySelector('#bi4FftCanvas');
    const fftLabel    = overlay.querySelector('#bi4FftLabel');
    const bpPhase     = overlay.querySelector('#bi4BpPhase');
    const bpHud       = overlay.querySelector('#bi4BpHud');
    const bpCol1      = overlay.querySelector('#bi4BpCol1');
    const bpCol2      = overlay.querySelector('#bi4BpCol2');
    const bpCol3      = overlay.querySelector('#bi4BpCol3');
    const s5Wrap      = overlay.querySelector('#bi4S5Wrap');
    const finalTitle  = overlay.querySelector('#bi4FinalTitle');

    const sceneEls = [
      null,
      overlay.querySelector('#bi4Scene1'),
      overlay.querySelector('#bi4Scene2'),
      overlay.querySelector('#bi4Scene3'),
      overlay.querySelector('#bi4Scene4'),
      overlay.querySelector('#bi4Scene5')
    ];

    const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const bgFx = reducedMotion ? { drawFrame: () => {}, destroy: () => {} } : initBgHexCanvas(bgCanvas);

    let finished = false;
    let rafId = null;
    const timers = [];
    const startTs = performance.now();
    let currentScene = 1;
    let scene2StartTs = startTs + tS2;
    let runningHash = 0x811c9dc5;
    let trackStarted = false;

    // 3D Tilt (Ujęcie 2)
    let tiltTargetX = 0;
    let tiltTargetY = 0;
    let tiltCurX = 0;
    let tiltCurY = 0;

    // Live FPS
    let fpsFrames = 0;
    let fpsLastTs = startTs;

    function triggerFlash(isCut = false, durMs = 220) {
      if (!flashEl || reducedMotion) return;
      flashEl.classList.remove('is-on', 'is-cut');
      void flashEl.offsetWidth;
      flashEl.classList.add(isCut ? 'is-cut' : 'is-on');
      timers.push(setTimeout(() => {
        flashEl.classList.remove('is-on', 'is-cut');
      }, durMs));
    }

    function activateScene(num) {
      if (finished || num === currentScene) return;
      const prev = sceneEls[currentScene];
      const next = sceneEls[num];

      if (prev) {
        prev.classList.remove('is-active');
        prev.classList.add('is-exit');
      }
      if (next) {
        next.classList.remove('is-exit');
        next.classList.add('is-active');
      }

      currentScene = num;
      const meta = SCENE_META[num];
      if (meta) {
        if (sceneBadge) sceneBadge.textContent = meta.code;
        if (sceneName) sceneName.textContent = meta.name;
      }
      if (num === 2) scene2StartTs = performance.now();
      triggerFlash(num !== 5, num === 5 ? 360 : 110);
    }

    // --- SYNCHRONIZACJA AUDIO (domyślnie WŁĄCZONE, zgrana z finałem BRAAAM w 86%) ---
    function syncAudioButton() {
      const aud = A();
      if (!audioBtn || !audioLbl || !audioIco) return;
      if (!aud || !aud.isSupported()) {
        audioBtn.style.display = 'none';
        return;
      }
      const muted = aud.isMuted();
      const unlocked = aud.isUnlocked();

      audioBtn.classList.remove('is-audio-prompt', 'is-audio-on');
      if (muted) {
        audioLbl.textContent = 'Wyciszono';
        audioIco.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>';
      } else if (!unlocked) {
        audioBtn.classList.add('is-audio-prompt');
        audioLbl.textContent = 'Włącz dźwięk';
        audioIco.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>';
      } else {
        audioBtn.classList.add('is-audio-on');
        audioLbl.textContent = 'Audio: WŁ';
        audioIco.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>';
      }
    }

    async function ensureIntroMusicRunning() {
      const aud = A();
      if (!aud || finished || aud.isMuted()) {
        syncAudioButton();
        return false;
      }
      // 0.95 * totalDurationMs powoduje, że riser w badusb-audio.js kończy się idealnie na ~86% (tuż przed BRAAAM)
      const targetTrackMs = Math.round(totalDurationMs * 0.95);
      const remaining = Math.max(1200, targetTrackMs - (performance.now() - startTs));
      if (!trackStarted) {
        const ok = await aud.startIntroTrack(remaining);
        if (ok) trackStarted = true;
      } else if (!aud.isUnlocked()) {
        await aud.unlock();
      }
      syncAudioButton();
      return aud.isUnlocked();
    }

    const audioUnsub = A() ? A().onChange(syncAudioButton) : () => {};
    ensureIntroMusicRunning();
    syncAudioButton();

    function onOverlayPointerUnlock(e) {
      if (e.target.closest('#bi4SkipBtn') || e.target.closest('#bi4AudioBtn')) return;
      const aud = A();
      if (aud && !aud.isMuted() && !aud.isUnlocked()) {
        ensureIntroMusicRunning();
      }
    }
    overlay.addEventListener('pointerdown', onOverlayPointerUnlock);

    if (audioBtn) {
      audioBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const aud = A();
        if (!aud) return;
        if (aud.isMuted()) {
          aud.setMuted(false);
          await ensureIntroMusicRunning();
        } else if (!aud.isUnlocked()) {
          await ensureIntroMusicRunning();
        } else {
          aud.setMuted(true);
        }
        syncAudioButton();
      });
    }

    // Pomocniki terminala w Ujęciu 3
    function appendTermLine(ms, html, modName = '') {
      if (!termBody) return;
      if (modName) {
        runningHash = hashChunkHex(runningHash, modName);
        if (crcTag) crcTag.textContent = `CRC:${runningHash.toString(16).toUpperCase().padStart(8, '0')}`;
      }
      const prevCur = termBody.querySelector('.bi4-cursor');
      if (prevCur) prevCur.remove();

      const div = document.createElement('div');
      div.className = 'bi4-tline';
      const sec = (ms / 1000).toFixed(2).padStart(5, '0');
      div.innerHTML = `<span class="bi4-ts">[${sec}s]</span>${html}<span class="bi4-cursor"></span>`;
      termBody.appendChild(div);
      termBody.scrollTop = termBody.scrollHeight;
    }

    function appendTypeCmd(ms, cmdText) {
      if (!termBody) return;
      const prevCur = termBody.querySelector('.bi4-cursor');
      if (prevCur) prevCur.remove();

      const div = document.createElement('div');
      div.className = 'bi4-tline';
      const sec = (ms / 1000).toFixed(2).padStart(5, '0');
      div.innerHTML = `<span class="bi4-ts">[${sec}s]</span><span class="bi4-prmt">&gt;:</span><span class="bi4-cmd"></span><span class="bi4-cursor"></span>`;
      termBody.appendChild(div);
      termBody.scrollTop = termBody.scrollHeight;

      const span = div.querySelector('.bi4-cmd');
      let pos = 0;
      const nextCh = () => {
        if (finished || !span) return;
        pos += 2;
        span.textContent = cmdText.slice(0, pos);
        const aud = A();
        if (aud) aud.playTypeTick();
        if (pos < cmdText.length) timers.push(setTimeout(nextCh, 22));
      };
      nextCh();
    }

    const schedule = (ms, fn) => {
      timers.push(setTimeout(() => { if (!finished) fn(); }, Math.max(0, Math.round(ms))));
    };

    // =========================================================================
    // HARMONOGRAM 5 UJĘĆ FILMOWYCH
    // =========================================================================

    // --- UJĘCIE 1 (0% – 18%): MAKRO USB-C ---
    schedule(atPct(0.035), () => {
      if (s1Wrap) s1Wrap.classList.add('is-plugged');
      if (macroCap) macroCap.innerHTML = 'ZŁĄCZE <strong>USB-C HID</strong> ZATRZAŚNIĘTE · VBUS 5.0V OK';
      const aud = A();
      if (aud) aud.playUsbPlug();
      triggerFlash(false, 180);
    });

    // --- UJĘCIE 2 (18% – 40%): FLIPPER ZERO + LCD CRT + LASER SCAN + TELEMETRIA ---
    schedule(tS2, () => {
      activateScene(2);
      if (phaseLabel) phaseLabel.textContent = `Ujęcie 2/5 — Rozruch LCD Flipper Zero i skanowanie hosta (${tel.os} / ${tel.browser})...`;
      const aud = A();
      if (aud) aud.playBootBeep();
    });

    schedule(atPct(0.22), () => {
      if (deviceWrap) deviceWrap.classList.add('is-scanning');
    });

    [0, 1, 2, 3, 4, 5].forEach((idx) => {
      schedule(atPct(0.23 + idx * 0.024), () => {
        const cel = overlay.querySelector(`[data-tel="${idx}"]`);
        if (cel) cel.classList.add('is-live');
        const aud = A();
        if (aud && idx % 2 === 0) aud.playDpadClick();
      });
    });

    // --- UJĘCIE 3 (40% – 66%): TERMINAL CLI + WIDMO FFT ---
    schedule(tS3, () => {
      activateScene(3);
      if (phaseLabel) phaseLabel.textContent = 'Ujęcie 3/5 — Przechwycenie szyny HID, ładowanie modułów v4.0 i analiza FFT...';
      appendTypeCmd(tS3, 'loader open BadKB --studio v4.0 --smart-assist --audio-fft');
    });

    schedule(atPct(0.455), () => {
      appendTermLine(atPct(0.455), '<span class="bi4-tag-a">[AUDIO]</span><span class="bi4-cmd">badusb-audio.js</span> + <span class="bi4-cmd">badusb-narzedzia.js</span> <span class="bi4-dim">→ FFT DSP, Rich Tooltips, QR</span> <span class="bi4-ok">[OK]</span>', 'audio');
      if (A()) A().playModuleOk(0);
    });

    schedule(atPct(0.505), () => {
      appendTermLine(atPct(0.505), '<span class="bi4-tag-b">[OS]</span><span class="bi4-cmd">badusb-flipper-os.js</span> + <span class="bi4-cmd">badusb-grafika.js</span> <span class="bi4-dim">→ Fullscreen Desk Mode + Klawiatura</span> <span class="bi4-ok">[OK]</span>', 'flipper-os');
      if (A()) A().playModuleOk(1);
    });

    schedule(atPct(0.555), () => {
      appendTermLine(atPct(0.555), '<span class="bi4-tag-b">[CORE]</span><span class="bi4-cmd">badusb-dane.js</span> + <span class="bi4-cmd">badusb-silnik.js</span> <span class="bi4-dim">→ 30 Bloków · Auto-Fix · Smart Paste · 40 ms</span> <span class="bi4-ok">[OK]</span>', 'silnik');
      if (A()) A().playModuleOk(2);
    });

    schedule(atPct(0.605), () => {
      const usbStr = tel.serialOk ? '<span class="bi4-ok">[WEB SERIAL READY]</span>' : '<span class="bi4-dim">[TRYB .TXT OFFLINE]</span>';
      appendTermLine(atPct(0.605), `<span class="bi4-tag-b">[IO]</span><span class="bi4-cmd">badusb-serial.js</span> <span class="bi4-dim">→ Quick Flash + Bateria/SD + Znak wodny CRC</span> ${usbStr}`, 'serial');
      if (A()) A().playModuleOk(3);
    });

    // --- UJĘCIE 4 (66% – 86%): HOLOGRAFICZNY BLUEPRINT ---
    schedule(tS4, () => {
      activateScene(4);
      if (phaseLabel) phaseLabel.textContent = 'Ujęcie 4/5 — Składanie interfejsu Tactical Hardware Studio v4.0...';
      if (bpPhase) bpPhase.textContent = 'HUD + CTRL+K';
      if (bpHud) bpHud.classList.add('is-built');
      if (A()) A().playModuleOk(4);
    });

    schedule(atPct(0.715), () => {
      if (bpCol1) bpCol1.classList.add('is-built');
      if (bpPhase) bpPhase.textContent = '30 BLOKÓW + TOOLTIPS';
      if (A()) A().playDpadClick();
    });

    schedule(atPct(0.765), () => {
      if (bpCol2) bpCol2.classList.add('is-built');
      if (bpPhase) bpPhase.textContent = 'EDYTOR + AUTO-FIX + TIMELINE';
      if (A()) A().playDpadClick();
    });

    schedule(atPct(0.815), () => {
      if (bpCol3) bpCol3.classList.add('is-built');
      if (bpPhase) {
        bpPhase.textContent = 'VIRTUAL FLIPPER OS — ARMED';
        bpPhase.style.color = '#4ade80';
      }
      if (A()) A().playModuleOk(5);
    });

    // --- UJĘCIE 5 (86% – 100%): FINAŁOWY TYTUŁ + UDERZENIE BRAAAM ---
    schedule(tS5, () => {
      activateScene(5);
      if (phaseLabel) phaseLabel.textContent = 'Ujęcie 5/5 — SYSTEM READY · Otwieranie MECEPY BadUSB / BadKB Studio v4.0...';
      const aud = A();
      if (aud) {
        aud.stopIntroTrack(120);
        aud.playReadyDrop();
      }
      if (s5Wrap) s5Wrap.classList.add('is-hit');
      if (finalTitle) scrambleReveal(finalTitle, 'MECEPY // BADUSB v4.0', 780);
    });

    // Rozsunięcie pasów kinowych tuż przed zdjęciem kurtyny
    schedule(tPart, () => {
      overlay.classList.add('is-parting');
    });

    // 3D Tilt (aktywny w Ujęciu 2)
    function onPointerMove(e) {
      if (reducedMotion || tel.isMobile) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) - 0.5;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) - 0.5;
      tiltTargetY = nx * 13;
      tiltTargetX = -ny * 9;
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Główna pętla 60 FPS
    function tick(now) {
      if (finished) return;
      const elapsed = now - startTs;
      const pct = Math.min(100, (elapsed / (totalDurationMs * 0.94)) * 100);

      fpsFrames += 1;
      if (now - fpsLastTs >= 420) {
        const fps = Math.min(144, Math.max(15, Math.round((fpsFrames * 1000) / (now - fpsLastTs))));
        if (fpsPill) fpsPill.textContent = `${fps} FPS`;
        fpsFrames = 0;
        fpsLastTs = now;
      }

      const aud = A();
      const levels = aud ? aud.getAudioLevels() : { active: false, bass: 0, freq: null, wave: null };

      if (progFill) progFill.style.width = `${pct.toFixed(1)}%`;
      if (pctLabel) pctLabel.textContent = `${Math.round(pct)}%`;
      if (timerPill) {
        timerPill.textContent = `${Math.min(elapsed / 1000, totalDurationMs / 1000).toFixed(1)}s / ${(totalDurationMs / 1000).toFixed(1)}s`;
      }
      if (txTag) {
        txTag.textContent = `${(pct * 2.18).toFixed(1)} kB`;
      }

      bgFx.drawFrame(levels.active ? levels.bass : 0);

      if (currentScene === 2) {
        if (deviceWrap && !reducedMotion) {
          tiltCurX += (tiltTargetX - tiltCurX) * 0.08;
          tiltCurY += (tiltTargetY - tiltCurY) * 0.08;
          const bob = Math.sin(elapsed * 0.0016) * 4.5;
          const bScale = 1 + (levels.active ? levels.bass * 0.025 : 0);
          deviceWrap.style.transform = `translateY(${bob.toFixed(2)}px) rotateX(${tiltCurX.toFixed(2)}deg) rotateY(${tiltCurY.toFixed(2)}deg) scale(${bScale.toFixed(4)})`;
        }
        renderLcdShot2(lcdCanvas, Math.max(0, now - scene2StartTs), tS3 - tS2, tel);
      } else if (currentScene === 3) {
        if (fftLabel) {
          fftLabel.textContent = levels.active
            ? 'ANALIZATOR WIDMA FFT 48-BAND // AUDIO DSP LIVE'
            : 'ANALIZATOR WIDMA FFT 48-BAND // HID BUS TELEMETRY';
        }
        renderBigFft(fftCanvas, elapsed, levels);
      }

      if (elapsed >= totalDurationMs) {
        finishIntro(false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishIntro(false);
      } else if (e.key.toLowerCase() === 'm') {
        const aud = A();
        if (aud) {
          aud.toggleMute();
          if (!aud.isMuted()) ensureIntroMusicRunning();
          syncAudioButton();
        }
      }
    }

    function finishIntro(instant = false) {
      if (finished) return;
      finished = true;

      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      timers.forEach((t) => clearTimeout(t));
      timers.length = 0;

      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointermove', onPointerMove);
      overlay.removeEventListener('pointerdown', onOverlayPointerUnlock);
      audioUnsub();
      bgFx.destroy();

      const aud = A();
      if (aud) aud.stopIntroTrack(instant ? 0 : 280);

      document.documentElement.classList.remove('bu-intro-lock');

      if (instant) {
        overlay.remove();
        activeCleanup = null;
        return;
      }

      document.documentElement.classList.add('bu-intro-reveal');
      overlay.classList.add('is-parting', 'is-leaving');

      setTimeout(() => {
        overlay.remove();
        activeCleanup = null;
      }, 620);

      setTimeout(() => {
        document.documentElement.classList.remove('bu-intro-reveal');
      }, 1200);
    }

    activeCleanup = finishIntro;

    if (skipBtn) {
      skipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        finishIntro(false);
      });
    }
    document.addEventListener('keydown', onKeyDown);

    rafId = requestAnimationFrame(tick);
  }

  if (document.body) {
    runIntro();
  } else {
    document.addEventListener('DOMContentLoaded', runIntro, { once: true });
  }

  window.BadUSBIntro = Object.freeze({
    replay: runIntro
  });
})();
