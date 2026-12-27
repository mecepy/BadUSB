/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v2.1 — Kinowa Animacja Startowa (Boot & Build)
   Plik: badusb-intro.js (Losowy czas 8.2s–13.4s, tło HEX 60 FPS, oscyloskop
   HID/RF, animacja D-Pada i fal BLE, efekt dekodowania tytułu, rozszerzona
   telemetria urządzenia z GPU/baterią, 5 faz LCD 512×256×DPR, 0 emoji)
   Autor: Mecepy (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBIntro (metoda .replay())
   ========================================================================== */
(function () {
  'use strict';

  const STYLE_ID = 'bu-intro-styles';
  const OVERLAY_ID = 'buIntroOverlay';
  const MIN_DURATION_MS = 8200;
  const MAX_DURATION_MS = 13400;

  let activeCleanup = null;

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
    else if (/Chrome\//i.test(ua) || /CriOS/i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua)) browser = 'Safari';

    const scrW = (window.screen && window.screen.width) || window.innerWidth || 0;
    const scrH = (window.screen && window.screen.height) || window.innerHeight || 0;
    const vpW = window.innerWidth || scrW;
    const vpH = window.innerHeight || scrH;
    const dpr = Number((window.devicePixelRatio || 1).toFixed(2));
    const colorDepth = (window.screen && window.screen.colorDepth) ? `${window.screen.colorDepth}-bit` : '24-bit';

    const cores = Number(navigator.hardwareConcurrency) || 0;
    const ramGb = Number(navigator.deviceMemory) || 0;
    const touchPts = Number(navigator.maxTouchPoints) || 0;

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
      touchPts,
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

      /* Główna kurtyna intro */
      .bi-overlay {
        position: fixed;
        inset: 0;
        z-index: 99990;
        background:
          radial-gradient(ellipse 68% 52% at 22% 38%, rgba(255, 130, 0, 0.16), transparent 68%),
          radial-gradient(ellipse 56% 48% at 82% 62%, rgba(56, 189, 248, 0.11), transparent 66%),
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
        transition: opacity 0.62s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.62s cubic-bezier(0.22, 1, 0.36, 1),
                    filter 0.62s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-overlay.is-leaving {
        opacity: 0;
        transform: scale(1.03);
        filter: blur(8px);
        pointer-events: none;
      }

      .bi-bg-canvas {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 0;
        opacity: 0.55;
      }

      .bi-grid-bg {
        position: fixed;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(255, 130, 0, 0.045) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 130, 0, 0.045) 1px, transparent 1px);
        background-size: 38px 38px;
        mask-image: radial-gradient(ellipse 85% 80% at 50% 50%, #000 35%, transparent 100%);
        animation: biGridDrift 14s linear infinite;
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

      /* Górny pasek telemetrii */
      .bi-topbar {
        position: relative;
        z-index: 4;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        max-width: 1290px;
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
        gap: 10px;
        flex-shrink: 0;
      }

      .bi-timer-pill {
        padding: 4px 9px;
        border-radius: 7px;
        border: 1px solid rgba(56, 189, 248, 0.28);
        background: rgba(12, 16, 26, 0.82);
        color: #7dd3fc;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }

      .bi-pulse-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ff8200;
        box-shadow: 0 0 12px #ff8200;
        flex-shrink: 0;
        animation: biDotPulse 1.05s ease-in-out infinite;
      }

      @keyframes biDotPulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50%      { opacity: 0.35; transform: scale(0.8); }
      }

      .bi-top-tag {
        padding: 3px 9px;
        border-radius: 999px;
        border: 1px solid rgba(255, 130, 0, 0.4);
        background: rgba(255, 130, 0, 0.12);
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

      .bi-skip-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(17, 19, 26, 0.86);
        color: #cbd5e1;
        font-family: inherit;
        font-size: 0.72rem;
        font-weight: 600;
        cursor: pointer;
        flex-shrink: 0;
        transition: border-color 0.18s ease, color 0.18s ease, background 0.18s ease;
      }

      .bi-skip-btn:hover {
        border-color: #ff8200;
        color: #ffffff;
        background: rgba(255, 130, 0, 0.16);
      }

      .bi-skip-btn kbd {
        padding: 1px 5px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(0, 0, 0, 0.35);
        color: #94a3b8;
        font-size: 0.65rem;
      }

      /* Centralna scena 2-kolumnowa */
      .bi-stage {
        position: relative;
        z-index: 4;
        width: 100%;
        max-width: 1260px;
        margin: auto;
        display: grid;
        grid-template-columns: minmax(320px, 1.04fr) 58px minmax(340px, 1.06fr);
        align-items: center;
        gap: 10px;
      }

      /* --- LEWA STRONA: FLIPPER ZERO + OSCYLOSKOP + NAZWA --- */
      .bi-left {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 15px;
        padding: 4px;
        animation: biSlideLeft 0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      @keyframes biSlideLeft {
        from { opacity: 0; transform: translateX(-26px) scale(0.96); }
        to   { opacity: 1; transform: translateX(0) scale(1); }
      }

      .bi-device-wrap {
        position: relative;
        width: 100%;
        max-width: 472px;
        aspect-ratio: 880 / 390;
        filter: drop-shadow(0 24px 44px rgba(0, 0, 0, 0.75))
                drop-shadow(0 0 38px rgba(255, 130, 0, 0.18));
        animation: biFloatDevice 5.2s ease-in-out infinite;
      }

      @keyframes biFloatDevice {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50%      { transform: translateY(-5px) rotate(-0.4deg); }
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
        animation: biRfPulse 1.25s ease-in-out infinite;
      }

      @keyframes biRfPulse {
        0%, 100% { opacity: 0.35; }
        50%      { opacity: 1; }
      }

      .bi-dpad-arm {
        transition: filter 0.14s ease, opacity 0.14s ease;
      }
      .bi-dpad-arm.is-press {
        filter: brightness(0.84) drop-shadow(0 0 6px rgba(255, 130, 0, 0.75));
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

      /* Panel oscyloskopu HID / RF */
      .bi-osc-box {
        width: 100%;
        max-width: 472px;
        border-radius: 10px;
        background: rgba(10, 12, 18, 0.88);
        border: 1px solid rgba(255, 130, 0, 0.25);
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
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.65rem;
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
        height: 44px;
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
        max-width: 480px;
      }

      .bi-kicker {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.22em;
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
        font-size: 0.81rem;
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
        background: rgba(15, 18, 26, 0.76);
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.68rem;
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

      /* --- ŚRODEK: SZYNA DANYCH HID --- */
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

      .bi-bus-pkt   { animation: biPacketFlow 0.85s linear infinite; }
      .bi-bus-pkt-2 { animation: biPacketFlow 0.85s linear 0.42s infinite; }
      .bi-bus-pkt-3 { animation: biPacketFlowRev 1.1s linear 0.2s infinite; }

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
          0 24px 60px rgba(0, 0, 0, 0.8),
          0 0 42px -18px rgba(255, 130, 0, 0.36),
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
        font-size: 0.67rem;
        flex-shrink: 0;
      }

      .bi-tx-bytes {
        color: #7dd3fc;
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
        height: 226px;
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
        max-width: 1290px;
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
        .bi-timer-pill {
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
          height: 30px;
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

        <!-- Fale RF / Bluetooth po prawej stronie -->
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

        <!-- D-Pad z indywidualnymi klasami do animacji wciskania -->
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
  // 4. TŁO HEX / PAKIETÓW (60 FPS) + OSCYLOSKOP HID/RF + 5-FAZOWY EKRAN LCD
  // =========================================================================
  function initBgHexCanvas(canvas) {
    if (!canvas) return () => {};
    const ctx = canvas.getContext('2d');
    const HEX = ['0x00', '0x4A', '0xFF', 'HID', 'BLE', 'USB', 'TX', 'ACK', '0x1C', '0x6D', 'OK', 'LF'];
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

      const count = Math.min(34, Math.max(12, Math.floor(w / 46)));
      cols = Array.from({ length: count }, (_, i) => ({
        x: (i + 0.5) * (w / count) + (Math.random() - 0.5) * 14,
        y: Math.random() * h,
        spd: 0.45 + Math.random() * 0.9,
        alpha: 0.08 + Math.random() * 0.16,
        tok: HEX[Math.floor(Math.random() * HEX.length)],
        cyan: Math.random() < 0.32
      }));
    }

    resize();
    window.addEventListener('resize', resize);

    function drawFrame() {
      ctx.clearRect(0, 0, w, h);
      ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
      for (const c of cols) {
        c.y += c.spd;
        if (c.y > h + 20) {
          c.y = -18;
          c.tok = HEX[Math.floor(Math.random() * HEX.length)];
        }
        ctx.fillStyle = c.cyan
          ? `rgba(56, 189, 248, ${c.alpha})`
          : `rgba(255, 130, 0, ${c.alpha})`;
        ctx.fillText(c.tok, c.x, c.y);
      }
    }

    return {
      drawFrame,
      destroy: () => window.removeEventListener('resize', resize)
    };
  }

  function renderOscilloscope(canvas, elapsedMs, intensity, isReady) {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width || 420));
    const h = Math.max(28, Math.round(rect.height || 44));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Linia środkowa
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const amp = isReady ? h * 0.16 : h * (0.18 + intensity * 0.24);
    const t = elapsedMs * 0.0065;

    // Fala 1 (pomarańczowa / zielona po gotowości)
    ctx.strokeStyle = isReady ? '#22c55e' : '#ff8200';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const env = Math.sin((x / w) * Math.PI);
      const y = h / 2 + (
        Math.sin(x * 0.045 + t) * 0.65 +
        Math.sin(x * 0.11 - t * 1.7) * 0.35
      ) * amp * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Fala 2 (cyjanowa — pakiety USB/BLE)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const env = Math.sin((x / w) * Math.PI);
      const y = h / 2 + Math.cos(x * 0.068 - t * 1.35) * (amp * 0.62) * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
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

  function renderIntroLcdFrame(canvas, elapsedMs, totalMs, pct, activeModule, tel) {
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
    const powerOn = Math.min(1, elapsedMs / 420);
    const flicker = elapsedMs < 360 ? (Math.sin(elapsedMs * 0.085) > -0.35 ? powerOn : 0.24) : 1;

    ctx.fillStyle = '#140c04';
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    ctx.globalAlpha = Math.max(0.08, flicker);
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

    if (ratio < 0.14) {
      // FAZA 1: Bootloader & POST
      drawBitmap(ctx, PIX_EMBLEM, 212, 34, 5.5, dark);
      ctx.fillStyle = dark;
      ctx.font = '700 24px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MECEPY · BADUSB v2.1', LCD_W * 0.5, 128);

      ctx.font = '600 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('FLIPPER ZERO HID BOOTLOADER', LCD_W * 0.5, 162);

      const scanX = ((elapsedMs * 0.52) % (LCD_W - 80)) + 40;
      ctx.fillRect(40, 200, LCD_W - 80, 4);
      ctx.fillRect(scanX - 28, 194, 56, 16);
      ctx.textAlign = 'left';
    } else if (ratio < 0.34) {
      // FAZA 2: Skanowanie sprzętu i środowiska hosta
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
    } else if (ratio < 0.52) {
      // FAZA 3: Kalibracja USB-C + Radio BLE (fala na LCD)
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('CALIBRATING USB / BLE HID', 14, 20);
      ctx.textAlign = 'right';
      ctx.fillText('2.4GHz', LCD_W - 14, 20);
      ctx.textAlign = 'left';

      // Mini-oscyloskop pikselowy na ekranie Flippera
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 54, LCD_W - 36, 108);
      ctx.fillStyle = dark;
      for (let x = 26; x < LCD_W - 26; x += 8) {
        const yOff = Math.round(Math.sin(x * 0.055 + elapsedMs * 0.012) * 32);
        ctx.fillRect(x, 106 + yOff, 5, 5);
      }

      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`ACTIVE: ${activeModule}`, 20, 188);
      ctx.strokeRect(18, 208, LCD_W - 36, 24);
      ctx.fillRect(23, 213, Math.round(((LCD_W - 46) * pct) / 100), 14);
    } else if (ratio < 0.89) {
      // FAZA 4: Wstrzykiwanie 5 modułów v2.0 + 30 bloków
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('BADKB · COMPILING STUDIO', 14, 20);

      const hexAddr = '0x' + Math.floor(0x0200 + pct * 82.6).toString(16).toUpperCase().padStart(4, '0');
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

      ctx.fillStyle = dark;
      for (let i = 0; i < 16; i++) {
        const wave = 0.2 + 0.8 * Math.abs(Math.sin(elapsedMs * 0.009 + i * 0.62));
        const bh = Math.round(wave * 24);
        ctx.fillRect(18 + i * 30, 168 - bh, 20, bh);
      }

      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 184, LCD_W - 36, 26);
      ctx.fillStyle = dark;
      ctx.fillRect(23, 189, Math.round(((LCD_W - 46) * pct) / 100), 16);

      ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`30 BLOCKS · /ext/badusb/`, 18, 232);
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
      ctx.fillText('MECEPY · BADUSB v2.1', 14, 20);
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
      ctx.fillText(`${tel.os.toUpperCase()} · ${tel.browser.toUpperCase()} · ${tel.formFactor}`, LCD_W * 0.5, 170);
      ctx.fillText('30 BLOCKS · WEB SERIAL · /ext/badusb/', LCD_W * 0.5, 206);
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
  function scrambleReveal(el, finalText, durationMs = 780) {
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
  // 6. DYNAMICZNA OŚ CZASU (13 ZDARZEŃ SKALOWANYCH DO WYLOSOWANEGO CZASU)
  // =========================================================================
  function buildTimeline(totalDurationMs, tel) {
    const atPct = (p) => Math.round(totalDurationMs * p);
    const serialTag = tel.serialOk
      ? '<span class="bi-ok">[WEB SERIAL OK]</span>'
      : '<span class="bi-warn">[TRYB EKSPORT .TXT]</span>';

    return [
      {
        at: atPct(0.025),
        phase: 'Podłączanie Flipper Zero przez port USB-C...',
        module: 'USB-C HID',
        led: '#f59e0b',
        dpad: 'ok',
        action: 'plug',
        lineHtml: '<span class="bi-prmt">&gt;:</span><span class="bi-cmd">loader open BadKB --studio v2.1</span>'
      },
      {
        at: atPct(0.095),
        phase: `Wykrywanie hosta: ${tel.os} / ${tel.browser}...`,
        module: `${tel.os.toUpperCase()} HOST`,
        led: '#ff8200',
        dpad: 'right',
        action: 'brand',
        telIds: [0],
        lineHtml: `<span class="bi-tag-t">[HOST]</span><span class="bi-cmd">${escHtml(tel.os)}</span> <span class="bi-dim">/ ${escHtml(tel.browser)} · ${escHtml(tel.formFactor)}</span>`
      },
      {
        at: atPct(0.17),
        phase: `Skanowanie wyświetlacza (${tel.screenRes} @${tel.dpr}x) i sprzętu...`,
        module: `DISP ${tel.screenRes}`,
        led: '#38bdf8',
        dpad: 'down',
        telIds: [1, 2],
        lineHtml: `<span class="bi-tag-t">[SYS]</span><span class="bi-cmd">${escHtml(tel.screenRes)} @${tel.dpr}x</span> <span class="bi-dim">· CPU: ${escHtml(tel.coresLabel)} · RAM: ${escHtml(tel.ramLabel)}</span>`
      },
      {
        at: atPct(0.245),
        phase: `Odczyt GPU (${tel.gpu}) i parametrów lokalnych...`,
        module: 'GPU / TELEMETRY',
        led: '#ff8200',
        dpad: 'right',
        telIds: [3],
        lineHtml: `<span class="bi-tag-t">[GPU]</span><span class="bi-cmd">${escHtml(tel.gpu)}</span> <span class="bi-dim">· ${escHtml(tel.colorDepth)} · ${escHtml(tel.lang)}</span>`
      },
      {
        at: atPct(0.32),
        phase: 'Sprawdzanie interfejsu Web Serial API i połączenia sieciowego...',
        module: tel.serialOk ? 'WEB SERIAL OK' : 'OFFLINE EXPORT',
        led: '#38bdf8',
        dpad: 'ok',
        telIds: [4, 5],
        action: 'bp-hud',
        lineHtml: `<span class="bi-tag-h">[IO]</span><span class="bi-dim">Sieć ${escHtml(tel.netType)} · USB CDC</span> ${serialTag}`
      },
      {
        at: atPct(0.40),
        phase: 'Kalibracja radia Bluetooth BLE (BT_ID / BLE_ID)...',
        module: 'BLE 2.4GHz CAL',
        led: '#38bdf8',
        dpad: 'up',
        action: 'rf-on',
        lineHtml: '<span class="bi-prmt">&gt;:</span><span class="bi-cmd">bt hid calibrate --profile BadKB --tx-ok</span>'
      },
      {
        at: atPct(0.48),
        phase: 'Montowanie katalogu /ext/badusb/ na karcie microSD...',
        module: '/ext/badusb/',
        led: '#ff8200',
        dpad: 'down',
        lineHtml: '<span class="bi-tag-h">[SD]</span><span class="bi-dim">Zamontowano</span> <span class="bi-cmd">/ext/badusb/</span> <span class="bi-ok">[UTF-8 LF]</span>'
      },
      {
        at: atPct(0.55),
        phase: 'Kompilowanie grafiki wektorowej HiDPI (55+ ikon)...',
        module: 'badusb-grafika.js',
        led: '#ff8200',
        dpad: 'right',
        chip: { idx: 0, state: 'active' },
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-grafika.js</span> <span class="bi-dim">→ SVG 55+ ikon + LCD 512×256</span>'
      },
      {
        at: atPct(0.63),
        phase: 'Ładowanie 12 Smart Blocks i 18 bloków DuckyScript...',
        module: 'badusb-dane.js',
        led: '#38bdf8',
        dpad: 'down',
        chip: { idx: 0, state: 'done' },
        chip2: { idx: 1, state: 'active' },
        action: 'bp-col1',
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-dane.js</span> <span class="bi-dim">→ 12 Smart Blocks + 18 HID</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.71),
        phase: 'Uruchamianie kompilatora, ustawień kafelków i audytora...',
        module: 'badusb-silnik.js',
        led: '#ff8200',
        dpad: 'ok',
        chip: { idx: 1, state: 'done' },
        chip2: { idx: 2, state: 'active' },
        action: 'bp-col2',
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-silnik.js</span> <span class="bi-dim">→ Smart Compiler + Audytor</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.785),
        phase: 'Inicjalizacja mostu USB Web Serial (badusb-serial.js)...',
        module: 'badusb-serial.js',
        led: '#38bdf8',
        dpad: 'left',
        chip: { idx: 2, state: 'done' },
        chip2: { idx: 3, state: 'active' },
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-serial.js</span> <span class="bi-dim">→ USB CDC storage write_chunk</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.855),
        phase: 'Składanie edytora, trybu mobilnego i motywów MECEPY...',
        module: 'badusb-ui.js',
        led: '#ff8200',
        dpad: 'ok',
        chip: { idx: 3, state: 'done' },
        action: 'bp-col3',
        lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-ui.js</span> <span class="bi-dim">→ Edytor + Mobile Nav + 208 Motywów</span> <span class="bi-ok">[OK]</span>'
      },
      {
        at: atPct(0.915),
        phase: 'Gotowe — otwieranie MECEPY BadUSB / BadKB Studio...',
        module: 'READY',
        led: '#22c55e',
        dpad: 'ok',
        action: 'ready',
        lineHtml: '<span class="bi-ok">[READY]</span> <span class="bi-cmd">Wszystkie 5 modułów aktywne. Otwieram studio...</span>'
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
    overlay.setAttribute('aria-label', 'Ekran startowy MECEPY BadUSB Studio v2.1');

    overlay.innerHTML = `
      <canvas class="bi-bg-canvas" id="biBgCanvas" aria-hidden="true"></canvas>
      <div class="bi-grid-bg" aria-hidden="true"></div>
      <div class="bi-scanlines" aria-hidden="true"></div>

      <div class="bi-topbar">
        <div class="bi-top-left">
          <span class="bi-pulse-dot" aria-hidden="true"></span>
          <span class="bi-top-tag">MECEPY // BOOT v2.1</span>
          <span class="bi-top-host">${escHtml(tel.os)} · ${escHtml(tel.browser)} · ${escHtml(tel.screenRes)} · ${escHtml(tel.tz)}</span>
        </div>
        <div class="bi-top-right">
          <span class="bi-timer-pill" id="biTimerPill">0.0s / ${(totalDurationMs / 1000).toFixed(1)}s</span>
          <button type="button" class="bi-skip-btn" id="biSkipBtn">
            <span>Pomiń</span>
            <kbd>ESC</kbd>
          </button>
        </div>
      </div>

      <div class="bi-stage">
        <!-- LEWA KOLUMNA: FLIPPER ZERO + OSCYLOSKOP + NAZWA -->
        <div class="bi-left">
          <div class="bi-device-wrap" id="biDeviceWrap">
            ${buildIntroFlipperSvg()}
            <canvas class="bi-lcd" id="biLcdCanvas"></canvas>
          </div>

          <div class="bi-osc-box">
            <div class="bi-osc-head">
              <span>Analizator sygnału HID / RF</span>
              <strong id="biOscStats">0.0 kB/s · SYNC</strong>
            </div>
            <canvas class="bi-osc-canvas" id="biOscCanvas"></canvas>
          </div>

          <div class="bi-brand-block">
            <span class="bi-kicker" id="biKicker">MECEPY · FLIPPER ZERO STUDIO v2.1</span>
            <h1 class="bi-title" id="biTitle">BADUSB / BADKB</h1>
            <p class="bi-sub" id="biSub">30 bloków akcji · Ustawienia kafelków · Wgrywanie po USB (Web Serial)</p>

            <div class="bi-chips" id="biChips">
              <div class="bi-chip" data-chip="0"><span class="bi-chip-led"></span><span>SVG + LCD HiDPI</span></div>
              <div class="bi-chip" data-chip="1"><span class="bi-chip-led"></span><span>12 Smart + 18 HID</span></div>
              <div class="bi-chip" data-chip="2"><span class="bi-chip-led"></span><span>Audytor &amp; Kafelki</span></div>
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
            <div class="bi-term-line"><span class="bi-dim">MECEPY BadUSB CLI v2.1 — Rozruch środowiska i odczyt hosta...</span></div>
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

    // Opcjonalny asynchroniczny odczyt baterii (Chrome/Edge/Android)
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
    const oscCanvas  = overlay.querySelector('#biOscCanvas');
    const oscStats   = overlay.querySelector('#biOscStats');
    const timerPill  = overlay.querySelector('#biTimerPill');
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

    // Harmonogram zdarzeń
    timeline.forEach((ev) => {
      const id = setTimeout(() => {
        if (finished) return;
        activeModule = ev.module;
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

        appendTerminalLine(ev.at, ev.lineHtml);

        if (ev.action === 'plug' && deviceWrap) {
          deviceWrap.classList.add('is-plugged');
        } else if (ev.action === 'brand') {
          if (kickerEl) kickerEl.classList.add('is-on');
          if (titleEl) {
            titleEl.classList.add('is-on');
            scrambleReveal(titleEl, 'BADUSB / BADKB', 880);
          }
          if (subEl) subEl.classList.add('is-on');
        } else if (ev.action === 'rf-on' && deviceWrap) {
          deviceWrap.classList.add('is-rf-on');
        } else if (ev.action === 'bp-hud') {
          if (bpHud) bpHud.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'HUD + TELEMETRIA';
        } else if (ev.action === 'bp-col1') {
          if (bpCol1) bpCol1.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'SMART BLOCKS';
        } else if (ev.action === 'bp-col2') {
          if (bpCol2) bpCol2.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'EDYTOR + KAFELKI';
        } else if (ev.action === 'bp-col3') {
          if (bpCol3) bpCol3.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'USB + FLIPPER';
        } else if (ev.action === 'ready') {
          isReadyPhase = true;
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

    // Główna pętla 60 FPS
    function tick(now) {
      if (finished) return;
      const elapsed = now - startTs;
      const pct = Math.min(100, (elapsed / (totalDurationMs * 0.91)) * 100);

      if (progFill) progFill.style.width = `${pct.toFixed(1)}%`;
      if (pctLabel) pctLabel.textContent = `${Math.round(pct)}%`;
      if (timerPill) {
        timerPill.textContent = `${Math.min(elapsed / 1000, totalDurationMs / 1000).toFixed(1)}s / ${(totalDurationMs / 1000).toFixed(1)}s`;
      }
      if (txBytesEl) {
        txBytesEl.textContent = `${(pct * 1.48).toFixed(1)} kB`;
      }
      if (oscStats) {
        const rate = isReadyPhase ? 0.0 : (14.2 + Math.abs(Math.sin(elapsed * 0.004)) * 28.4);
        oscStats.textContent = isReadyPhase ? 'LOCKED · 100% OK' : `${rate.toFixed(1)} kB/s · ${activeModule}`;
      }

      bgFx.drawFrame();
      renderIntroLcdFrame(lcdCanvas, elapsed, totalDurationMs, pct, activeModule, tel);
      renderOscilloscope(oscCanvas, elapsed, isReadyPhase ? 0.2 : (0.45 + 0.55 * Math.abs(Math.sin(elapsed * 0.003))), isReadyPhase);

      if (elapsed >= totalDurationMs) {
        finishIntro(false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        finishIntro(false);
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
      bgFx.destroy();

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
      }, 640);

      setTimeout(() => {
        document.documentElement.classList.remove('bu-intro-reveal');
      }, 1150);
    }

    activeCleanup = finishIntro;

    if (skipBtn) {
      skipBtn.addEventListener('click', () => finishIntro(false));
    }
    document.addEventListener('keydown', onKeyDown);

    rafId = requestAnimationFrame(tick);
  }

  // Natychmiastowy start po otwarciu <body>
  if (document.body) {
    runIntro();
  } else {
    document.addEventListener('DOMContentLoaded', runIntro, { once: true });
  }

  window.BadUSBIntro = Object.freeze({
    replay: runIntro
  });
})();
