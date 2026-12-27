/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v3.0 — Kinowa Animacja Startowa (Boot & Build)
   Plik: badusb-intro.js (Etap 2/12 v3.0 — Proceduralna muzyka i SFX przez
   badusb-audio.js, prawdziwe widmo FFT + oscyloskop 60 FPS, 3D tilt/paralaksa
   obudowy, laser skanujący, typewriter CLI, błysk CRT, Live FPS, telemetria
   urządzenia z GPU/baterią, losowy czas 8.4s–13.8s, 5 faz LCD, 0 emoji)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBIntro (metoda .replay())
   ========================================================================== */
(function () {
  'use strict';

  const STYLE_ID = 'bu-intro-styles';
  const OVERLAY_ID = 'buIntroOverlay';
  const MIN_DURATION_MS = 8400;
  const MAX_DURATION_MS = 13800;

  let activeCleanup = null;

  function A() {
    return window.BadUSBAudio || null;
  }

  // =========================================================================
  // 1. ROZSZERZONA TELEMETRIA URZĄDZENIA (100% LOKALNIE W PRZEGLĄDARCE)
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
    else if (/Chrome\//i.test(ua) || /CriOS\//i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua)) browser = 'Safari';

    const scrW = (window.screen && window.screen.width) || window.innerWidth || 0;
    const scrH = (window.screen && window.screen.height) || window.innerHeight || 0;
    const vpW = window.innerWidth || scrW;
    const vpH = window.innerHeight || scrH;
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
      viewportRes: `${vpW}x${vpH}`,
      dpr,
      colorDepth,
      cores,
      coresLabel: cores ? `${cores} thr` : 'N/D',
      ramGb,
      ramLabel: ramGb ? `${ramGb} GB` : 'N/D',
      gpu,
      batteryLabel: 'AC / N/D',
      formFactor,
      isMobile,
      serialOk,
      serialLabel: serialOk ? 'READY' : 'BRAK',
      lang,
      tz,
      online,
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

  // =========================================================================
  // 2. STYLE CSS ANIMACJI STARTOWEJ (WSTRZYKIWANE NATYCHMIAST — ZERO FOUC)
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

      /* Kaskadowe wejście właściwego interfejsu po zejściu kurtyny */
      html.bu-intro-reveal .bu-hud {
        animation: biPageHudIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      html.bu-intro-reveal .bu-theme-banner {
        animation: biPageBlockIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.06s both;
      }
      html.bu-intro-reveal .bu-workspace > .bu-col:nth-child(1) {
        animation: biPageBlockIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both;
      }
      html.bu-intro-reveal .bu-workspace > .bu-col:nth-child(2) {
        animation: biPageBlockIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.20s both;
      }
      html.bu-intro-reveal .bu-workspace > .bu-col:nth-child(3) {
        animation: biPageBlockIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both;
      }

      @keyframes biPageHudIn {
        from { opacity: 0; transform: translateY(-14px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @keyframes biPageBlockIn {
        from { opacity: 0; transform: translateY(18px) scale(0.985); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }

      /* Kurtyna intro v3.0 */
      .bi-overlay {
        position: fixed;
        inset: 0;
        z-index: 99990;
        background:
          radial-gradient(ellipse 68% 52% at 22% 38%, rgba(255, 130, 0, 0.17), transparent 68%),
          radial-gradient(ellipse 56% 48% at 82% 62%, rgba(56, 189, 248, 0.12), transparent 66%),
          #05060a;
        color: #f3f4f6;
        font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 24px calc(18px + env(safe-area-inset-bottom));
        overflow-y: auto;
        overflow-x: hidden;
        user-select: none;
        opacity: 1;
        transition: opacity 0.64s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.64s cubic-bezier(0.22, 1, 0.36, 1),
                    filter 0.64s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-overlay.is-leaving {
        opacity: 0;
        transform: scale(1.035);
        filter: blur(9px) brightness(1.35);
        pointer-events: none;
      }

      /* Błysk CRT przy starcie i finale */
      .bi-crt-flash {
        position: fixed;
        inset: 0;
        z-index: 6;
        pointer-events: none;
        background: radial-gradient(circle at 35% 45%, rgba(255, 186, 92, 0.45), rgba(56, 189, 248, 0.12) 45%, transparent 72%);
        opacity: 0;
        transition: opacity 0.38s ease;
      }
      .bi-crt-flash.is-flash {
        opacity: 1;
      }

      .bi-bg-canvas {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 0;
        opacity: 0.58;
      }

      .bi-grid-bg {
        position: fixed;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(255, 130, 0, 0.048) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 130, 0, 0.048) 1px, transparent 1px);
        background-size: 38px 38px;
        mask-image: radial-gradient(ellipse 85% 80% at 50% 50%, #000 35%, transparent 100%);
        animation: biGridDrift 13s linear infinite;
      }

      @keyframes biGridDrift {
        from { background-position: 0 0; }
        to   { background-position: 38px 38px; }
      }

      .bi-scanlines {
        position: fixed;
        inset: 0;
        z-index: 2;
        pointer-events: none;
        background: repeating-linear-gradient(
          to bottom,
          rgba(255, 255, 255, 0.018) 0px,
          rgba(255, 255, 255, 0.018) 1px,
          transparent 1px,
          transparent 4px
        );
      }

      /* Górny pasek telemetrii + sterowanie audio */
      .bi-topbar {
        position: relative;
        z-index: 5;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        max-width: 1300px;
        width: 100%;
        margin: 0 auto;
        font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 0.71rem;
        color: #8b95a8;
        flex-shrink: 0;
      }

      .bi-top-left {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
        flex-wrap: wrap;
      }

      .bi-top-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .bi-pill {
        padding: 4px 8px;
        border-radius: 7px;
        border: 1px solid rgba(56, 189, 248, 0.28);
        background: rgba(12, 16, 26, 0.84);
        color: #7dd3fc;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      .bi-pill-fps {
        border-color: rgba(34, 197, 94, 0.3);
        color: #86efac;
      }

      .bi-pulse-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ff8200;
        box-shadow: 0 0 12px #ff8200;
        flex-shrink: 0;
        animation: biDotPulse 1s ease-in-out infinite;
      }

      @keyframes biDotPulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50%      { opacity: 0.35; transform: scale(0.8); }
      }

      .bi-top-tag {
        padding: 3px 9px;
        border-radius: 999px;
        border: 1px solid rgba(255, 130, 0, 0.42);
        background: rgba(255, 130, 0, 0.13);
        color: #ffb057;
        font-weight: 700;
        letter-spacing: 0.08em;
        white-space: nowrap;
      }

      .bi-top-host {
        color: #94a3b8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .bi-ctrl-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 11px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(17, 19, 26, 0.88);
        color: #cbd5e1;
        font-family: inherit;
        font-size: 0.71rem;
        font-weight: 600;
        cursor: pointer;
        flex-shrink: 0;
        transition: border-color 0.18s ease, color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
      }

      .bi-ctrl-btn svg {
        width: 14px;
        height: 14px;
        stroke: currentColor;
        stroke-width: 2;
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
        flex-shrink: 0;
      }

      .bi-ctrl-btn:hover {
        border-color: #ff8200;
        color: #ffffff;
        background: rgba(255, 130, 0, 0.16);
      }

      .bi-ctrl-btn.is-audio-prompt {
        border-color: #ff8200;
        background: rgba(255, 130, 0, 0.22);
        color: #fff3e0;
        box-shadow: 0 0 18px rgba(255, 130, 0, 0.42);
        animation: biAudioPromptPulse 1.4s ease-in-out infinite;
      }

      .bi-ctrl-btn.is-audio-on {
        border-color: rgba(34, 197, 94, 0.48);
        background: rgba(34, 197, 94, 0.14);
        color: #bbf7d0;
      }

      @keyframes biAudioPromptPulse {
        0%, 100% { box-shadow: 0 0 10px rgba(255, 130, 0, 0.35); }
        50%      { box-shadow: 0 0 24px rgba(255, 130, 0, 0.72); }
      }

      .bi-ctrl-btn kbd {
        padding: 1px 5px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(0, 0, 0, 0.35);
        color: #94a3b8;
        font-size: 0.64rem;
      }

      /* Centralna scena 2-kolumnowa */
      .bi-stage {
        position: relative;
        z-index: 4;
        width: 100%;
        max-width: 1270px;
        margin: auto;
        display: grid;
        grid-template-columns: minmax(320px, 1.04fr) 58px minmax(340px, 1.06fr);
        align-items: center;
        gap: 10px;
      }

      /* --- LEWA STRONA: FLIPPER 3D TILT + LASER + OSCYLOSKOP FFT + NAZWA --- */
      .bi-left {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        padding: 4px;
        perspective: 1100px;
        animation: biSlideLeft 0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      @keyframes biSlideLeft {
        from { opacity: 0; transform: translateX(-26px) scale(0.96); }
        to   { opacity: 1; transform: translateX(0) scale(1); }
      }

      .bi-device-wrap {
        position: relative;
        width: 100%;
        max-width: 474px;
        aspect-ratio: 880 / 390;
        transform-style: preserve-3d;
        will-change: transform, filter;
        filter: drop-shadow(0 24px 44px rgba(0, 0, 0, 0.76))
                drop-shadow(0 0 38px rgba(255, 130, 0, 0.2));
      }

      /* Laserowa wiązka skanująca obudowę Flippera */
      .bi-laser-sweep {
        position: absolute;
        top: 6%;
        bottom: 6%;
        left: -6%;
        width: 4px;
        border-radius: 4px;
        background: linear-gradient(180deg, transparent, #ff9a2e 20%, #ffffff 50%, #38bdf8 80%, transparent);
        box-shadow: 0 0 18px 4px rgba(255, 130, 0, 0.7), 0 0 30px rgba(56, 189, 248, 0.5);
        opacity: 0;
        pointer-events: none;
        z-index: 4;
      }

      .bi-device-wrap.is-scanning .bi-laser-sweep {
        animation: biLaserRun 1.55s cubic-bezier(0.4, 0, 0.2, 1) forwards;
      }

      @keyframes biLaserRun {
        0%   { left: 2%; opacity: 0; }
        12%  { opacity: 1; }
        88%  { opacity: 1; }
        100% { left: 97%; opacity: 0; }
      }

      .bi-device-svg {
        width: 100%;
        height: 100%;
        display: block;
      }

      .bi-usb-plug {
        transform: translateX(-28px);
        opacity: 0;
        transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
      }

      .bi-device-wrap.is-plugged .bi-usb-plug {
        transform: translateX(0);
        opacity: 1;
      }

      .bi-bt-waves {
        opacity: 0;
        transition: opacity 0.4s ease;
      }
      .bi-device-wrap.is-rf-on .bi-bt-waves {
        opacity: 1;
        animation: biRfPulse 1.15s ease-in-out infinite;
      }

      @keyframes biRfPulse {
        0%, 100% { opacity: 0.35; }
        50%      { opacity: 1; }
      }

      .bi-dpad-arm {
        transition: filter 0.12s ease;
      }
      .bi-dpad-arm.is-press {
        filter: brightness(0.82) drop-shadow(0 0 7px rgba(255, 130, 0, 0.85));
      }

      .bi-lcd {
        position: absolute;
        left: 11.36%;
        top: 16.92%;
        width: 50.45%;
        height: 58.46%;
        border-radius: 5px;
        display: block;
        pointer-events: none;
      }

      /* Panel oscyloskopu FFT / HID / RF */
      .bi-osc-box {
        width: 100%;
        max-width: 474px;
        border-radius: 10px;
        background: rgba(10, 12, 18, 0.9);
        border: 1px solid rgba(255, 130, 0, 0.28);
        padding: 7px 11px 8px;
        display: flex;
        flex-direction: column;
        gap: 5px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
      }

      .bi-osc-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.64rem;
        color: #8b95a8;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }

      .bi-osc-head strong {
        color: #38bdf8;
        font-variant-numeric: tabular-nums;
      }

      .bi-osc-canvas {
        width: 100%;
        height: 52px;
        display: block;
        border-radius: 6px;
        background: #06080d;
      }

      .bi-brand-block {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        width: 100%;
        max-width: 486px;
      }

      .bi-kicker {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.69rem;
        font-weight: 700;
        letter-spacing: 0.2em;
        text-transform: uppercase;
        color: #ff9a2e;
        opacity: 0;
        transform: translateY(8px);
        transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .bi-kicker.is-on { opacity: 1; transform: translateY(0); }

      .bi-title {
        margin: 0;
        font-family: 'Space Grotesk', 'Inter', system-ui, sans-serif;
        font-size: clamp(1.55rem, 3.1vw, 2.38rem);
        font-weight: 700;
        letter-spacing: 0.06em;
        line-height: 1.08;
        text-transform: uppercase;
        background: linear-gradient(110deg, #ffffff 15%, #ffbe78 48%, #ff8200 62%, #ffffff 88%);
        background-size: 240% auto;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: biTitleSweep 3.2s linear infinite;
        opacity: 0;
        transform: translateY(10px);
        transition: opacity 0.5s ease, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .bi-title.is-on { opacity: 1; transform: translateY(0); }

      @keyframes biTitleSweep {
        0%   { background-position: 0% center; }
        100% { background-position: 240% center; }
      }

      .bi-sub {
        margin: 0;
        font-size: 0.8rem;
        color: #98a2b5;
        opacity: 0;
        transition: opacity 0.5s ease 0.14s;
      }
      .bi-sub.is-on { opacity: 1; }

      .bi-chips {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 7px;
        width: 100%;
        margin-top: 5px;
      }

      .bi-chip {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(15, 18, 26, 0.78);
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.67rem;
        color: #64748b;
        transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-chip-led {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #334155;
        flex-shrink: 0;
        transition: all 0.3s ease;
      }

      .bi-chip.is-active {
        border-color: rgba(255, 130, 0, 0.48);
        background: rgba(255, 130, 0, 0.11);
        color: #ffcf96;
      }
      .bi-chip.is-active .bi-chip-led {
        background: #ff8200;
        box-shadow: 0 0 9px #ff8200;
      }

      .bi-chip.is-done {
        border-color: rgba(34, 197, 94, 0.44);
        background: rgba(34, 197, 94, 0.09);
        color: #bbf7d0;
      }
      .bi-chip.is-done .bi-chip-led {
        background: #22c55e;
        box-shadow: 0 0 9px #22c55e;
      }

      /* --- ŚRODEK: DWUKIERUNKOWA SZYNA DANYCH --- */
      .bi-bus {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 44px;
      }

      .bi-bus svg {
        width: 58px;
        height: 42px;
        overflow: visible;
      }

      .bi-bus-pkt   { animation: biPacketFlow 0.82s linear infinite; }
      .bi-bus-pkt-2 { animation: biPacketFlow 0.82s linear 0.41s infinite; }
      .bi-bus-pkt-3 { animation: biPacketFlowRev 1.08s linear 0.2s infinite; }

      @keyframes biPacketFlow {
        0%   { transform: translateX(0); opacity: 0; }
        20%  { opacity: 1; }
        80%  { opacity: 1; }
        100% { transform: translateX(44px); opacity: 0; }
      }
      @keyframes biPacketFlowRev {
        0%   { transform: translateX(44px); opacity: 0; }
        20%  { opacity: 0.9; }
        80%  { opacity: 0.9; }
        100% { transform: translateX(0); opacity: 0; }
      }

      /* --- PRAWA STRONA: TERMINAL FLIPPER CLI + TELEMETRIA + MAKIETA --- */
      .bi-terminal {
        background: rgba(9, 11, 16, 0.95);
        border: 1px solid rgba(255, 130, 0, 0.38);
        border-radius: 14px;
        box-shadow:
          0 24px 60px rgba(0, 0, 0, 0.82),
          0 0 42px -18px rgba(255, 130, 0, 0.38),
          inset 0 1px 0 rgba(255, 196, 128, 0.14);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        animation: biSlideRight 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.06s both;
      }

      @keyframes biSlideRight {
        from { opacity: 0; transform: translateX(26px) scale(0.97); }
        to   { opacity: 1; transform: translateX(0) scale(1); }
      }

      .bi-term-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 14px;
        background: linear-gradient(90deg, rgba(255, 130, 0, 0.16), rgba(18, 22, 32, 0.92));
        border-bottom: 1px solid rgba(255, 130, 0, 0.28);
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.7rem;
      }

      .bi-term-title {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: #ffbe78;
        font-weight: 700;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .bi-term-title svg {
        width: 14px;
        height: 14px;
        stroke: #ff8200;
        stroke-width: 2;
        fill: none;
        flex-shrink: 0;
      }

      .bi-term-leds {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        color: #8b95a8;
        font-size: 0.66rem;
        flex-shrink: 0;
      }

      .bi-tx-bytes {
        color: #7dd3fc;
        font-variant-numeric: tabular-nums;
      }

      .bi-crc-tag {
        color: #a78bfa;
        font-variant-numeric: tabular-nums;
      }

      .bi-tx-led {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .bi-tx-led i {
        display: inline-block;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #334155;
      }
      .bi-tx-led.is-tx i {
        background: #ff8200;
        box-shadow: 0 0 8px #ff8200;
      }
      .bi-tx-led.is-ok i {
        background: #22c55e;
        box-shadow: 0 0 8px #22c55e;
      }

      /* 6-kafelkowa telemetria urządzenia */
      .bi-telemetry-strip {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
        padding: 8px 12px;
        background: rgba(14, 17, 26, 0.92);
        border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        font-family: 'JetBrains Mono', ui-monospace, monospace;
      }

      .bi-tel-cell {
        display: flex;
        flex-direction: column;
        gap: 1px;
        padding: 5px 7px;
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.025);
        border: 1px solid rgba(255, 255, 255, 0.06);
        opacity: 0.28;
        transform: translateY(3px);
        transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-tel-cell.is-live {
        opacity: 1;
        transform: translateY(0);
        border-color: rgba(56, 189, 248, 0.32);
      }

      .bi-tel-cell span {
        font-size: 0.57rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #64748b;
      }

      .bi-tel-cell strong {
        font-size: 0.68rem;
        color: #e2e8f0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .bi-tel-cell strong.is-ok   { color: #86efac; }
      .bi-tel-cell strong.is-warn { color: #fcd34d; }

      /* Log terminala */
      .bi-term-body {
        padding: 11px 14px;
        height: 232px;
        overflow: hidden;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.72rem;
        line-height: 1.54;
        display: flex;
        flex-direction: column;
        gap: 3px;
        background:
          linear-gradient(180deg, rgba(255, 130, 0, 0.03), transparent 40%),
          #07090e;
      }

      .bi-term-line {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        animation: biLineIn 0.16s ease both;
      }

      @keyframes biLineIn {
        from { opacity: 0; transform: translateY(4px); }
        to   { opacity: 1; transform: translateY(0); }
      }

      .bi-ts    { color: #4f5c74; margin-right: 7px; }
      .bi-prmt  { color: #ff8200; font-weight: 700; margin-right: 6px; }
      .bi-cmd   { color: #f8fafc; font-weight: 600; }
      .bi-tag-b { color: #38bdf8; font-weight: 700; margin-right: 6px; }
      .bi-tag-h { color: #c084fc; font-weight: 700; margin-right: 6px; }
      .bi-tag-t { color: #2dd4bf; font-weight: 700; margin-right: 6px; }
      .bi-tag-a { color: #f472b6; font-weight: 700; margin-right: 6px; }
      .bi-ok    { color: #22c55e; font-weight: 700; }
      .bi-warn  { color: #f59e0b; font-weight: 700; }
      .bi-dim   { color: #8b9ab2; }

      .bi-cursor {
        display: inline-block;
        width: 7px;
        height: 13px;
        vertical-align: -2px;
        margin-left: 3px;
        background: #ff8200;
        animation: biBlink 0.72s steps(2, start) infinite;
      }

      @keyframes biBlink {
        0%, 49%  { opacity: 1; }
        50%, 100%{ opacity: 0; }
      }

      /* Makieta budowanego układu strony */
      .bi-blueprint {
        padding: 10px 14px 12px;
        border-top: 1px solid rgba(255, 255, 255, 0.07);
        background: rgba(13, 16, 24, 0.92);
        display: flex;
        flex-direction: column;
        gap: 7px;
      }

      .bi-bp-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.65rem;
        color: #8b95a8;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }

      .bi-bp-head strong { color: #ff9a2e; }

      .bi-bp-wireframe {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px;
        border-radius: 8px;
        background: #06080d;
        border: 1px dashed rgba(255, 255, 255, 0.12);
      }

      .bi-bp-hud {
        height: 11px;
        border-radius: 4px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.06);
        transition: all 0.4s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-bp-cols {
        display: grid;
        grid-template-columns: 0.85fr 1.25fr 0.95fr;
        gap: 6px;
        height: 46px;
      }

      .bi-bp-col {
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.06);
        padding: 4px;
        display: flex;
        flex-direction: column;
        gap: 3px;
        opacity: 0.22;
        transform: scale(0.95);
        transition: all 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-bp-bar {
        height: 6px;
        border-radius: 2px;
        background: rgba(255, 255, 255, 0.08);
        transform: scaleX(0.25);
        transform-origin: left center;
        transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), background 0.35s ease;
      }

      .bi-bp-hud.is-built {
        background: rgba(255, 130, 0, 0.22);
        border-color: rgba(255, 130, 0, 0.55);
      }

      .bi-bp-col.is-built {
        opacity: 1;
        transform: scale(1);
        border-color: rgba(56, 189, 248, 0.48);
        background: rgba(56, 189, 248, 0.09);
      }
      .bi-bp-col.is-built .bi-bp-bar {
        transform: scaleX(1);
        background: rgba(125, 211, 252, 0.36);
      }
      .bi-bp-col.is-built.is-orange {
        border-color: rgba(255, 130, 0, 0.55);
        background: rgba(255, 130, 0, 0.12);
      }
      .bi-bp-col.is-built.is-orange .bi-bp-bar {
        background: rgba(255, 168, 76, 0.42);
      }
      .bi-bp-col.is-built.is-green {
        border-color: rgba(34, 197, 94, 0.52);
        background: rgba(34, 197, 94, 0.10);
      }
      .bi-bp-col.is-built.is-green .bi-bp-bar {
        background: rgba(74, 222, 128, 0.38);
      }

      /* Dolny pasek postępu */
      .bi-bottom {
        position: relative;
        z-index: 4;
        width: 100%;
        max-width: 1300px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 7px;
        flex-shrink: 0;
      }

      .bi-prog-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.71rem;
        color: #94a3b8;
      }

      .bi-prog-meta span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .bi-prog-meta strong {
        color: #ff9a2e;
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
      }

      .bi-prog-track {
        height: 6px;
        width: 100%;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.07);
        overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.08);
      }

      .bi-prog-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #ff8200 0%, #ffbe5c 58%, #22c55e 100%);
        box-shadow: 0 0 14px rgba(255, 130, 0, 0.65);
        transition: width 0.09s linear;
      }

      /* Responsywność — tablety i telefony */
      @media (max-width: 960px) {
        .bi-overlay {
          padding: 12px 12px calc(14px + env(safe-area-inset-bottom));
          gap: 9px;
        }
        .bi-top-host,
        .bi-pill,
        .bi-crc-tag {
          display: none;
        }
        .bi-stage {
          grid-template-columns: 1fr;
          gap: 10px;
          max-width: 540px;
        }
        .bi-bus,
        .bi-chips {
          display: none;
        }
        .bi-left {
          gap: 9px;
          padding: 0;
        }
        .bi-device-wrap {
          max-width: 270px;
        }
        .bi-osc-box {
          max-width: 360px;
        }
        .bi-osc-canvas {
          height: 36px;
        }
        .bi-sub {
          font-size: 0.74rem;
        }
        .bi-telemetry-strip {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          padding: 6px 10px;
        }
        .bi-term-body {
          height: 136px;
          font-size: 0.67rem;
          padding: 8px 11px;
        }
        .bi-blueprint {
          padding: 8px 11px 10px;
        }
        .bi-bp-cols {
          height: 28px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 3. WEKTOROWA OBUDOWA FLIPPER ZERO (SVG HiDPI 880×390 + D-PAD + FALE BLE)
  // =========================================================================
  function buildIntroFlipperSvg() {
    return `
      <svg class="bi-device-svg" viewBox="0 0 880 390" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="biShellGrad" x1="0" y1="0" x2="0" y2="390" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="14%" stop-color="#eef2f7"/>
            <stop offset="86%" stop-color="#dce3ed"/>
            <stop offset="100%" stop-color="#bfc9d6"/>
          </linearGradient>
          <linearGradient id="biRimGrad" x1="0" y1="24" x2="880" y2="366" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
            <stop offset="50%" stop-color="#cbd5e1" stop-opacity="0.5"/>
            <stop offset="100%" stop-color="#64748b" stop-opacity="0.85"/>
          </linearGradient>
          <linearGradient id="biBezelGrad" x1="88" y1="42" x2="548" y2="314" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#1e2430"/>
            <stop offset="50%" stop-color="#12161f"/>
            <stop offset="100%" stop-color="#0b0e14"/>
          </linearGradient>
          <radialGradient id="biDpadWell" cx="50%" cy="46%" r="55%">
            <stop offset="0%" stop-color="#cfd6e0"/>
            <stop offset="72%" stop-color="#dfe5ee"/>
            <stop offset="100%" stop-color="#b8c2d0"/>
          </radialGradient>
          <linearGradient id="biBtnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#d8e0ea"/>
          </linearGradient>
          <linearGradient id="biOrangeRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffa940"/>
            <stop offset="55%" stop-color="#ff8200"/>
            <stop offset="100%" stop-color="#d46200"/>
          </linearGradient>
          <linearGradient id="biIrGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#2a0a0d"/>
            <stop offset="55%" stop-color="#5a1218"/>
            <stop offset="100%" stop-color="#1c0507"/>
          </linearGradient>
          <linearGradient id="biGoldPin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fde68a"/>
            <stop offset="50%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#92400e"/>
          </linearGradient>
          <radialGradient id="biLedHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ff8200" stop-opacity="0.95" class="bi-led-s0"/>
            <stop offset="45%" stop-color="#ff8200" stop-opacity="0.42" class="bi-led-s1"/>
            <stop offset="100%" stop-color="#ff8200" stop-opacity="0" class="bi-led-s2"/>
          </radialGradient>
        </defs>

        <g opacity="0.92">
          <rect x="136" y="12" width="380" height="16" rx="4" fill="#181c24" stroke="#334155" stroke-width="1.4"/>
          <g fill="url(#biGoldPin)">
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

        <g class="bi-usb-plug">
          <rect x="2" y="164" width="26" height="62" rx="6" fill="#1e2430" stroke="#64748b" stroke-width="1.8"/>
          <rect x="8" y="177" width="14" height="36" rx="2" fill="#334155"/>
          <line x1="2" y1="195" x2="26" y2="195" stroke="#ff8200" stroke-width="2.4" stroke-dasharray="3 3"/>
        </g>

        <rect x="26" y="24" width="826" height="344" rx="46" fill="url(#biShellGrad)" stroke="url(#biRimGrad)" stroke-width="2.6"/>
        <rect x="35" y="33" width="808" height="326" rx="39" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>
        <rect x="26" y="114" width="14" height="162" rx="6" fill="url(#biIrGrad)" stroke="#471016" stroke-width="1.2"/>

        <g class="bi-bt-waves" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" fill="none">
          <path d="M858 168 a26 26 0 0 1 0 54"/>
          <path d="M866 150 a42 42 0 0 1 0 90" opacity="0.62"/>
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

        <rect x="80" y="48" width="484" height="264" rx="22" fill="url(#biBezelGrad)" stroke="#334155" stroke-width="2"/>
        <rect x="89" y="57" width="466" height="246" rx="15" fill="#0d1118" stroke="#1e293b" stroke-width="1.5"/>
        <rect x="100" y="66" width="444" height="228" rx="8" fill="#1a120a"/>

        <g>
          <circle cx="58" cy="76" r="26" fill="url(#biLedHalo)" class="bi-led-halo" opacity="0.2"/>
          <circle cx="58" cy="76" r="8.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.6"/>
          <circle cx="58" cy="76" r="5.5" fill="#334155" class="bi-led-core"/>
          <circle cx="56" cy="74" r="1.8" fill="#ffffff" opacity="0.8"/>
        </g>

        <circle cx="702" cy="182" r="102" fill="url(#biDpadWell)" stroke="#aeb9c9" stroke-width="2"/>
        <circle cx="702" cy="182" r="95" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.4"/>
        <g>
          <g class="bi-dpad-arm" data-dpad="up">
            <path d="M674 96 h56 a12 12 0 0 1 12 12 v34 h-80 v-34 a12 12 0 0 1 12 -12 z" fill="url(#biBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
            <polygon points="702,110 692,126 712,126" fill="#ff8200"/>
          </g>
          <g class="bi-dpad-arm" data-dpad="down">
            <path d="M662 222 h80 v34 a12 12 0 0 1 -12 12 h-56 a12 12 0 0 1 -12 -12 z" fill="url(#biBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
            <polygon points="702,254 692,238 712,238" fill="#ff8200"/>
          </g>
          <g class="bi-dpad-arm" data-dpad="left">
            <path d="M616 154 a12 12 0 0 1 12 -12 h34 v80 h-34 a12 12 0 0 1 -12 -12 z" fill="url(#biBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
            <polygon points="630,182 646,172 646,192" fill="#ff8200"/>
          </g>
          <g class="bi-dpad-arm" data-dpad="right">
            <path d="M742 142 h34 a12 12 0 0 1 12 12 v56 a12 12 0 0 1 -12 12 h-34 z" fill="url(#biBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
            <polygon points="774,182 758,172 758,192" fill="#ff8200"/>
          </g>
        </g>

        <g class="bi-dpad-arm" data-dpad="ok">
          <circle cx="702" cy="182" r="39" fill="url(#biOrangeRing)"/>
          <circle cx="702" cy="182" r="31" fill="url(#biBtnGrad)" stroke="#f8fafc" stroke-width="1.5"/>
          <circle cx="702" cy="182" r="10" fill="none" stroke="#ff8200" stroke-width="2.6" class="bi-ok-ring"/>
        </g>

        <g>
          <circle cx="792" cy="306" r="34" fill="url(#biDpadWell)" stroke="#b5c0cf" stroke-width="1.8"/>
          <circle cx="792" cy="306" r="27" fill="url(#biBtnGrad)" stroke="#ffffff" stroke-width="1.4"/>
          <path d="M783 301 h14 a7 7 0 0 1 0 14 h-11" stroke="#ff8200" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          <polyline points="788,295 781,301 788,307" stroke="#ff8200" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </g>

        <g fill="url(#biGoldPin)" opacity="0.88">
          <rect x="846" y="156" width="6" height="16" rx="2"/>
          <rect x="846" y="187" width="6" height="16" rx="2"/>
          <rect x="846" y="218" width="6" height="16" rx="2"/>
        </g>
      </svg>
    `;
  }

  // =========================================================================
  // 4. TŁO HEX / PAKIETÓW (60 FPS) + WIDMO FFT + 5-FAZOWY EKRAN LCD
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

      const count = Math.min(36, Math.max(12, Math.floor(w / 44)));
      cols = Array.from({ length: count }, (_, i) => ({
        x: (i + 0.5) * (w / count) + (Math.random() - 0.5) * 14,
        y: Math.random() * h,
        spd: 0.48 + Math.random() * 0.92,
        alpha: 0.08 + Math.random() * 0.16,
        tok: HEX[Math.floor(Math.random() * HEX.length)],
        cyan: Math.random() < 0.34
      }));
    }

    resize();
    window.addEventListener('resize', resize);

    function drawFrame(bassBoost = 0) {
      ctx.clearRect(0, 0, w, h);
      ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
      const spdMult = 1 + bassBoost * 1.4;
      for (const c of cols) {
        c.y += c.spd * spdMult;
        if (c.y > h + 20) {
          c.y = -18;
          c.tok = HEX[Math.floor(Math.random() * HEX.length)];
        }
        const a = Math.min(0.45, c.alpha + bassBoost * 0.14);
        ctx.fillStyle = c.cyan
          ? `rgba(56, 189, 248, ${a})`
          : `rgba(255, 130, 0, ${a})`;
        ctx.fillText(c.tok, c.x, c.y);
      }
    }

    return {
      drawFrame,
      destroy: () => window.removeEventListener('resize', resize)
    };
  }

  function renderFftOscilloscope(canvas, elapsedMs, levels, isReady) {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width || 440));
    const h = Math.max(32, Math.round(rect.height || 52));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Subtelna siatka analizatora
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const barCount = 32;
    const gap = 3;
    const barW = Math.max(3, (w - gap * (barCount + 1)) / barCount);

    // 1. Słupki widma FFT (realne z Web Audio lub proceduralne przy ciszy)
    for (let i = 0; i < barCount; i++) {
      let norm = 0;
      if (levels && levels.active && levels.freq) {
        const bin = Math.min(levels.freq.length - 1, Math.floor(i * 2.1));
        norm = levels.freq[bin] / 255;
      } else {
        const wave = 0.22 + 0.52 * Math.abs(Math.sin(elapsedMs * 0.0055 + i * 0.42)) * Math.sin(((i + 0.5) / barCount) * Math.PI);
        norm = isReady ? wave * 0.45 : wave;
      }

      const bh = Math.max(3, Math.round(norm * (h - 8)));
      const x = gap + i * (barW + gap);
      const y = h - bh - 2;
      ctx.fillStyle = isReady
        ? `rgba(34, 197, 94, ${0.28 + norm * 0.45})`
        : (i % 4 === 0 ? `rgba(56, 189, 248, ${0.28 + norm * 0.48})` : `rgba(255, 130, 0, ${0.22 + norm * 0.46})`);
      ctx.fillRect(x, y, barW, bh);
    }

    // 2. Linia fali (realna z AnalyserNode albo podwójna fala HID/RF)
    ctx.strokeStyle = isReady ? '#4ade80' : '#ff9a2e';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    if (levels && levels.active && levels.wave) {
      const len = levels.wave.length;
      for (let i = 0; i < len; i += 2) {
        const x = (i / (len - 1)) * w;
        const v = (levels.wave[i] - 128) / 128;
        const y = h / 2 + v * (h * 0.46);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else {
      const t = elapsedMs * 0.0068;
      const amp = isReady ? h * 0.14 : h * 0.34;
      for (let x = 0; x <= w; x += 3) {
        const env = Math.sin((x / w) * Math.PI);
        const y = h / 2 + (Math.sin(x * 0.045 + t) * 0.65 + Math.sin(x * 0.11 - t * 1.7) * 0.35) * amp * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    ctx.restore();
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
        if (grid[r][c] === '1') {
          ctx.fillRect(sx + c * cell, sy + r * cell, cell, cell);
        }
      }
    }
  }

  function renderIntroLcdFrame(canvas, elapsedMs, totalMs, pct, activeModule, tel, levels) {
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

    const ratio = elapsedMs / Math.max(1, totalMs);
    const powerOn = Math.min(1, elapsedMs / 400);
    const flicker = elapsedMs < 350 ? (Math.sin(elapsedMs * 0.09) > -0.35 ? powerOn : 0.22) : 1;

    ctx.fillStyle = '#140c04';
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    // Pozioma linia zapłonu CRT w pierwszych 220 ms
    if (elapsedMs < 220) {
      const lineW = Math.round((elapsedMs / 220) * LCD_W);
      ctx.fillStyle = '#ffbe5c';
      ctx.fillRect((LCD_W - lineW) / 2, LCD_H / 2 - 4, lineW, 8);
      ctx.restore();
      return;
    }

    ctx.globalAlpha = Math.max(0.1, flicker);
    const bg = ctx.createRadialGradient(LCD_W * 0.5, LCD_H * 0.45, 22, LCD_W * 0.5, LCD_H * 0.5, LCD_W * 0.72);
    bg.addColorStop(0, '#ffa828');
    bg.addColorStop(0.65, '#ff8b08');
    bg.addColorStop(1, '#e66c00');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    // Mikro-siatka STN 128×64
    ctx.fillStyle = 'rgba(26, 13, 0, 0.05)';
    for (let x = 0; x < LCD_W; x += 4) ctx.fillRect(x, 0, 1, LCD_H);
    for (let y = 0; y < LCD_H; y += 4) ctx.fillRect(0, y, LCD_W, 1);

    const dark = '#1a0d00';
    const bass = levels && levels.active ? levels.bass : 0;

    if (ratio < 0.14) {
      // FAZA 1: Bootloader & POST
      drawBitmap(ctx, PIX_EMBLEM, 212, 34, 5.5, dark);
      ctx.fillStyle = dark;
      ctx.font = '700 24px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MECEPY · BADUSB v3.0', LCD_W * 0.5, 128);

      ctx.font = '600 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('VIRTUAL FLIPPER OS + HID BOOT', LCD_W * 0.5, 162);

      const scanX = ((elapsedMs * 0.54) % (LCD_W - 80)) + 40;
      ctx.fillRect(40, 200, LCD_W - 80, 4);
      ctx.fillRect(scanX - 28, 194, 56, 16);
      ctx.textAlign = 'left';
    } else if (ratio < 0.34) {
      // FAZA 2: Skanowanie sprzętu i hosta
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('HOST FINGERPRINTING', 14, 20);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(pct)}%`, LCD_W - 14, 20);
      ctx.textAlign = 'left';

      ctx.fillStyle = dark;
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`OS:   ${tel.os.toUpperCase()} (${tel.browser.toUpperCase()})`, 20, 70);
      ctx.fillText(`DISP: ${tel.screenRes} @${tel.dpr}x ${tel.colorDepth}`, 20, 102);
      ctx.fillText(`CPU:  ${tel.coresLabel} | RAM: ${tel.ramLabel}`, 20, 134);
      ctx.fillText(`GPU:  ${tel.gpu.slice(0, 26)}`, 20, 166);
      ctx.fillText(`USB:  WEB SERIAL ${tel.serialLabel} | ${tel.netType}`, 20, 198);

      ctx.strokeStyle = dark;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(20, 220, LCD_W - 40, 18);
      ctx.fillRect(24, 224, Math.round(((LCD_W - 48) * pct) / 100), 10);
    } else if (ratio < 0.50) {
      // FAZA 3: Kalibracja USB-C + Radio BLE + Audio DSP
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('CALIBRATING RF / AUDIO DSP', 14, 20);
      ctx.textAlign = 'right';
      ctx.fillText('433/2.4G', LCD_W - 14, 20);
      ctx.textAlign = 'left';

      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 54, LCD_W - 36, 108);
      ctx.fillStyle = dark;
      const amp = 26 + bass * 18;
      for (let x = 26; x < LCD_W - 26; x += 8) {
        const yOff = Math.round(Math.sin(x * 0.055 + elapsedMs * 0.012) * amp);
        ctx.fillRect(x, 106 + yOff, 5, 5);
      }

      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`ACTIVE: ${activeModule}`, 20, 188);
      ctx.strokeRect(18, 208, LCD_W - 36, 24);
      ctx.fillRect(23, 213, Math.round(((LCD_W - 46) * pct) / 100), 14);
    } else if (ratio < 0.90) {
      // FAZA 4: Kompilacja modułów v3.0
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('BADKB · COMPILING v3.0', 14, 20);

      const hexAddr = '0x' + Math.floor(0x0300 + pct * 84.2).toString(16).toUpperCase().padStart(4, '0');
      ctx.textAlign = 'right';
      ctx.fillText(hexAddr, LCD_W - 14, 20);
      ctx.textAlign = 'left';

      ctx.fillStyle = dark;
      ctx.font = '700 20px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('LOADING MODULE:', 18, 66);

      ctx.fillStyle = dark;
      ctx.fillRect(18, 88, LCD_W - 36, 42);
      ctx.fillStyle = '#ffa424';
      ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`> ${activeModule}`, 28, 110);

      // 16 słupków FFT zsynchronizowanych z muzyką
      ctx.fillStyle = dark;
      for (let i = 0; i < 16; i++) {
        let wave = 0.2 + 0.8 * Math.abs(Math.sin(elapsedMs * 0.009 + i * 0.62));
        if (levels && levels.active && levels.freq) {
          wave = Math.max(0.16, levels.freq[Math.min(levels.freq.length - 1, i * 4)] / 255);
        }
        const bh = Math.round(wave * 26);
        ctx.fillRect(18 + i * 30, 170 - bh, 20, bh);
      }

      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 184, LCD_W - 36, 26);
      ctx.fillStyle = dark;
      ctx.fillRect(23, 189, Math.round(((LCD_W - 46) * pct) / 100), 16);

      ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('30 BLOCKS · FLIPPER OS · 40ms', 18, 232);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(pct)}%`, LCD_W - 18, 232);
      ctx.textAlign = 'left';
    } else {
      // FAZA 5: SYSTEM READY
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('MECEPY · BADUSB v3.0', 14, 20);
      ctx.textAlign = 'right';
      ctx.fillText('100%', LCD_W - 14, 20);
      ctx.textAlign = 'left';

      ctx.fillStyle = dark;
      ctx.fillRect(24, 62, LCD_W - 48, 72);
      ctx.fillStyle = '#ffa828';
      ctx.font = '700 31px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SYSTEM READY', LCD_W * 0.5, 100);

      ctx.fillStyle = dark;
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('BY MECEPY STUDIO · /ext/badusb/', LCD_W * 0.5, 170);
      ctx.fillText(`${tel.os.toUpperCase()} · ${tel.browser.toUpperCase()} · ${tel.formFactor}`, LCD_W * 0.5, 206);
      ctx.textAlign = 'left';
    }

    // Szklany refleks LCD
    const sheen = ctx.createLinearGradient(0, 0, LCD_W * 0.65, LCD_H * 0.75);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
    sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
    sheen.addColorStop(0.46, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    ctx.restore();
  }

  // =========================================================================
  // 5. EFEKT DEKODOWANIA TYTUŁU (TEXT SCRAMBLE)
  // =========================================================================
  function scrambleReveal(el, finalText, durationMs = 880) {
    if (!el) return;
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*_';
    const start = performance.now();

    function step(now) {
      const p = Math.min(1, (now - start) / durationMs);
      const locked = Math.floor(p * finalText.length);
      let out = '';
      for (let i = 0; i < finalText.length; i++) {
        const ch = finalText[i];
        if (ch === ' ' || ch === '/' || i < locked) out += ch;
        else out += chars[Math.floor(Math.random() * chars.length)];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = finalText;
    }

    requestAnimationFrame(step);
  }

  // =========================================================================
  // 6. DYNAMICZNA OŚ CZASU v3.0 (15 ZDARZEŃ Z SYNCHRONIZACJĄ AUDIO I TYPEWRITER)
  // =========================================================================
  function buildTimeline(totalDurationMs, tel) {
    const atPct = (p) => Math.round(totalDurationMs * p);
    const serialTag = tel.serialOk
      ? '<span class="bi-ok">[WEB SERIAL OK]</span>'
      : '<span class="bi-warn">[TRYB EKSPORT .TXT]</span>';

    return [
      {
        at: atPct(0.02),
        phase: 'Podłączanie Flipper Zero przez port USB-C...',
        module: 'USB-C HID',
        led: '#f59e0b',
        dpad: 'ok',
        sfx: 'plug',
        action: 'plug',
        typeCmd: 'loader open BadKB --studio v3.0 --audio-dsp'
      },
      {
        at: atPct(0.09),
        phase: `Wykrywanie hosta: ${tel.os} / ${tel.browser}...`,
        module: `${tel.os.toUpperCase()} HOST`,
        led: '#ff8200',
        dpad: 'right',
        sfx: 'beep',
        action: 'brand',
        telIds: [0],
        lineHtml: `<span class="bi-tag-t">[HOST]</span><span class="bi-cmd">${escHtml(tel.os)}</span> <span class="bi-dim">/ ${escHtml(tel.browser)} · ${escHtml(tel.formFactor)}</span>`
      },
      {
        at: atPct(0.16),
        phase: `Skanowanie wyświetlacza (${tel.screenRes} @${tel.dpr}x) i CPU...`,
        module: `DISP ${tel.screenRes}`,
        led: '#38bdf8',
        dpad: 'down',
        sfx: 'dpad',
        action: 'laser',
        telIds: [1, 2],
        lineHtml: `<span class="bi-tag-t">[SYS]</span><span class="bi-cmd">${escHtml(tel.screenRes)} @${tel.dpr}x</span> <span class="bi-dim">· CPU: ${escHtml(tel.coresLabel)} · RAM: ${escHtml(tel.ramLabel)}</span>`
      },
      {
        at: atPct(0.23),
        phase: `Odczyt GPU (${tel.gpu}) i strefy ${tel.tz}...`,
        module: 'GPU / TELEMETRY',
        led: '#ff8200',
        dpad: 'right',
        sfx: 'dpad',
        telIds: [3],
        lineHtml: `<span class="bi-tag-t">[GPU]</span><span class="bi-cmd">${escHtml(tel.gpu)}</span> <span class="bi-dim">· ${escHtml(tel.colorDepth)} · ${escHtml(tel.lang)}</span>`
      },
      {
        at: atPct(0.30),
        phase: 'Sprawdzanie Web Serial API i parametrów sieci...',
        module: tel.serialOk ? 'WEB SERIAL OK' : 'OFFLINE EXPORT',
        led: '#38bdf8',
        dpad: 'ok',
        sfx: 'mod0',
        telIds: [4, 5],
        action: 'bp-hud',
        lineHtml: `<span class="bi-tag-h">[IO]</span><span class="bi-dim">Sieć ${escHtml(tel.netType)} · USB CDC</span> ${serialTag}`
      },
      {
        at: atPct(0.37),
        phase: 'Kalibracja radia Sub-GHz / BLE oraz syntezatora audio...',
        module: 'RF + AUDIO DSP',
        led: '#38bdf8',
        dpad: 'up',
        sfx: 'dpad',
        action: 'rf-on',
        typeCmd: 'bt hid calibrate --profile BadKB --fft-sync'
      },
      {
        at: atPct(0.45),
        phase: 'Montowanie katalogu /ext/badusb/ i generatora QR/Share...',
        module: 'badusb-narzedzia.js',
        led: '#ff8200',
        dpad: 'down',
        sfx: 'mod1',
        chip: { idx: 0, state: 'active' },
        lineHtml: '<span class="bi-tag-a">[AUDIO]</span><span class="bi-cmd">badusb-audio.js</span> + <span class="bi-cmd">badusb-narzedzia.js</span> <span class="bi-dim">→ FFT, QR, Tooltips</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.53),
        phase: 'Kompilowanie grafiki HiDPI i Virtual Flipper OS...',
        module: 'badusb-flipper-os.js',
        led: '#38bdf8',
        dpad: 'right',
        sfx: 'mod2',
        chip: { idx: 0, state: 'done' },
        chip2: { idx: 1, state: 'active' },
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-grafika.js</span> + <span class="bi-cmd">badusb-flipper-os.js</span> <span class="bi-dim">→ Interaktywny OS</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.61),
        phase: 'Ładowanie 12 Smart Blocks, 18 bloków HID i opisów...',
        module: 'badusb-dane.js',
        led: '#ff8200',
        dpad: 'down',
        sfx: 'mod3',
        action: 'bp-col1',
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-dane.js</span> <span class="bi-dim">→ 30 bloków + Karty pomocy (40 ms)</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.69),
        phase: 'Uruchamianie kompilatora, zmiennych {{VAR}} i audytora CRC...',
        module: 'badusb-silnik.js',
        led: '#38bdf8',
        dpad: 'ok',
        sfx: 'mod4',
        chip: { idx: 1, state: 'done' },
        chip2: { idx: 2, state: 'active' },
        action: 'bp-col2',
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-silnik.js</span> <span class="bi-dim">→ Zmienne + Multi-OS + Znak wodny CRC</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.77),
        phase: 'Inicjalizacja mostu USB Web Serial (bateria + microSD)...',
        module: 'badusb-serial.js',
        led: '#ff8200',
        dpad: 'left',
        sfx: 'mod5',
        chip: { idx: 2, state: 'done' },
        chip2: { idx: 3, state: 'active' },
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-serial.js</span> <span class="bi-dim">→ Quick Flash + power/storage info</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.84),
        phase: 'Składanie edytora, trybu mobilnego i motywów MECEPY...',
        module: 'badusb-ui.js',
        led: '#38bdf8',
        dpad: 'ok',
        sfx: 'dpad',
        chip: { idx: 3, state: 'done' },
        action: 'bp-col3',
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-ui.js</span> <span class="bi-dim">→ Edytor v3.0 + Mobile + 208 Motywów</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.915),
        phase: 'Gotowe — otwieranie MECEPY BadUSB / BadKB Studio v3.0...',
        module: 'READY',
        led: '#22c55e',
        dpad: 'ok',
        sfx: 'ready',
        action: 'ready',
        lineHtml: '<span class="bi-ok">[READY]</span> <span class="bi-cmd">System gotowy · by Mecepy Studio · Otwieram interfejs...</span>'
      }
    ];
  }

  // =========================================================================
  // 7. URUCHAMIANIE I CZYSZCZENIE ANIMACJI STARTOWEJ
  // =========================================================================
  function runIntro() {
    if (typeof activeCleanup === 'function') {
      activeCleanup(true);
    }

    injectStyles();

    const old = document.getElementById(OVERLAY_ID);
    if (old) old.remove();

    const tel = collectDeviceTelemetry();
    const totalDurationMs = Math.round(MIN_DURATION_MS + Math.random() * (MAX_DURATION_MS - MIN_DURATION_MS));
    const timeline = buildTimeline(totalDurationMs, tel);

    document.documentElement.classList.add('bu-intro-lock');
    document.documentElement.classList.remove('bu-intro-reveal');

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = 'bi-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Ekran startowy MECEPY BadUSB Studio v3.0');

    overlay.innerHTML = `
      <canvas class="bi-bg-canvas" id="biBgCanvas" aria-hidden="true"></canvas>
      <div class="bi-grid-bg" aria-hidden="true"></div>
      <div class="bi-scanlines" aria-hidden="true"></div>
      <div class="bi-crt-flash" id="biCrtFlash" aria-hidden="true"></div>

      <div class="bi-topbar">
        <div class="bi-top-left">
          <span class="bi-pulse-dot" aria-hidden="true"></span>
          <span class="bi-top-tag">MECEPY // BOOT v3.0</span>
          <span class="bi-top-host">${escHtml(tel.os)} · ${escHtml(tel.browser)} · ${escHtml(tel.screenRes)} · ${escHtml(tel.tz)}</span>
        </div>
        <div class="bi-top-right">
          <span class="bi-pill bi-pill-fps" id="biFpsPill">60 FPS</span>
          <span class="bi-pill" id="biTimerPill">0.0s / ${(totalDurationMs / 1000).toFixed(1)}s</span>
          <button type="button" class="bi-ctrl-btn" id="biAudioBtn" title="Włącz lub wycisz muzykę i dźwięki intro">
            <svg viewBox="0 0 24 24" id="biAudioIco"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/></svg>
            <span id="biAudioLbl">Dźwięk</span>
          </button>
          <button type="button" class="bi-ctrl-btn" id="biSkipBtn">
            <span>Pomiń</span>
            <kbd>ESC</kbd>
          </button>
        </div>
      </div>

      <div class="bi-stage">
        <!-- LEWA KOLUMNA: FLIPPER ZERO 3D + LASER + OSCYLOSKOP FFT + NAZWA -->
        <div class="bi-left">
          <div class="bi-device-wrap" id="biDeviceWrap">
            <div class="bi-laser-sweep" aria-hidden="true"></div>
            ${buildIntroFlipperSvg()}
            <canvas class="bi-lcd" id="biLcdCanvas"></canvas>
          </div>

          <div class="bi-osc-box">
            <div class="bi-osc-head">
              <span id="biOscTitle">Analizator FFT / HID · RF</span>
              <strong id="biOscStats">0.0 kB/s · SYNC</strong>
            </div>
            <canvas class="bi-osc-canvas" id="biOscCanvas"></canvas>
          </div>

          <div class="bi-brand-block">
            <span class="bi-kicker" id="biKicker">BY MECEPY STUDIO · FLIPPER ZERO v3.0</span>
            <h1 class="bi-title" id="biTitle">BADUSB / BADKB</h1>
            <p class="bi-sub" id="biSub">Virtual Flipper OS · 30 bloków · Rich Tooltips · Web Serial USB · QR/CRC</p>

            <div class="bi-chips" id="biChips">
              <div class="bi-chip" data-chip="0"><span class="bi-chip-led"></span><span>Audio FFT &amp; QR</span></div>
              <div class="bi-chip" data-chip="1"><span class="bi-chip-led"></span><span>Virtual Flipper OS</span></div>
              <div class="bi-chip" data-chip="2"><span class="bi-chip-led"></span><span>30 Bloków &amp; CRC</span></div>
              <div class="bi-chip" data-chip="3"><span class="bi-chip-led"></span><span>USB Serial &amp; UI</span></div>
            </div>
          </div>
        </div>

        <!-- ŚRODEK: DWUKIERUNKOWA SZYNA DANYCH -->
        <div class="bi-bus" aria-hidden="true">
          <svg viewBox="0 0 58 42">
            <line x1="2" y1="10" x2="56" y2="10" stroke="rgba(255,130,0,0.28)" stroke-width="1.6" stroke-dasharray="4 4"/>
            <line x1="2" y1="21" x2="56" y2="21" stroke="rgba(56,189,248,0.25)" stroke-width="1.6" stroke-dasharray="4 4"/>
            <line x1="2" y1="32" x2="56" y2="32" stroke="rgba(34,197,94,0.24)" stroke-width="1.4" stroke-dasharray="3 4"/>
            <rect class="bi-bus-pkt" x="2" y="7.5" width="11" height="5" rx="2.5" fill="#ff8200"/>
            <rect class="bi-bus-pkt-2" x="2" y="18.5" width="11" height="5" rx="2.5" fill="#38bdf8"/>
            <rect class="bi-bus-pkt-3" x="2" y="29.5" width="9" height="4.5" rx="2.2" fill="#22c55e"/>
          </svg>
        </div>

        <!-- PRAWA KOLUMNA: TERMINAL FLIPPER CLI + TELEMETRIA + MAKIETA -->
        <div class="bi-terminal">
          <div class="bi-term-head">
            <span class="bi-term-title">
              <svg viewBox="0 0 24 24"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
              <span>flipper@mecepy — /ext/badusb/</span>
            </span>
            <span class="bi-term-leds">
              <span class="bi-crc-tag" id="biCrcTag">CRC:811C9DC5</span>
              <span class="bi-tx-bytes" id="biTxBytes">0.0 kB</span>
              <span class="bi-tx-led is-tx" id="biLedTx"><i></i>TX</span>
              <span class="bi-tx-led" id="biLedOk"><i></i>RDY</span>
            </span>
          </div>

          <div class="bi-telemetry-strip" aria-label="Wykryte parametry urządzenia">
            <div class="bi-tel-cell" data-tel="0">
              <span>System / Host</span>
              <strong>${escHtml(tel.os)} · ${escHtml(tel.browser)}</strong>
            </div>
            <div class="bi-tel-cell" data-tel="1">
              <span>Ekran / DPR</span>
              <strong>${escHtml(tel.screenRes)} @${tel.dpr}x</strong>
            </div>
            <div class="bi-tel-cell" data-tel="2">
              <span>CPU / RAM</span>
              <strong>${escHtml(tel.coresLabel)} · ${escHtml(tel.ramLabel)}</strong>
            </div>
            <div class="bi-tel-cell" data-tel="3">
              <span>GPU / Render</span>
              <strong>${escHtml(tel.gpu)}</strong>
            </div>
            <div class="bi-tel-cell" data-tel="4">
              <span>Zasilanie / Sieć</span>
              <strong id="biTelPower">${escHtml(tel.batteryLabel)} · ${escHtml(tel.netType)}</strong>
            </div>
            <div class="bi-tel-cell" data-tel="5">
              <span>Web Serial USB</span>
              <strong class="${tel.serialOk ? 'is-ok' : 'is-warn'}">${tel.serialOk ? 'DOSTĘPNY' : 'TYLKO .TXT'}</strong>
            </div>
          </div>

          <div class="bi-term-body" id="biTermBody">
            <div class="bi-term-line"><span class="bi-dim">MECEPY BadUSB CLI v3.0 — Rozruch środowiska i odczyt hosta...</span></div>
          </div>

          <div class="bi-blueprint">
            <div class="bi-bp-head">
              <span>Budowanie układu strony</span>
              <strong id="biBpStatus">OCZEKIWANIE</strong>
            </div>
            <div class="bi-bp-wireframe">
              <div class="bi-bp-hud" id="biBpHud"></div>
              <div class="bi-bp-cols">
                <div class="bi-bp-col is-orange" id="biBpCol1">
                  <span class="bi-bp-bar" style="width:72%;"></span>
                  <span class="bi-bp-bar" style="width:94%;"></span>
                  <span class="bi-bp-bar" style="width:58%;"></span>
                </div>
                <div class="bi-bp-col" id="biBpCol2">
                  <span class="bi-bp-bar" style="width:88%;"></span>
                  <span class="bi-bp-bar" style="width:100%;"></span>
                  <span class="bi-bp-bar" style="width:76%;"></span>
                </div>
                <div class="bi-bp-col is-green" id="biBpCol3">
                  <span class="bi-bp-bar" style="width:100%;height:14px;"></span>
                  <span class="bi-bp-bar" style="width:82%;"></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="bi-bottom">
        <div class="bi-prog-meta">
          <span id="biPhaseLabel">Uruchamianie Flipper Zero...</span>
          <strong id="biPctLabel">0%</strong>
        </div>
        <div class="bi-prog-track">
          <div class="bi-prog-fill" id="biProgFill"></div>
        </div>
      </div>
    `;

    document.body.insertBefore(overlay, document.body.firstChild);

    // Asynchroniczny odczyt baterii (jeśli przeglądarka udostępnia)
    const telPowerEl = overlay.querySelector('#biTelPower');
    if (typeof navigator.getBattery === 'function') {
      navigator.getBattery().then((bat) => {
        if (!bat || !telPowerEl) return;
        const pctBat = Math.round((bat.level || 0) * 100);
        tel.batteryLabel = `${pctBat}%${bat.charging ? ' CHG' : ''}`;
        telPowerEl.textContent = `${tel.batteryLabel} · ${tel.netType}`;
      }).catch(() => {});
    }

    // Referencje
    const bgCanvas   = overlay.querySelector('#biBgCanvas');
    const crtFlash   = overlay.querySelector('#biCrtFlash');
    const oscCanvas  = overlay.querySelector('#biOscCanvas');
    const oscTitle   = overlay.querySelector('#biOscTitle');
    const oscStats   = overlay.querySelector('#biOscStats');
    const fpsPill    = overlay.querySelector('#biFpsPill');
    const timerPill  = overlay.querySelector('#biTimerPill');
    const audioBtn   = overlay.querySelector('#biAudioBtn');
    const audioLbl   = overlay.querySelector('#biAudioLbl');
    const audioIco   = overlay.querySelector('#biAudioIco');
    const crcTag     = overlay.querySelector('#biCrcTag');
    const txBytesEl  = overlay.querySelector('#biTxBytes');
    const deviceWrap = overlay.querySelector('#biDeviceWrap');
    const lcdCanvas  = overlay.querySelector('#biLcdCanvas');
    const ledCore    = overlay.querySelector('.bi-led-core');
    const ledHalo    = overlay.querySelector('.bi-led-halo');
    const ledStops   = overlay.querySelectorAll('.bi-led-s0, .bi-led-s1, .bi-led-s2');
    const okRing     = overlay.querySelector('.bi-ok-ring');
    const kickerEl   = overlay.querySelector('#biKicker');
    const titleEl    = overlay.querySelector('#biTitle');
    const subEl      = overlay.querySelector('#biSub');
    const termBody   = overlay.querySelector('#biTermBody');
    const ledTxEl    = overlay.querySelector('#biLedTx');
    const ledOkEl    = overlay.querySelector('#biLedOk');
    const bpStatus   = overlay.querySelector('#biBpStatus');
    const bpHud      = overlay.querySelector('#biBpHud');
    const bpCol1     = overlay.querySelector('#biBpCol1');
    const bpCol2     = overlay.querySelector('#biBpCol2');
    const bpCol3     = overlay.querySelector('#biBpCol3');
    const phaseLabel = overlay.querySelector('#biPhaseLabel');
    const pctLabel   = overlay.querySelector('#biPctLabel');
    const progFill   = overlay.querySelector('#biProgFill');
    const skipBtn    = overlay.querySelector('#biSkipBtn');

    const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const bgFx = reducedMotion ? { drawFrame: () => {}, destroy: () => {} } : initBgHexCanvas(bgCanvas);

    let finished = false;
    let rafId = null;
    const timers = [];
    const startTs = performance.now();
    let activeModule = 'USB-C HID';
    let isReadyPhase = false;
    let runningHash = 0x811c9dc5;
    let trackStarted = false;

    // 3D Tilt (płynne tłumienie lerp)
    let tiltTargetX = 0;
    let tiltTargetY = 0;
    let tiltCurX = 0;
    let tiltCurY = 0;

    // Live FPS
    let fpsFrames = 0;
    let fpsLastTs = startTs;

    function triggerCrtFlash(ms = 240) {
      if (!crtFlash || reducedMotion) return;
      crtFlash.classList.add('is-flash');
      timers.push(setTimeout(() => crtFlash.classList.remove('is-flash'), ms));
    }

    // --- SYNCHRONIZACJA AUDIO (Autoplay + przycisk Włącz dźwięk / Wycisz) ---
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
      const remaining = Math.max(1500, totalDurationMs - (performance.now() - startTs));
      if (!trackStarted) {
        const ok = await aud.startIntroTrack(remaining);
        if (ok) {
          trackStarted = true;
          aud.playBootBeep();
        }
      } else if (!aud.isUnlocked()) {
        await aud.unlock();
      }
      syncAudioButton();
      return aud.isUnlocked();
    }

    const audioUnsub = A() ? A().onChange(syncAudioButton) : () => {};

    // Próba automatycznego startu ścieżki (działa od razu przy Replay lub gdy przeglądarka pozwala)
    ensureIntroMusicRunning();
    syncAudioButton();

    // Kliknięcie dowolnego neutralnego miejsca w intro odblokowuje dźwięk (jeśli był zablokowany przez Autoplay)
    function onOverlayPointerUnlock(e) {
      if (e.target.closest('#biSkipBtn') || e.target.closest('#biAudioBtn')) return;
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

    function setFlipperLed(color, haloOpacity = 1) {
      if (ledCore) ledCore.setAttribute('fill', color);
      if (ledHalo) ledHalo.setAttribute('opacity', String(haloOpacity));
      ledStops.forEach((s) => s.setAttribute('stop-color', color));
      if (okRing) okRing.setAttribute('stroke', color === '#22c55e' ? '#22c55e' : '#ff8200');
    }

    function flashDpad(dir) {
      if (!dir) return;
      const el = overlay.querySelector(`[data-dpad="${dir}"]`);
      if (!el) return;
      el.classList.add('is-press');
      timers.push(setTimeout(() => el.classList.remove('is-press'), 240));
    }

    function setChipState(idx, st) {
      const el = overlay.querySelector(`[data-chip="${idx}"]`);
      if (!el) return;
      el.classList.remove('is-active', 'is-done');
      if (st === 'active') el.classList.add('is-active');
      else if (st === 'done') el.classList.add('is-done');
    }

    function appendTerminalLine(ms, html) {
      if (!termBody) return;
      const prevCursor = termBody.querySelector('.bi-cursor');
      if (prevCursor) prevCursor.remove();

      const div = document.createElement('div');
      div.className = 'bi-term-line';
      const sec = (ms / 1000).toFixed(2).padStart(5, '0');
      div.innerHTML = `<span class="bi-ts">[${sec}s]</span>${html}<span class="bi-cursor"></span>`;
      termBody.appendChild(div);
      termBody.scrollTop = termBody.scrollHeight;
    }

    function appendTypewriterCmd(ms, cmdText) {
      if (!termBody) return;
      const prevCursor = termBody.querySelector('.bi-cursor');
      if (prevCursor) prevCursor.remove();

      const div = document.createElement('div');
      div.className = 'bi-term-line';
      const sec = (ms / 1000).toFixed(2).padStart(5, '0');
      div.innerHTML = `<span class="bi-ts">[${sec}s]</span><span class="bi-prmt">&gt;:</span><span class="bi-cmd"></span><span class="bi-cursor"></span>`;
      termBody.appendChild(div);
      termBody.scrollTop = termBody.scrollHeight;

      const cmdSpan = div.querySelector('.bi-cmd');
      let pos = 0;
      const stepChar = () => {
        if (finished || !cmdSpan) return;
        pos += 2;
        cmdSpan.textContent = cmdText.slice(0, pos);
        const aud = A();
        if (aud) aud.playTypeTick();
        if (pos < cmdText.length) {
          timers.push(setTimeout(stepChar, 24));
        }
      };
      stepChar();
    }

    // Harmonogram zdarzeń z synchronizacją SFX
    timeline.forEach((ev) => {
      const id = setTimeout(() => {
        if (finished) return;
        activeModule = ev.module;
        runningHash = hashChunkHex(runningHash, ev.module);
        if (crcTag) crcTag.textContent = `CRC:${runningHash.toString(16).toUpperCase().padStart(8, '0')}`;

        if (phaseLabel) phaseLabel.textContent = ev.phase;
        if (ev.led) setFlipperLed(ev.led, 1);
        if (ev.dpad) flashDpad(ev.dpad);
        if (ev.chip) setChipState(ev.chip.idx, ev.chip.state);
        if (ev.chip2) setChipState(ev.chip2.idx, ev.chip2.state);
        if (Array.isArray(ev.telIds)) {
          ev.telIds.forEach((tIdx) => {
            const cel = overlay.querySelector(`[data-tel="${tIdx}"]`);
            if (cel) cel.classList.add('is-live');
          });
        }

        // Dźwięk SFX dla danego etapu
        const aud = A();
        if (aud && ev.sfx) {
          if (ev.sfx === 'plug') aud.playUsbPlug();
          else if (ev.sfx === 'beep') aud.playBootBeep();
          else if (ev.sfx === 'dpad') aud.playDpadClick();
          else if (ev.sfx === 'ready') {
            aud.stopIntroTrack(260);
            aud.playReadyDrop();
          } else if (ev.sfx.startsWith('mod')) {
            aud.playModuleOk(parseInt(ev.sfx.slice(3), 10) || 0);
          }
        }

        if (ev.typeCmd) appendTypewriterCmd(ev.at, ev.typeCmd);
        else if (ev.lineHtml) appendTerminalLine(ev.at, ev.lineHtml);

        if (ev.action === 'plug' && deviceWrap) {
          deviceWrap.classList.add('is-plugged');
          triggerCrtFlash(210);
        } else if (ev.action === 'brand') {
          if (kickerEl) kickerEl.classList.add('is-on');
          if (titleEl) {
            titleEl.classList.add('is-on');
            scrambleReveal(titleEl, 'BADUSB / BADKB', 900);
          }
          if (subEl) subEl.classList.add('is-on');
        } else if (ev.action === 'laser' && deviceWrap) {
          deviceWrap.classList.add('is-scanning');
        } else if (ev.action === 'rf-on' && deviceWrap) {
          deviceWrap.classList.add('is-rf-on');
        } else if (ev.action === 'bp-hud') {
          if (bpHud) bpHud.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'HUD + TELEMETRIA';
        } else if (ev.action === 'bp-col1') {
          if (bpCol1) bpCol1.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = '30 BLOKÓW + POMOC';
        } else if (ev.action === 'bp-col2') {
          if (bpCol2) bpCol2.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'EDYTOR + ZMIENNE';
        } else if (ev.action === 'bp-col3') {
          if (bpCol3) bpCol3.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'FLIPPER OS + USB';
        } else if (ev.action === 'ready') {
          isReadyPhase = true;
          triggerCrtFlash(260);
          if (ledTxEl) ledTxEl.classList.remove('is-tx');
          if (ledOkEl) ledOkEl.classList.add('is-ok');
          if (bpStatus) {
            bpStatus.textContent = 'GOTOWE 100%';
            bpStatus.style.color = '#22c55e';
          }
        }
      }, ev.at);
      timers.push(id);
    });

    // Interaktywny 3D tilt obudowy Flippera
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
      const pct = Math.min(100, (elapsed / (totalDurationMs * 0.915)) * 100);

      // Licznik FPS (aktualizowany co 450 ms)
      fpsFrames += 1;
      if (now - fpsLastTs >= 450) {
        const fps = Math.min(144, Math.max(15, Math.round((fpsFrames * 1000) / (now - fpsLastTs))));
        if (fpsPill) fpsPill.textContent = `${fps} FPS`;
        fpsFrames = 0;
        fpsLastTs = now;
      }

      const aud = A();
      const levels = aud ? aud.getAudioLevels() : { active: false, bass: 0, rms: 0, freq: null, wave: null };

      // 3D Tilt + lekkie unoszenie + poświata w rytm basu
      if (deviceWrap && !reducedMotion) {
        tiltCurX += (tiltTargetX - tiltCurX) * 0.08;
        tiltCurY += (tiltTargetY - tiltCurY) * 0.08;
        const bobY = Math.sin(elapsed * 0.0014) * 4.5;
        const bassScale = 1 + (levels.active ? levels.bass * 0.025 : 0);
        deviceWrap.style.transform = `translateY(${bobY.toFixed(2)}px) rotateX(${tiltCurX.toFixed(2)}deg) rotateY(${tiltCurY.toFixed(2)}deg) scale(${bassScale.toFixed(4)})`;
        if (levels.active && levels.bass > 0.15) {
          const glowPx = Math.round(32 + levels.bass * 42);
          const glowAlpha = (0.18 + levels.bass * 0.36).toFixed(2);
          deviceWrap.style.filter = `drop-shadow(0 24px 44px rgba(0,0,0,0.78)) drop-shadow(0 0 ${glowPx}px rgba(255,130,0,${glowAlpha}))`;
        }
      }

      if (progFill) progFill.style.width = `${pct.toFixed(1)}%`;
      if (pctLabel) pctLabel.textContent = `${Math.round(pct)}%`;
      if (timerPill) {
        timerPill.textContent = `${Math.min(elapsed / 1000, totalDurationMs / 1000).toFixed(1)}s / ${(totalDurationMs / 1000).toFixed(1)}s`;
      }
      if (txBytesEl) {
        txBytesEl.textContent = `${(pct * 1.94).toFixed(1)} kB`;
      }
      if (oscTitle) {
        oscTitle.textContent = levels.active ? 'Analizator Widma FFT (AUDIO LIVE)' : 'Analizator Sygnału HID / RF';
      }
      if (oscStats) {
        const rate = isReadyPhase ? 0.0 : (16.4 + Math.abs(Math.sin(elapsed * 0.004)) * 31.2 + (levels.bass || 0) * 18);
        oscStats.textContent = isReadyPhase ? 'LOCKED · 100% OK' : `${rate.toFixed(1)} kB/s · ${activeModule}`;
      }

      bgFx.drawFrame(levels.active ? levels.bass : 0);
      renderIntroLcdFrame(lcdCanvas, elapsed, totalDurationMs, pct, activeModule, tel, levels);
      renderFftOscilloscope(oscCanvas, elapsed, levels, isReadyPhase);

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
      if (aud) aud.stopIntroTrack(instant ? 0 : 320);

      document.documentElement.classList.remove('bu-intro-lock');

      if (instant) {
        overlay.remove();
        activeCleanup = null;
        return;
      }

      document.documentElement.classList.add('bu-intro-reveal');
      overlay.classList.add('is-leaving');

      setTimeout(() => {
        overlay.remove();
        activeCleanup = null;
      }, 660);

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
