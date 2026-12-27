/* ==========================================================================
   MECEPY BadUSB / BadKB Studio — Kinowa Animacja Startowa (Boot & Build)
   Plik: badusb-intro.js (samodzielny moduł HiDPI, 0 emoji, SVG + Canvas 60 FPS)
   Uruchamia się przy każdym wejściu na stronę przed wyrenderowaniem interfejsu.
   Autor: Mecepy (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBIntro (metoda .replay() do ponownego odtworzenia)
   ========================================================================== */
(function () {
  'use strict';

  const STYLE_ID = 'bu-intro-styles';
  const OVERLAY_ID = 'buIntroOverlay';
  const TOTAL_DURATION_MS = 5350;

  let activeCleanup = null;

  // =========================================================================
  // 1. STYLE CSS ANIMACJI STARTOWEJ (WSTRZYKIWANE NATYCHMIAST — ZERO FOUC)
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

      /* Kaskadowe wejście prawdziwej strony po zejściu kurtyny */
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
          radial-gradient(ellipse 68% 52% at 24% 38%, rgba(255, 130, 0, 0.14), transparent 68%),
          radial-gradient(ellipse 56% 48% at 80% 62%, rgba(56, 189, 248, 0.09), transparent 66%),
          #06070b;
        color: #f3f4f6;
        font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 20px 26px 22px;
        overflow: hidden;
        user-select: none;
        opacity: 1;
        transition: opacity 0.58s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.58s cubic-bezier(0.22, 1, 0.36, 1),
                    filter 0.58s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-overlay.is-leaving {
        opacity: 0;
        transform: scale(1.03);
        filter: blur(7px);
        pointer-events: none;
      }

      /* Techniczna siatka i scanlines */
      .bi-grid-bg {
        position: absolute;
        inset: 0;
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
        position: absolute;
        inset: 0;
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
        z-index: 3;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        max-width: 1280px;
        width: 100%;
        margin: 0 auto;
        font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 0.72rem;
        color: #8b95a8;
      }

      .bi-top-left {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .bi-pulse-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ff8200;
        box-shadow: 0 0 12px #ff8200;
        animation: biDotPulse 1.1s ease-in-out infinite;
      }

      @keyframes biDotPulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50%      { opacity: 0.35; transform: scale(0.8); }
      }

      .bi-top-tag {
        padding: 3px 9px;
        border-radius: 999px;
        border: 1px solid rgba(255, 130, 0, 0.35);
        background: rgba(255, 130, 0, 0.1);
        color: #ffb057;
        font-weight: 700;
        letter-spacing: 0.08em;
      }

      .bi-skip-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(17, 19, 26, 0.8);
        color: #cbd5e1;
        font-family: inherit;
        font-size: 0.72rem;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.18s ease, color 0.18s ease, background 0.18s ease;
      }

      .bi-skip-btn:hover {
        border-color: #ff8200;
        color: #ffffff;
        background: rgba(255, 130, 0, 0.14);
      }

      .bi-skip-btn kbd {
        padding: 1px 5px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(0, 0, 0, 0.35);
        color: #94a3b8;
        font-size: 0.66rem;
      }

      /* Centralna scena 2-kolumnowa: Flipper + Szyna danych + Terminal */
      .bi-stage {
        position: relative;
        z-index: 3;
        width: 100%;
        max-width: 1240px;
        margin: auto;
        display: grid;
        grid-template-columns: minmax(320px, 1.05fr) 56px minmax(340px, 1.05fr);
        align-items: center;
        gap: 10px;
      }

      /* --- LEWA STRONA: FLIPPER ZERO + NAZWA STRONY --- */
      .bi-left {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 20px;
        padding: 8px 6px;
        animation: biSlideLeft 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      @keyframes biSlideLeft {
        from { opacity: 0; transform: translateX(-24px) scale(0.96); }
        to   { opacity: 1; transform: translateX(0) scale(1); }
      }

      .bi-device-wrap {
        position: relative;
        width: 100%;
        max-width: 470px;
        aspect-ratio: 880 / 390;
        filter: drop-shadow(0 24px 44px rgba(0, 0, 0, 0.72))
                drop-shadow(0 0 36px rgba(255, 130, 0, 0.16));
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

      /* Nazwa strony z efektem skanującego blasku */
      .bi-brand-block {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 7px;
        width: 100%;
        max-width: 480px;
      }

      .bi-kicker {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.24em;
        text-transform: uppercase;
        color: #ff9a2e;
        opacity: 0;
        transform: translateY(8px);
        transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-kicker.is-on {
        opacity: 1;
        transform: translateY(0);
      }

      .bi-title {
        margin: 0;
        font-family: 'Space Grotesk', 'Inter', system-ui, sans-serif;
        font-size: clamp(1.65rem, 3.2vw, 2.45rem);
        font-weight: 700;
        letter-spacing: 0.06em;
        line-height: 1.08;
        text-transform: uppercase;
        background: linear-gradient(110deg, #ffffff 15%, #ffbe78 48%, #ff8200 62%, #ffffff 88%);
        background-size: 240% auto;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: biTitleSweep 3.4s linear infinite;
        opacity: 0;
        transform: translateY(10px);
        transition: opacity 0.55s ease, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-title.is-on {
        opacity: 1;
        transform: translateY(0);
      }

      @keyframes biTitleSweep {
        0%   { background-position: 0% center; }
        100% { background-position: 240% center; }
      }

      .bi-sub {
        margin: 0;
        font-size: 0.84rem;
        color: #98a2b5;
        opacity: 0;
        transition: opacity 0.5s ease 0.15s;
      }

      .bi-sub.is-on {
        opacity: 1;
      }

      /* 4 kontrolki podsystemów */
      .bi-chips {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        width: 100%;
        margin-top: 6px;
      }

      .bi-chip {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(15, 18, 26, 0.72);
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.7rem;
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
        border-color: rgba(255, 130, 0, 0.45);
        background: rgba(255, 130, 0, 0.1);
        color: #ffcf96;
      }
      .bi-chip.is-active .bi-chip-led {
        background: #ff8200;
        box-shadow: 0 0 9px #ff8200;
      }

      .bi-chip.is-done {
        border-color: rgba(34, 197, 94, 0.42);
        background: rgba(34, 197, 94, 0.08);
        color: #bbf7d0;
      }
      .bi-chip.is-done .bi-chip-led {
        background: #22c55e;
        box-shadow: 0 0 9px #22c55e;
      }

      /* --- ŚRODEK: SZYNA TRANSMISJI DANYCH HID --- */
      .bi-bus {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 44px;
      }

      .bi-bus svg {
        width: 56px;
        height: 36px;
        overflow: visible;
      }

      .bi-bus-pkt {
        animation: biPacketFlow 0.9s linear infinite;
      }
      .bi-bus-pkt-2 {
        animation: biPacketFlow 0.9s linear 0.45s infinite;
      }

      @keyframes biPacketFlow {
        0%   { transform: translateX(0); opacity: 0; }
        20%  { opacity: 1; }
        80%  { opacity: 1; }
        100% { transform: translateX(42px); opacity: 0; }
      }

      /* --- PRAWA STRONA: TERMINAL W STYLU FLIPPER ZERO CLI --- */
      .bi-terminal {
        background: rgba(9, 11, 16, 0.94);
        border: 1px solid rgba(255, 130, 0, 0.36);
        border-radius: 14px;
        box-shadow:
          0 24px 60px rgba(0, 0, 0, 0.78),
          0 0 42px -18px rgba(255, 130, 0, 0.35),
          inset 0 1px 0 rgba(255, 196, 128, 0.14);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        animation: biSlideRight 0.72s cubic-bezier(0.22, 1, 0.36, 1) 0.06s both;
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
        padding: 10px 14px;
        background: linear-gradient(90deg, rgba(255, 130, 0, 0.16), rgba(18, 22, 32, 0.92));
        border-bottom: 1px solid rgba(255, 130, 0, 0.28);
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.72rem;
      }

      .bi-term-title {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: #ffbe78;
        font-weight: 700;
      }

      .bi-term-title svg {
        width: 14px;
        height: 14px;
        stroke: #ff8200;
        stroke-width: 2;
        fill: none;
      }

      .bi-term-leds {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: #8b95a8;
        font-size: 0.68rem;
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

      /* Log terminala */
      .bi-term-body {
        padding: 13px 15px;
        height: 256px;
        overflow: hidden;
        font-family: 'JetBrains Mono', ui-monospace, Consolas, monospace;
        font-size: 0.75rem;
        line-height: 1.56;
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

      .bi-ts   { color: #4f5c74; margin-right: 7px; }
      .bi-prmt { color: #ff8200; font-weight: 700; margin-right: 6px; }
      .bi-cmd  { color: #f8fafc; font-weight: 600; }
      .bi-tag-b { color: #38bdf8; font-weight: 700; margin-right: 6px; }
      .bi-tag-h { color: #c084fc; font-weight: 700; margin-right: 6px; }
      .bi-ok   { color: #22c55e; font-weight: 700; }
      .bi-dim  { color: #8b9ab2; }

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

      /* Mini-blueprint budowania układu strony na żywo (stopka terminala) */
      .bi-blueprint {
        padding: 11px 14px 13px;
        border-top: 1px solid rgba(255, 255, 255, 0.07);
        background: rgba(13, 16, 24, 0.92);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .bi-bp-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.67rem;
        color: #8b95a8;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }

      .bi-bp-head strong {
        color: #ff9a2e;
      }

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
        height: 12px;
        border-radius: 4px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.06);
        transition: all 0.4s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-bp-cols {
        display: grid;
        grid-template-columns: 0.85fr 1.25fr 0.95fr;
        gap: 6px;
        height: 44px;
      }

      .bi-bp-col {
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.06);
        padding: 4px;
        display: flex;
        flex-direction: column;
        gap: 3px;
        opacity: 0.25;
        transform: scale(0.95);
        transition: all 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .bi-bp-bar {
        height: 6px;
        border-radius: 2px;
        background: rgba(255, 255, 255, 0.1);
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

      .bi-bp-col.is-built.is-orange {
        border-color: rgba(255, 130, 0, 0.55);
        background: rgba(255, 130, 0, 0.12);
      }

      .bi-bp-col.is-built.is-green {
        border-color: rgba(34, 197, 94, 0.52);
        background: rgba(34, 197, 94, 0.10);
      }

      /* Dolny pasek postępu */
      .bi-bottom {
        position: relative;
        z-index: 3;
        width: 100%;
        max-width: 1280px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }

      .bi-prog-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.72rem;
        color: #94a3b8;
      }

      .bi-prog-meta strong {
        color: #ff9a2e;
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
        background: linear-gradient(90deg, #ff8200 0%, #ffbe5c 60%, #22c55e 100%);
        box-shadow: 0 0 14px rgba(255, 130, 0, 0.65);
        transition: width 0.12s linear;
      }

      /* Responsywność dla tabletów i telefonów */
      @media (max-width: 960px) {
        .bi-overlay {
          padding: 14px 14px 16px;
        }
        .bi-stage {
          grid-template-columns: 1fr;
          gap: 12px;
          max-width: 560px;
        }
        .bi-bus {
          display: none;
        }
        .bi-device-wrap {
          max-width: 320px;
        }
        .bi-left {
          gap: 12px;
        }
        .bi-term-body {
          height: 170px;
          font-size: 0.7rem;
        }
        .bi-chips {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 2. WEKTOROWA OBUDOWA FLIPPER ZERO (UNIKALNE ID bi* BEZ KOLIZJI)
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

        <!-- GPIO -->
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

        <!-- Wsuwany wtyk USB-C -->
        <g class="bi-usb-plug">
          <rect x="2" y="164" width="26" height="62" rx="6" fill="#1e2430" stroke="#64748b" stroke-width="1.8"/>
          <rect x="8" y="177" width="14" height="36" rx="2" fill="#334155"/>
          <line x1="2" y1="195" x2="26" y2="195" stroke="#ff8200" stroke-width="2.4" stroke-dasharray="3 3"/>
        </g>

        <!-- Główna obudowa -->
        <rect x="26" y="24" width="826" height="344" rx="46" fill="url(#biShellGrad)" stroke="url(#biRimGrad)" stroke-width="2.6"/>
        <rect x="35" y="33" width="808" height="326" rx="39" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>

        <!-- Okienko IR -->
        <rect x="26" y="114" width="14" height="162" rx="6" fill="url(#biIrGrad)" stroke="#471016" stroke-width="1.2"/>

        <!-- Głośnik -->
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

        <!-- Ramka ekranu -->
        <rect x="80" y="48" width="484" height="264" rx="22" fill="url(#biBezelGrad)" stroke="#334155" stroke-width="2"/>
        <rect x="89" y="57" width="466" height="246" rx="15" fill="#0d1118" stroke="#1e293b" stroke-width="1.5"/>
        <rect x="100" y="66" width="444" height="228" rx="8" fill="#1a120a"/>

        <!-- Dioda LED -->
        <g>
          <circle cx="58" cy="76" r="26" fill="url(#biLedHalo)" class="bi-led-halo" opacity="0.2"/>
          <circle cx="58" cy="76" r="8.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.6"/>
          <circle cx="58" cy="76" r="5.5" fill="#334155" class="bi-led-core"/>
          <circle cx="56" cy="74" r="1.8" fill="#ffffff" opacity="0.8"/>
        </g>

        <!-- D-Pad -->
        <circle cx="702" cy="182" r="102" fill="url(#biDpadWell)" stroke="#aeb9c9" stroke-width="2"/>
        <circle cx="702" cy="182" r="95" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.4"/>
        <g>
          <path d="M674 96 h56 a12 12 0 0 1 12 12 v34 h-80 v-34 a12 12 0 0 1 12 -12 z" fill="url(#biBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
          <polygon points="702,110 692,126 712,126" fill="#ff8200"/>
          <path d="M662 222 h80 v34 a12 12 0 0 1 -12 12 h-56 a12 12 0 0 1 -12 -12 z" fill="url(#biBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
          <polygon points="702,254 692,238 712,238" fill="#ff8200"/>
          <path d="M616 154 a12 12 0 0 1 12 -12 h34 v80 h-34 a12 12 0 0 1 -12 -12 z" fill="url(#biBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
          <polygon points="630,182 646,172 646,192" fill="#ff8200"/>
          <path d="M742 142 h34 a12 12 0 0 1 12 12 v56 a12 12 0 0 1 -12 12 h-34 z" fill="url(#biBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
          <polygon points="774,182 758,172 758,192" fill="#ff8200"/>
        </g>

        <!-- Przycisk OK -->
        <g>
          <circle cx="702" cy="182" r="39" fill="url(#biOrangeRing)"/>
          <circle cx="702" cy="182" r="31" fill="url(#biBtnGrad)" stroke="#f8fafc" stroke-width="1.5"/>
          <circle cx="702" cy="182" r="10" fill="none" stroke="#ff8200" stroke-width="2.6" class="bi-ok-ring"/>
        </g>

        <!-- Przycisk BACK -->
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
  // 3. ANIMOWANY EKRAN LCD HiDPI (512×256 × DPR, 60 FPS)
  // =========================================================================
  const LCD_W = 512;
  const LCD_H = 256;

  // Piksel-art ikony klawiatury / korony MECEPY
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

  function renderIntroLcdFrame(canvas, elapsedMs, pct, activeModule) {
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

    // Rozruch podświetlenia (0–380 ms)
    const powerOn = Math.min(1, elapsedMs / 360);
    const flicker = elapsedMs < 320 ? (Math.sin(elapsedMs * 0.08) > -0.35 ? powerOn : 0.25) : 1;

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

    if (elapsedMs < 950) {
      // Faza 1: Bootloader Flipper + MECEPY
      drawBitmap(ctx, PIX_EMBLEM, 212, 42, 5.5, dark);
      ctx.fillStyle = dark;
      ctx.font = '700 24px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MECEPY · BADUSB', LCD_W * 0.5, 134);

      ctx.font = '600 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('FLIPPER ZERO HID BOOTLOADER', LCD_W * 0.5, 168);

      // Linia skanująca
      const scanX = ((elapsedMs * 0.55) % (LCD_W - 80)) + 40;
      ctx.fillRect(40, 204, LCD_W - 80, 4);
      ctx.fillRect(scanX - 28, 198, 56, 16);
      ctx.textAlign = 'left';
    } else if (elapsedMs < 4450) {
      // Faza 2: Budowanie strony i wysyłanie pakietów HID
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('BADKB · BUILDING UI', 14, 20);

      const hexAddr = '0x' + Math.floor(0x0100 + pct * 78.4).toString(16).toUpperCase().padStart(4, '0');
      ctx.textAlign = 'right';
      ctx.fillText(hexAddr, LCD_W - 14, 20);
      ctx.textAlign = 'left';

      ctx.fillStyle = dark;
      ctx.font = '700 21px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('INJECTING MODULES:', 18, 68);

      // Odwrócony pasek aktywnego pliku
      ctx.fillStyle = dark;
      ctx.fillRect(18, 92, LCD_W - 36, 42);
      ctx.fillStyle = '#ffa424';
      ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`> ${activeModule}`, 28, 114);

      // Animowany wykres aktywności pakietów HID (16 słupków)
      ctx.fillStyle = dark;
      for (let i = 0; i < 16; i++) {
        const wave = 0.25 + 0.75 * Math.abs(Math.sin(elapsedMs * 0.009 + i * 0.65));
        const bh = Math.round(wave * 24);
        ctx.fillRect(18 + i * 30, 170 - bh, 20, bh);
      }

      // Pasek postępu na LCD
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 186, LCD_W - 36, 26);
      ctx.fillStyle = dark;
      ctx.fillRect(23, 191, Math.round(((LCD_W - 46) * pct) / 100), 16);

      ctx.font = '700 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('TX: USB-HID / BLE', 18, 232);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(pct)}%`, LCD_W - 18, 232);
      ctx.textAlign = 'left';
    } else {
      // Faza 3: Gotowe — system uruchomiony!
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, LCD_W, 38);
      ctx.fillStyle = '#ffa020';
      ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('MECEPY · BADUSB STUDIO', 14, 20);
      ctx.textAlign = 'right';
      ctx.fillText('100%', LCD_W - 14, 20);
      ctx.textAlign = 'left';

      ctx.fillStyle = dark;
      ctx.fillRect(28, 66, LCD_W - 56, 72);
      ctx.fillStyle = '#ffa828';
      ctx.font = '700 32px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SYSTEM READY', LCD_W * 0.5, 104);

      ctx.fillStyle = dark;
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('STATUS: 200 OK · LAUNCHING UI', LCD_W * 0.5, 174);
      ctx.fillText('/ext/badusb/ · DUCKYSCRIPT 1.0', LCD_W * 0.5, 210);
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
  // 4. SCENARIUSZ ZDARZEŃ TERMINALA I BUDOWANIA STRONY
  // =========================================================================
  const TIMELINE = [
    {
      at: 180,
      phase: 'Podłączanie urządzenia Flipper Zero...',
      module: 'USB-C HID',
      led: '#f59e0b',
      action: 'plug',
      lineHtml: '<span class="bi-prmt">&gt;:</span><span class="bi-cmd">loader open BadKB</span>'
    },
    {
      at: 560,
      phase: 'Montowanie karty SD (/ext/badusb/)...',
      module: '/ext/badusb/',
      led: '#ff8200',
      action: 'brand',
      lineHtml: '<span class="bi-tag-h">[SD]</span><span class="bi-dim">Zamontowano</span> <span class="bi-cmd">/ext/badusb/</span> <span class="bi-ok">[UTF-8 LF]</span>'
    },
    {
      at: 960,
      phase: 'Konfigurowanie interfejsu HID USB / Bluetooth...',
      module: 'HID 046D:C31C',
      led: '#38bdf8',
      action: 'bp-hud',
      lineHtml: '<span class="bi-prmt">&gt;:</span><span class="bi-cmd">hid attach --usb 046D:C31C --ble ready</span>'
    },
    {
      at: 1380,
      phase: 'Kompilowanie grafiki wektorowej HiDPI...',
      module: 'badusb-grafika.js',
      led: '#ff8200',
      chip: { idx: 0, state: 'active' },
      lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-grafika.js</span> <span class="bi-dim">→ SVG 40+ ikon + LCD 512×256</span>'
    },
    {
      at: 1920,
      phase: 'Ładowanie profili OFW, Momentum i Unleashed...',
      module: 'badusb-dane.js',
      led: '#38bdf8',
      chip: { idx: 0, state: 'done' },
      chip2: { idx: 1, state: 'active' },
      action: 'bp-col1',
      lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-dane.js</span> <span class="bi-dim">→ 18 bloków, makra Win/Mac/Linux</span> <span class="bi-ok">[OK]</span>'
    },
    {
      at: 2540,
      phase: 'Uruchamianie kompilatora DuckyScript 1.0 i audytora...',
      module: 'badusb-silnik.js',
      led: '#ff8200',
      chip: { idx: 1, state: 'done' },
      chip2: { idx: 2, state: 'active' },
      action: 'bp-col2',
      lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-silnik.js</span> <span class="bi-dim">→ Audytor + Symulator + I/O</span> <span class="bi-ok">[OK]</span>'
    },
    {
      at: 3200,
      phase: 'Składanie edytora blokowego i motywów MECEPY...',
      module: 'badusb-ui.js',
      led: '#38bdf8',
      chip: { idx: 2, state: 'done' },
      chip2: { idx: 3, state: 'active' },
      action: 'bp-col3',
      lineHtml: '<span class="bi-tag-b">[BUILD]</span><span class="bi-cmd">badusb-ui.js</span> <span class="bi-dim">→ Drag&amp;Drop + Undo/Redo + Motywy</span> <span class="bi-ok">[OK]</span>'
    },
    {
      at: 3820,
      phase: 'Wstrzykiwanie gotowego układu roboczego...',
      module: 'DOM WORKSPACE',
      led: '#ff8200',
      chip: { idx: 3, state: 'done' },
      lineHtml: '<span class="bi-prmt">&gt;:</span><span class="bi-cmd">STRINGLN "MECEPY BADUSB STUDIO READY"</span>'
    },
    {
      at: 4380,
      phase: 'Gotowe — otwieranie MECEPY BadUSB / BadKB Studio...',
      module: 'READY',
      led: '#22c55e',
      action: 'ready',
      lineHtml: '<span class="bi-ok">[READY]</span> <span class="bi-cmd">Wszystkie moduły aktywne. Otwieram interfejs...</span>'
    }
  ];

  // =========================================================================
  // 5. URUCHAMIANIE I CZYSZCZENIE ANIMACJI STARTOWEJ
  // =========================================================================
  function runIntro() {
    if (typeof activeCleanup === 'function') {
      activeCleanup(true);
    }

    injectStyles();

    const old = document.getElementById(OVERLAY_ID);
    if (old) old.remove();

    document.documentElement.classList.add('bu-intro-lock');
    document.documentElement.classList.remove('bu-intro-reveal');

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = 'bi-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Ekran startowy MECEPY BadUSB Studio');

    overlay.innerHTML = `
      <div class="bi-grid-bg" aria-hidden="true"></div>
      <div class="bi-scanlines" aria-hidden="true"></div>

      <div class="bi-topbar">
        <div class="bi-top-left">
          <span class="bi-pulse-dot" aria-hidden="true"></span>
          <span class="bi-top-tag">MECEPY // BOOT_SEQ</span>
          <span>FLIPPER ZERO HID STUDIO · OFFLINE</span>
        </div>
        <button type="button" class="bi-skip-btn" id="biSkipBtn">
          <span>Pomiń</span>
          <kbd>ESC</kbd>
        </button>
      </div>

      <div class="bi-stage">
        <!-- LEWA KOLUMNA: FLIPPER ZERO + NAZWA -->
        <div class="bi-left">
          <div class="bi-device-wrap" id="biDeviceWrap">
            ${buildIntroFlipperSvg()}
            <canvas class="bi-lcd" id="biLcdCanvas"></canvas>
          </div>

          <div class="bi-brand-block">
            <span class="bi-kicker" id="biKicker">MECEPY · FLIPPER ZERO STUDIO</span>
            <h1 class="bi-title" id="biTitle">BADUSB / BADKB</h1>
            <p class="bi-sub" id="biSub">Wizualny generator DuckyScript 1.0 · OFW · Momentum · Unleashed</p>

            <div class="bi-chips" id="biChips">
              <div class="bi-chip" data-chip="0"><span class="bi-chip-led"></span><span>SVG + LCD HiDPI</span></div>
              <div class="bi-chip" data-chip="1"><span class="bi-chip-led"></span><span>18 Bloków &amp; Makra</span></div>
              <div class="bi-chip" data-chip="2"><span class="bi-chip-led"></span><span>Audytor &amp; Symulator</span></div>
              <div class="bi-chip" data-chip="3"><span class="bi-chip-led"></span><span>Edytor &amp; Motywy</span></div>
            </div>
          </div>
        </div>

        <!-- ŚRODEK: SZYNA DANYCH -->
        <div class="bi-bus" aria-hidden="true">
          <svg viewBox="0 0 56 36">
            <line x1="2" y1="12" x2="54" y2="12" stroke="rgba(255,130,0,0.28)" stroke-width="1.6" stroke-dasharray="4 4"/>
            <line x1="2" y1="24" x2="54" y2="24" stroke="rgba(56,189,248,0.24)" stroke-width="1.6" stroke-dasharray="4 4"/>
            <rect class="bi-bus-pkt" x="2" y="9.5" width="11" height="5" rx="2.5" fill="#ff8200"/>
            <rect class="bi-bus-pkt-2" x="2" y="21.5" width="11" height="5" rx="2.5" fill="#38bdf8"/>
          </svg>
        </div>

        <!-- PRAWA KOLUMNA: TERMINAL FLIPPER CLI + MAKIETA STRONY -->
        <div class="bi-terminal">
          <div class="bi-term-head">
            <span class="bi-term-title">
              <svg viewBox="0 0 24 24"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
              <span>flipper@mecepy — /ext/badusb/</span>
            </span>
            <span class="bi-term-leds">
              <span class="bi-tx-led is-tx" id="biLedTx"><i></i>TX</span>
              <span class="bi-tx-led" id="biLedOk"><i></i>RDY</span>
            </span>
          </div>

          <div class="bi-term-body" id="biTermBody">
            <div class="bi-term-line"><span class="bi-dim">MECEPY BadUSB CLI v1.0 — Inicjalizacja środowiska...</span></div>
          </div>

          <div class="bi-blueprint">
            <div class="bi-bp-head">
              <span>Budowanie interfejsu strony</span>
              <strong id="biBpStatus">OCZEKIWANIE</strong>
            </div>
            <div class="bi-bp-wireframe">
              <div class="bi-bp-hud" id="biBpHud"></div>
              <div class="bi-bp-cols">
                <div class="bi-bp-col is-orange" id="biBpCol1">
                  <span class="bi-bp-bar" style="width:70%;"></span>
                  <span class="bi-bp-bar" style="width:92%;"></span>
                  <span class="bi-bp-bar" style="width:55%;"></span>
                </div>
                <div class="bi-bp-col" id="biBpCol2">
                  <span class="bi-bp-bar" style="width:88%;"></span>
                  <span class="bi-bp-bar" style="width:100%;"></span>
                  <span class="bi-bp-bar" style="width:76%;"></span>
                </div>
                <div class="bi-bp-col is-green" id="biBpCol3">
                  <span class="bi-bp-bar" style="width:100%;height:14px;"></span>
                  <span class="bi-bp-bar" style="width:80%;"></span>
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

    // Referencje wewnątrz kurtyny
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

    let finished = false;
    let rafId = null;
    const timers = [];
    const startTs = performance.now();
    let activeModule = 'USB-C HID';

    function setFlipperLed(color, haloOpacity = 1) {
      if (ledCore) ledCore.setAttribute('fill', color);
      if (ledHalo) ledHalo.setAttribute('opacity', String(haloOpacity));
      ledStops.forEach((s) => s.setAttribute('stop-color', color));
      if (okRing) okRing.setAttribute('stroke', color === '#22c55e' ? '#22c55e' : '#ff8200');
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
      // Usuń stary migający kursor z poprzedniej linii
      const prevCursor = termBody.querySelector('.bi-cursor');
      if (prevCursor) prevCursor.remove();

      const div = document.createElement('div');
      div.className = 'bi-term-line';
      const sec = (ms / 1000).toFixed(2).padStart(5, '0');
      div.innerHTML = `<span class="bi-ts">[${sec}s]</span>${html}<span class="bi-cursor"></span>`;
      termBody.appendChild(div);
      termBody.scrollTop = termBody.scrollHeight;
    }

    // Zaplanuj kolejne kroki scenariusza
    TIMELINE.forEach((ev) => {
      const id = setTimeout(() => {
        if (finished) return;
        activeModule = ev.module;
        if (phaseLabel) phaseLabel.textContent = ev.phase;
        if (ev.led) setFlipperLed(ev.led, 1);
        if (ev.chip) setChipState(ev.chip.idx, ev.chip.state);
        if (ev.chip2) setChipState(ev.chip2.idx, ev.chip2.state);

        appendTerminalLine(ev.at, ev.lineHtml);

        if (ev.action === 'plug' && deviceWrap) {
          deviceWrap.classList.add('is-plugged');
        } else if (ev.action === 'brand') {
          if (kickerEl) kickerEl.classList.add('is-on');
          if (titleEl) titleEl.classList.add('is-on');
          if (subEl) subEl.classList.add('is-on');
        } else if (ev.action === 'bp-hud') {
          if (bpHud) bpHud.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'HUD + HID';
        } else if (ev.action === 'bp-col1') {
          if (bpCol1) bpCol1.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'PALETA & MAKRA';
        } else if (ev.action === 'bp-col2') {
          if (bpCol2) bpCol2.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'EDYTOR KROKÓW';
        } else if (ev.action === 'bp-col3') {
          if (bpCol3) bpCol3.classList.add('is-built');
          if (bpStatus) bpStatus.textContent = 'FLIPPER + KOD';
        } else if (ev.action === 'ready') {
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

    // Główna pętla 60 FPS (ekran LCD + pasek postępu)
    function tick(now) {
      if (finished) return;
      const elapsed = now - startTs;
      const pct = Math.min(100, (elapsed / (TOTAL_DURATION_MS - 650)) * 100);

      if (progFill) progFill.style.width = `${pct.toFixed(1)}%`;
      if (pctLabel) pctLabel.textContent = `${Math.round(pct)}%`;

      renderIntroLcdFrame(lcdCanvas, elapsed, pct, activeModule);

      if (elapsed >= TOTAL_DURATION_MS) {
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
      }, 600);

      setTimeout(() => {
        document.documentElement.classList.remove('bu-intro-reveal');
      }, 1100);
    }

    activeCleanup = finishIntro;

    if (skipBtn) {
      skipBtn.addEventListener('click', () => finishIntro(false));
    }
    document.addEventListener('keydown', onKeyDown);

    rafId = requestAnimationFrame(tick);
  }

  // Natychmiastowy start po otwarciu <body> (zero mignięcia strony pod spodem)
  if (document.body) {
    runIntro();
  } else {
    document.addEventListener('DOMContentLoaded', runIntro, { once: true });
  }

  window.BadUSBIntro = Object.freeze({
    replay: runIntro
  });
})();
