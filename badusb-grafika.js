/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v4.0 — Moduł Grafiki Wektorowej i Obudowy HID
   Plik: badusb-grafika.js (Etap 4/9 v4.0 — 74+ ikon SVG bez emoji, model
   Flipper Zero 880×390 z klikalnymi przyciskami D-Pad/OK/BACK, bezstratnym
   trybem pełnoekranowym po kliknięciu obudowy/LCD, błyskiem IR oraz eksportem
   zrzutu ekranu LCD do PNG)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBGrafika
   ========================================================================== */
(function () {
  'use strict';

  function A() { return window.BadUSBAudio || null; }

  // =========================================================================
  // 1. BIBLIOTEKA 74+ WEKTOROWYCH IKON SVG (ZERO EMOJI)
  // =========================================================================
  const ICON_PATHS = Object.freeze({
    // Bazowe i sprzętowe
    usb:        '<path d="M12 2v14"/><path d="M9 5l3-3 3 3"/><circle cx="12" cy="19" r="3"/><path d="M12 12l5-3V6"/><rect x="15.5" y="4" width="3" height="3" rx="0.5"/><path d="M12 14l-5-3V8.5"/><circle cx="7" cy="7" r="1.5"/>',
    bluetooth:  '<polyline points="6.5 6.5 17.5 17.5 12 23 12 1 17.5 6.5 6.5 17.5"/>',
    blocks:     '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><path d="M17.25 14v6.5M14 17.25h6.5"/>',
    zap:        '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    layers:     '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/>',
    cpu:        '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx="0.5"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    code:       '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/>',

    // Nowe ikony v4.0 (Ctrl+K, Zen Mode, Smart Paste, Zrzut LCD, Auto-Fix, Timeline, Edycja PRO)
    search:     '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    zen:        '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="15 9 12 12 15 15"/>',
    wand:       '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8l1.4 1.4M17.8 6.2l1.4-1.4M12.2 6.2l-1.4-1.4"/><path d="M3 21l9-9"/><path d="M12.2 11.8l1.6-1.6"/>',
    camera:     '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    wrench:     '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    timeline:   '<line x1="3" y1="12" x2="21" y2="12"/><circle cx="7" cy="12" r="2.2"/><circle cx="13" cy="12" r="2.2"/><circle cx="18" cy="12" r="2.2"/><line x1="7" y1="6" x2="7" y2="9.5"/><line x1="13" y1="14.5" x2="13" y2="18"/>',
    edit:       '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',

    // Ikony v3.0 (Audio, Zmienne, Tryb kompaktowy, QR, Bateria, SD, OS)
    volumeOn:   '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>',
    volumeOff:  '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>',
    braces:     '<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5a2 2 0 0 0 2 2h1"/><path d="M16 3h1a2 2 0 0 1 2 2v5a2 2 0 0 0 2 2 2 2 0 0 0-2 2v5a2 2 0 0 1-2 2h-1"/>',
    minimize:   '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>',
    maximize:   '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    qr:         '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="5.5" y="5.5" width="2" height="2" fill="currentColor" stroke="none"/><rect x="16.5" y="5.5" width="2" height="2" fill="currentColor" stroke="none"/><rect x="5.5" y="16.5" width="2" height="2" fill="currentColor" stroke="none"/><path d="M14 14h3v3h-3zM19 14h2v2M14 19h2v2M18 19h3v2"/>',
    battery:    '<rect x="2" y="7" width="18" height="10" rx="2"/><line x1="22" y1="10" x2="22" y2="14"/><rect x="5" y="10" width="9" height="4" rx="0.5" fill="currentColor" stroke="none"/>',
    sdCard:     '<path d="M6 3h8l4 4v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><line x1="9" y1="7" x2="9" y2="10"/><line x1="12" y1="7" x2="12" y2="10"/><line x1="15" y1="8.5" x2="15" y2="10"/>',
    link:       '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    stepForward:'<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
    radio:      '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>',
    nfc:        '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 16V8l8 8V8"/>',
    ir:         '<circle cx="12" cy="16" r="2"/><path d="M8.5 12.5a5 5 0 0 1 7 0"/><path d="M5.5 9.5a9.5 9.5 0 0 1 13 0"/>',
    gpio:       '<rect x="3" y="8" width="18" height="8" rx="1.5"/><line x1="7" y1="4" x2="7" y2="8"/><line x1="12" y1="4" x2="12" y2="8"/><line x1="17" y1="4" x2="17" y2="8"/><line x1="7" y1="16" x2="7" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/><line x1="17" y1="16" x2="17" y2="20"/>',
    gamepad:    '<rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="13" r="1" fill="currentColor" stroke="none"/>',
    home:       '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/>',
    info:       '<circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',

    // Komendy podstawowe DuckyScript / BadKB
    delay:      '<circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 15 15"/><line x1="9" y1="2" x2="15" y2="2"/><line x1="12" y1="2" x2="12" y2="5"/>',
    clock:      '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    text:       '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
    textEnter:  '<path d="M4 6h12M4 11h9M4 16h6"/><path d="M20 11v5a2 2 0 0 1-2 2h-5"/><polyline points="15 15 12 18 15 21"/>',
    slowText:   '<path d="M4 7h10M4 12h7M4 17h5"/><circle cx="17.5" cy="15.5" r="4.5"/><polyline points="17.5 13.5 17.5 15.5 19 16.5"/>',
    keyboard:   '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01M10 12.5h.01M14 12.5h.01M18 12.5h.01M8 16h8"/>',
    enter:      '<path d="M19 5v8a2 2 0 0 1-2 2H6"/><polyline points="10 11 6 15 10 19"/>',
    repeat:     '<polyline points="17 2 21 6 17 10"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    mouse:      '<rect x="6" y="3" width="12" height="18" rx="6"/><line x1="12" y1="7" x2="12" y2="11"/>',
    click:      '<path d="M6 3l12 7-5 2-2 5-5-14z"/><path d="M14 14l5 5"/>',
    hold:       '<path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><rect x="4" y="17" width="16" height="4" rx="1.5"/>',
    pause:      '<circle cx="12" cy="12" r="9"/><line x1="10" y1="9" x2="10" y2="15"/><line x1="14" y1="9" x2="14" y2="15"/>',
    comment:    '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/>',
    media:      '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>',
    altcode:    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h3M8.5 9v6M14 9h3l-3 6h3"/>',

    // 12 Inteligentnych Bloków (Smart Blocks)
    app:        '<rect x="3" y="3" width="18" height="18" rx="3"/><line x1="3" y1="9" x2="21" y2="9"/><polygon points="10 12.5 16 15.5 10 18.5 10 12.5"/>',
    folder:     '<path d="M3 6a2 2 0 0 1 2-2h4.5l2 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z"/>',
    globe:      '<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    terminal:   '<rect x="3" y="4" width="18" height="16" rx="2.5"/><polyline points="7 9.5 10.5 12.5 7 15.5"/><line x1="12.5" y1="15.5" x2="17" y2="15.5"/>',
    filePlus:   '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="12" x2="12" y2="18"/><line x1="9" y1="15" x2="15" y2="15"/>',
    clipboard:  '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/>',
    popup:      '<rect x="2.5" y="4" width="19" height="14" rx="2.5"/><line x1="2.5" y1="9" x2="21.5" y2="9"/><line x1="12" y1="12" x2="12" y2="14.5"/><circle cx="12" cy="16.5" r="0.5" fill="currentColor"/>',
    cloudDown:  '<path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.1A6 6 0 1 0 5 14.5"/><polyline points="9 15 12 18 15 15"/><line x1="12" y1="10" x2="12" y2="18"/>',
    power:      '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/>',
    window:     '<rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="3" y1="9" x2="21" y2="9"/><circle cx="6.5" cy="6.5" r="0.7" fill="currentColor"/><circle cx="9.5" cy="6.5" r="0.7" fill="currentColor"/><circle cx="12.5" cy="6.5" r="0.7" fill="currentColor"/>',
    keyLogin:   '<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9"/><path d="M16 6l2.5 2.5"/><path d="M19 3l2.5 2.5"/>',
    activity:   '<polyline points="22 12 18 12 15 20 9 4 6 12 2 12"/>',

    // Kontrolki edytora, ustawienia kafelka i akcje
    sliders:    '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="10" cy="17" r="2"/>',
    spark:      '<path d="M12 3l1.7 4.6L18.3 9l-4.6 1.7L12 15.3l-1.7-4.6L5.7 9l4.6-1.7L12 3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>',
    up:         '<polyline points="18 15 12 9 6 15"/>',
    down:       '<polyline points="6 9 12 15 18 9"/>',
    duplicate:  '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash:      '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    eye:        '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff:     '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a19.7 19.7 0 0 1 4.61-5.59"/><path d="M9.9 5.24A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a19.8 19.8 0 0 1-2.55 3.63"/><line x1="2" y1="2" x2="22" y2="22"/>',
    drag:       '<circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/>',
    play:       '<polygon points="6 4 20 12 6 20 6 4"/>',
    stop:       '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    dice:       '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/>',
    check:      '<polyline points="20 6 9 17 4 12"/>',
    warn:       '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    error:      '<circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    shield:     '<path d="M12 2l8 4v6c0 5-3.4 9.2-8 10-4.6-.8-8-5-8-10V6l8-4z"/><polyline points="9 12 11.2 14.2 15.5 9.8"/>',
    copy:       '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    download:   '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload:     '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    refresh:    '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    windows:    '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
    macos:      '<path d="M12 4c1.2-1.4 3-1.8 3-1.8s.2 1.8-1 3.1c-1.1 1.2-2.6 1.2-2.6 1.2S11 5.1 12 4z"/><path d="M8.5 8.5c-2.6 0-4.5 2.1-4.5 5.2 0 3.7 2.6 7.3 4.8 7.3 1.2 0 1.8-.8 3.2-.8s1.9.8 3.2.8c2.2 0 4.5-3.4 4.5-6.6 0-.2-2.7-1.1-2.7-4 0-2.4 1.9-3.6 2-3.7-1.2-1.7-3-1.9-3.6-1.9-1.5 0-2.7.9-3.4.9-.8 0-1.9-.9-3.5-.9z"/>',
    linux:      '<rect x="3" y="4" width="18" height="16" rx="2.5"/><polyline points="7 9 10.5 12 7 15"/><line x1="12.5" y1="15" x2="17" y2="15"/>'
  });

  function iconSvg(name, size = 16, extraClass = '') {
    const p = ICON_PATHS[name] || ICON_PATHS.blocks;
    const s = Math.max(12, Math.min(48, Number(size) || 16));
    const cls = extraClass ? ` class="${extraClass}"` : '';
    return `<svg${cls} width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  }

  function hydrateStaticIcons(root = document) {
    root.querySelectorAll('[data-ico]').forEach((el) => {
      const name = el.dataset.ico;
      const sz = Number(el.dataset.icoSize) || 15;
      el.innerHTML = iconSvg(name, sz);
    });
  }

  // =========================================================================
  // 2. INTERAKTYWNA OBUDOWA FLIPPER ZERO (SVG viewBox="0 0 880 390")
  // =========================================================================
  function buildFlipperShellSvg() {
    return `
      <svg class="bu-flp-svg" viewBox="0 0 880 390" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Interaktywny model urządzenia Flipper Zero">
        <defs>
          <linearGradient id="flpShellGrad" x1="0" y1="0" x2="0" y2="390" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f7f9fc"/>
            <stop offset="12%" stop-color="#eef2f6"/>
            <stop offset="86%" stop-color="#dfe5ee"/>
            <stop offset="100%" stop-color="#c3ccd8"/>
          </linearGradient>

          <linearGradient id="flpRimGrad" x1="0" y1="24" x2="880" y2="366" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
            <stop offset="50%" stop-color="#cbd5e1" stop-opacity="0.5"/>
            <stop offset="100%" stop-color="#64748b" stop-opacity="0.85"/>
          </linearGradient>

          <linearGradient id="flpBezelGrad" x1="88" y1="42" x2="548" y2="314" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#1e2430"/>
            <stop offset="50%" stop-color="#12161f"/>
            <stop offset="100%" stop-color="#0b0e14"/>
          </linearGradient>

          <radialGradient id="flpDpadWell" cx="50%" cy="46%" r="55%">
            <stop offset="0%" stop-color="#cfd6e0"/>
            <stop offset="72%" stop-color="#dfe5ee"/>
            <stop offset="100%" stop-color="#b8c2d0"/>
          </radialGradient>

          <linearGradient id="flpBtnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#d8e0ea"/>
          </linearGradient>

          <linearGradient id="flpOrangeRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffa940"/>
            <stop offset="55%" stop-color="#ff8200"/>
            <stop offset="100%" stop-color="#d46200"/>
          </linearGradient>

          <linearGradient id="flpIrGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#2a0a0d"/>
            <stop offset="55%" stop-color="#5a1218"/>
            <stop offset="100%" stop-color="#1c0507"/>
          </linearGradient>

          <radialGradient id="flpIrFlashGrad" cx="30%" cy="50%" r="65%">
            <stop offset="0%" stop-color="#ff3b5c" stop-opacity="0.95"/>
            <stop offset="50%" stop-color="#ef4444" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#ef4444" stop-opacity="0"/>
          </radialGradient>

          <linearGradient id="flpGoldPin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fde68a"/>
            <stop offset="50%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#92400e"/>
          </linearGradient>

          <radialGradient id="flpLedHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#22c55e" stop-opacity="0.95" class="flp-led-stop-0"/>
            <stop offset="45%" stop-color="#22c55e" stop-opacity="0.40" class="flp-led-stop-1"/>
            <stop offset="100%" stop-color="#22c55e" stop-opacity="0" class="flp-led-stop-2"/>
          </radialGradient>
        </defs>

        <!-- ZŁĄCZE GPIO -->
        <g opacity="0.92">
          <rect x="136" y="12" width="380" height="16" rx="4" fill="#181c24" stroke="#334155" stroke-width="1.4"/>
          <g fill="url(#flpGoldPin)">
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

        <!-- WTYK USB-C -->
        <g class="flp-usb-plug" opacity="0.25">
          <rect x="2" y="166" width="26" height="58" rx="6" fill="#1e2430" stroke="#475569" stroke-width="1.6"/>
          <rect x="8" y="178" width="14" height="34" rx="2" fill="#334155"/>
          <line class="flp-usb-line" x1="2" y1="195" x2="26" y2="195" stroke="#ff8200" stroke-width="2.2" stroke-dasharray="3 3" opacity="0.9"/>
        </g>

        <!-- GŁÓWNA OBUDOWA FLIPPER ZERO -->
        <rect x="26" y="24" width="826" height="344" rx="46" fill="url(#flpShellGrad)" stroke="url(#flpRimGrad)" stroke-width="2.6"/>
        <rect x="35" y="33" width="808" height="326" rx="39" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.2"/>

        <!-- OKIENKO IR + BŁYSK TRANSMISJI PODCZERWIENI -->
        <rect x="26" y="114" width="14" height="162" rx="6" fill="url(#flpIrGrad)" stroke="#471016" stroke-width="1.2"/>
        <g class="flp-ir-glow" opacity="0">
          <ellipse cx="26" cy="195" rx="24" ry="82" fill="url(#flpIrFlashGrad)"/>
          <rect x="26" y="128" width="12" height="134" rx="5" fill="#ff3b5c" opacity="0.72"/>
        </g>

        <!-- MASKOWNICA GŁOŚNIKA -->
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

        <!-- FALE BLUETOOTH / SUB-GHZ -->
        <g class="flp-bt-waves" opacity="0" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round" fill="none">
          <path d="M858 172 a22 22 0 0 1 0 46"/>
          <path d="M866 158 a36 36 0 0 1 0 74" opacity="0.6"/>
        </g>

        <!-- RAMKA EKRANU LCD -->
        <rect x="80" y="48" width="484" height="264" rx="22" fill="url(#flpBezelGrad)" stroke="#334155" stroke-width="2"/>
        <rect x="89" y="57" width="466" height="246" rx="15" fill="#0d1118" stroke="#1e293b" stroke-width="1.5"/>
        <rect x="100" y="66" width="444" height="228" rx="8" fill="#ff8a00"/>

        <!-- DIODA LED STANU -->
        <g class="flp-led-group">
          <circle cx="58" cy="76" r="24" fill="url(#flpLedHalo)" class="flp-led-halo"/>
          <circle cx="58" cy="76" r="8.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.6"/>
          <circle cx="58" cy="76" r="5.5" fill="#22c55e" class="flp-led-core"/>
          <circle cx="56" cy="74" r="1.8" fill="#ffffff" opacity="0.85"/>
        </g>

        <!-- D-PAD I INTERAKTYWNE PRZYCISKI -->
        <circle cx="702" cy="182" r="102" fill="url(#flpDpadWell)" stroke="#aeb9c9" stroke-width="2"/>
        <circle cx="702" cy="182" r="95" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.4"/>

        <g class="flp-dpad-arms">
          <g class="flp-btn-hit" data-flp-btn="up" role="button" aria-label="Flipper Góra">
            <path d="M674 96 h56 a12 12 0 0 1 12 12 v34 h-80 v-34 a12 12 0 0 1 12 -12 z" fill="url(#flpBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
            <polygon points="702,110 692,126 712,126" fill="#ff8200"/>
          </g>
          <g class="flp-btn-hit" data-flp-btn="down" role="button" aria-label="Flipper Dół">
            <path d="M662 222 h80 v34 a12 12 0 0 1 -12 12 h-56 a12 12 0 0 1 -12 -12 z" fill="url(#flpBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
            <polygon points="702,254 692,238 712,238" fill="#ff8200"/>
          </g>
          <g class="flp-btn-hit" data-flp-btn="left" role="button" aria-label="Flipper Lewo">
            <path d="M616 154 a12 12 0 0 1 12 -12 h34 v80 h-34 a12 12 0 0 1 -12 -12 z" fill="url(#flpBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
            <polygon points="630,182 646,172 646,192" fill="#ff8200"/>
          </g>
          <g class="flp-btn-hit" data-flp-btn="right" role="button" aria-label="Flipper Prawo">
            <path d="M742 142 h34 a12 12 0 0 1 12 12 v56 a12 12 0 0 1 -12 12 h-34 z" fill="url(#flpBtnGrad)" stroke="#b8c3d2" stroke-width="1.8"/>
            <polygon points="774,182 758,172 758,192" fill="#ff8200"/>
          </g>
        </g>

        <!-- Środkowy przycisk OK -->
        <g class="flp-ok-btn flp-btn-hit" data-flp-btn="ok" role="button" aria-label="Flipper OK">
          <circle cx="702" cy="182" r="39" fill="url(#flpOrangeRing)"/>
          <circle cx="702" cy="182" r="31" fill="url(#flpBtnGrad)" stroke="#f8fafc" stroke-width="1.5"/>
          <circle cx="702" cy="182" r="10" fill="none" stroke="#ff8200" stroke-width="2.6" class="flp-ok-ring"/>
        </g>

        <!-- Przycisk BACK -->
        <g class="flp-back-btn flp-btn-hit" data-flp-btn="back" role="button" aria-label="Flipper Wstecz (Back)">
          <circle cx="792" cy="306" r="34" fill="url(#flpDpadWell)" stroke="#b5c0cf" stroke-width="1.8"/>
          <circle cx="792" cy="306" r="27" fill="url(#flpBtnGrad)" stroke="#ffffff" stroke-width="1.4"/>
          <path d="M783 301 h14 a7 7 0 0 1 0 14 h-11" stroke="#ff8200" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          <polyline points="788,295 781,301 788,307" stroke="#ff8200" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </g>

        <!-- Styki iButton -->
        <g fill="url(#flpGoldPin)" opacity="0.88">
          <rect x="846" y="156" width="6" height="16" rx="2"/>
          <rect x="846" y="187" width="6" height="16" rx="2"/>
          <rect x="846" y="218" width="6" height="16" rx="2"/>
        </g>
      </svg>
    `;
  }

  // =========================================================================
  // 3. STAN INSTANCJI, TRYB PEŁNOEKRANOWY (DESK MODE) I ZDARZENIA OBUDOWY
  // =========================================================================
  let homeMountEl = null;
  let activeDeviceWrap = null;
  let fsActive = false;
  let fsOverlayEl = null;
  let fsStageEl = null;
  let lastBtnActionTs = 0;

  const buttonListeners = new Set();
  const shellClickListeners = new Set();
  const fsListeners = new Set();
  const irFlashTimers = new WeakMap();

  function resolveDeviceWrap(mountEl) {
    if (mountEl) {
      const inside = mountEl.querySelector('.bu-flp-device');
      if (inside) return inside;
    }
    return activeDeviceWrap;
  }

  function onButtonPress(handler) {
    if (typeof handler === 'function') buttonListeners.add(handler);
    return () => buttonListeners.delete(handler);
  }

  function onShellClick(handler) {
    if (typeof handler === 'function') shellClickListeners.add(handler);
    return () => shellClickListeners.delete(handler);
  }

  function onFullscreenChange(handler) {
    if (typeof handler === 'function') fsListeners.add(handler);
    return () => fsListeners.delete(handler);
  }

  function notifyFullscreenChange() {
    fsListeners.forEach((fn) => {
      try { fn(fsActive); } catch (_e) {}
    });
  }

  function dispatchButtonEvent(btnName, isLong) {
    lastBtnActionTs = performance.now();
    const aud = A();
    if (aud && typeof aud.playDpadClick === 'function') {
      aud.playDpadClick();
    }

    if (window.BadUSBFlipperOS && typeof window.BadUSBFlipperOS.handleButton === 'function') {
      window.BadUSBFlipperOS.handleButton(btnName, isLong);
    }

    const hostEl = fsActive && fsStageEl ? fsStageEl : homeMountEl;
    buttonListeners.forEach((fn) => {
      try { fn(btnName, isLong, hostEl); } catch (_e) {}
    });
  }

  function bindShellInteractions(wrap) {
    if (!wrap || wrap.dataset.flpBtnsBound === '1') return;
    wrap.dataset.flpBtnsBound = '1';

    let activeBtnEl = null;
    let longTimer = null;
    let longFired = false;

    const releaseVisual = () => {
      if (longTimer) {
        clearTimeout(longTimer);
        longTimer = null;
      }
      if (activeBtnEl) {
        activeBtnEl.classList.remove('is-pressed');
        activeBtnEl = null;
      }
    };

    wrap.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('[data-flp-btn]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      releaseVisual();

      activeBtnEl = btn;
      longFired = false;
      btn.classList.add('is-pressed');

      const btnName = btn.dataset.flpBtn;
      longTimer = setTimeout(() => {
        longTimer = null;
        longFired = true;
        dispatchButtonEvent(btnName, true);
      }, 520);
    });

    wrap.addEventListener('pointerup', (e) => {
      if (!activeBtnEl) return;
      const btnName = activeBtnEl.dataset.flpBtn;
      const wasLong = longFired;
      releaseVisual();
      if (!wasLong) {
        e.preventDefault();
        e.stopPropagation();
        dispatchButtonEvent(btnName, false);
      }
    });

    wrap.addEventListener('pointerleave', releaseVisual);
    wrap.addEventListener('pointercancel', releaseVisual);

    // Kliknięcie obudowy lub ekranu LCD (poza przyciskami) otwiera tryb pełnoekranowy
    wrap.addEventListener('click', (e) => {
      if (e.target.closest('[data-flp-btn]')) return;
      if (performance.now() - lastBtnActionTs < 240) return;

      shellClickListeners.forEach((fn) => {
        try { fn(e, fsActive); } catch (_err) {}
      });
    });
  }

  function enterFullscreen(overlayEl, stageEl) {
    if (!overlayEl || !stageEl || !activeDeviceWrap) return false;
    if (fsActive) return true;

    fsOverlayEl = overlayEl;
    fsStageEl = stageEl;
    fsActive = true;

    // Przenieś tę samą żywą obudowę DOM do pełnoekranowej sceny (zero resetu stanu OS)
    stageEl.innerHTML = '';
    stageEl.appendChild(activeDeviceWrap);

    overlayEl.classList.add('is-open');
    overlayEl.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('bu-fs-lock');

    const lcd = getLcdCanvas(stageEl);
    if (window.BadUSBFlipperOS && typeof window.BadUSBFlipperOS.attach === 'function') {
      window.BadUSBFlipperOS.attach(stageEl, lcd);
    }

    notifyFullscreenChange();
    return true;
  }

  function exitFullscreen() {
    if (!fsActive) return false;
    fsActive = false;

    if (fsOverlayEl) {
      fsOverlayEl.classList.remove('is-open');
      fsOverlayEl.setAttribute('aria-hidden', 'true');
    }
    document.documentElement.classList.remove('bu-fs-lock');

    // Zwróć obudowę z powrotem do kolumny roboczej
    if (homeMountEl && activeDeviceWrap) {
      homeMountEl.appendChild(activeDeviceWrap);
      const lcd = getLcdCanvas(homeMountEl);
      if (window.BadUSBFlipperOS && typeof window.BadUSBFlipperOS.attach === 'function') {
        window.BadUSBFlipperOS.attach(homeMountEl, lcd);
      }
    }

    notifyFullscreenChange();
    return true;
  }

  function getLcdCanvas(mountEl) {
    const wrap = resolveDeviceWrap(mountEl);
    return wrap ? wrap.querySelector('.bu-flp-lcd') : null;
  }

  function exportLcdPng(mountEl, filename = 'mecepy_flipper_lcd') {
    const lcd = getLcdCanvas(mountEl);
    if (!lcd) return '';
    const clean = String(filename || 'mecepy_flipper_lcd')
      .trim()
      .replace(/\.png$/i, '')
      .replace(/[^a-zA-Z0-9_\-.]/g, '_');
    const finalName = `${clean || 'mecepy_flipper_lcd'}.png`;
    try {
      const url = lcd.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = finalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return finalName;
    } catch (_e) {
      return '';
    }
  }

  function setHardwareIndicators(mountEl, opts = {}) {
    const wrap = resolveDeviceWrap(mountEl);
    if (!wrap) return;

    if (opts.ledColor) {
      const ledCore = wrap.querySelector('.flp-led-core');
      if (ledCore) ledCore.setAttribute('fill', opts.ledColor);
      wrap.querySelectorAll('.flp-led-stop-0, .flp-led-stop-1, .flp-led-stop-2').forEach((st) => {
        st.setAttribute('stop-color', opts.ledColor);
      });
    }

    if (typeof opts.usbVisible === 'boolean') {
      const usbPlug = wrap.querySelector('.flp-usb-plug');
      if (usbPlug) usbPlug.setAttribute('opacity', opts.usbVisible ? '1' : '0.12');
    }

    if (opts.usbLineColor) {
      const usbLine = wrap.querySelector('.flp-usb-line');
      if (usbLine) usbLine.setAttribute('stroke', opts.usbLineColor);
    }

    if (typeof opts.btWaves === 'boolean') {
      const btWaves = wrap.querySelector('.flp-bt-waves');
      if (btWaves) btWaves.setAttribute('opacity', opts.btWaves ? '1' : '0');
    }

    if (opts.okRingColor) {
      const okRing = wrap.querySelector('.flp-ok-ring');
      if (okRing) okRing.setAttribute('stroke', opts.okRingColor);
    }
  }

  function flashIr(mountEl, durationMs = 260) {
    const wrap = resolveDeviceWrap(mountEl);
    if (!wrap) return;
    const glow = wrap.querySelector('.flp-ir-glow');
    if (!glow) return;

    const prevTimer = irFlashTimers.get(wrap);
    if (prevTimer) clearTimeout(prevTimer);

    glow.setAttribute('opacity', '1');
    const tid = setTimeout(() => {
      glow.setAttribute('opacity', '0');
      irFlashTimers.delete(wrap);
    }, Math.max(80, durationMs));
    irFlashTimers.set(wrap, tid);
  }

  // =========================================================================
  // 4. AWARYJNY RENDERER LCD (GDY VIRTUAL FLIPPER OS NIE JEST JESZCZE AKTYWNY)
  // =========================================================================
  const LCD_LOGICAL_W = 512;
  const LCD_LOGICAL_H = 256;

  function truncateStr(str, maxLen) {
    const s = String(str || '');
    return s.length > maxLen ? s.slice(0, Math.max(1, maxLen - 1)) + '…' : s;
  }

  function renderFallbackLcd(canvas, info) {
    if (!canvas) return;
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    const targetW = Math.round(LCD_LOGICAL_W * dpr);
    const targetH = Math.round(LCD_LOGICAL_H * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const W = LCD_LOGICAL_W;
    const H = LCD_LOGICAL_H;
    const dark = '#1a0d00';

    const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 24, W * 0.5, H * 0.5, W * 0.72);
    bg.addColorStop(0, '#ffa424');
    bg.addColorStop(0.65, '#ff8b08');
    bg.addColorStop(1, '#e66e00');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(26, 13, 0, 0.045)';
    for (let x = 0; x < W; x += 4) ctx.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, W, 38);
    ctx.fillStyle = '#ff9814';
    ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText('MECEPY · BADKB v4.0', 14, 20);

    ctx.fillStyle = dark;
    ctx.font = '700 22px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(truncateStr((info.filename || 'payload') + '.txt', 24), 20, 82);
    ctx.font = '600 17px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`OS: ${String(info.os || 'windows').toUpperCase()} | LN: ${info.lineCount || 0}`, 20, 120);
    ctx.fillText('CLICK SHELL TO ZOOM · [OK] MENU', 20, 198);

    ctx.restore();
  }

  // =========================================================================
  // 5. MONTOWANIE I AKTUALIZACJA MODELU FLIPPER ZERO
  // =========================================================================
  function renderFlipperVisual(mountEl, info) {
    if (!mountEl) return;
    homeMountEl = mountEl;

    // Jeśli Flipper jest w trybie pełnoekranowym, nie twórz duplikatu w kolumnie bocznej
    let wrap = resolveDeviceWrap(mountEl);
    if (!wrap) {
      mountEl.innerHTML = `
        <div class="bu-flp-device" style="position:relative;width:100%;max-width:410px;aspect-ratio:880/390;margin:0 auto;" title="Kliknij obudowę lub ekran LCD, aby powiększyć na cały ekran">
          ${buildFlipperShellSvg()}
          <canvas class="bu-flp-lcd" aria-label="Ekran LCD Virtual Flipper OS" style="position:absolute;left:11.36%;top:16.92%;width:50.45%;height:58.46%;border-radius:4px;image-rendering:auto;pointer-events:none;display:block;"></canvas>
        </div>
      `;
      wrap = mountEl.querySelector('.bu-flp-device');
      activeDeviceWrap = wrap;
      bindShellInteractions(wrap);
    }

    let ledColor = info.ledOverride || '#22c55e';
    if (!info.ledOverride) {
      if (info.simRunning) ledColor = '#38bdf8';
      else if ((info.errorCount || 0) > 0) ledColor = '#ef4444';
      else if ((info.warnCount || 0) > 0) ledColor = '#f59e0b';
      else if (info.usbConnected) ledColor = '#14b8a6';
    }

    const isBt = info.headerMode === 'bt';
    const targetHost = fsActive && fsStageEl ? fsStageEl : mountEl;

    setHardwareIndicators(targetHost, {
      ledColor,
      usbVisible: Boolean(info.usbConnected || !isBt),
      usbLineColor: info.usbConnected ? '#22c55e' : '#ff8200',
      btWaves: Boolean(isBt || info.rfActive),
      okRingColor: info.simRunning ? '#38bdf8' : (info.usbConnected ? '#22c55e' : '#ff8200')
    });

    const lcd = getLcdCanvas(targetHost);

    if (window.BadUSBFlipperOS && typeof window.BadUSBFlipperOS.attach === 'function') {
      window.BadUSBFlipperOS.attach(targetHost, lcd, info);
    } else {
      renderFallbackLcd(lcd, info);
    }
  }

  // =========================================================================
  // 6. WEKTOROWY SCHEMAT POŁĄCZENIA (FLIPPER -> USB/BLE -> SYSTEM DOCELOWY)
  // =========================================================================
  function renderConnectionDiagram(mountEl, info) {
    if (!mountEl) return;
    const isBt = info.headerMode === 'bt';
    const osKey = info.os === 'macos' ? 'macos' : (info.os === 'linux' ? 'linux' : 'windows');
    const osNames = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
    const linkLabel = info.usbConnected
      ? (info.usbBatteryPct != null ? `USB LIVE · ${info.usbBatteryPct}%` : 'USB Serial LIVE')
      : (isBt ? (info.btCmd === 'BLE_ID' ? 'Bluetooth BLE' : 'Bluetooth HID') : (info.headerMode === 'usb' ? 'USB (Spoof ID)' : 'USB HID'));
    const linkCol = info.usbConnected ? '#22c55e' : (isBt ? '#38bdf8' : 'var(--bu-accent)');

    let statusText = 'Gotowy';
    let statusCol = '#22c55e';
    if (info.simRunning) { statusText = 'Symulacja'; statusCol = '#38bdf8'; }
    else if ((info.errorCount || 0) > 0) { statusText = `Błędy: ${info.errorCount}`; statusCol = '#ef4444'; }
    else if ((info.warnCount || 0) > 0) { statusText = `Uwagi: ${info.warnCount}`; statusCol = '#f59e0b'; }

    mountEl.innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--text);">
        ${iconSvg('cpu', 15)}
        <span>Flipper</span>
      </span>
      <span style="display:inline-flex;align-items:center;gap:5px;font-family:var(--mono);font-size:0.68rem;color:${linkCol};">
        <span style="display:inline-block;width:9px;height:1.5px;background:currentColor;opacity:0.55;"></span>
        ${iconSvg(info.usbConnected || !isBt ? 'usb' : 'bluetooth', 14)}
        <span>${linkLabel}</span>
        <span style="display:inline-block;width:9px;height:1.5px;background:currentColor;opacity:0.55;"></span>
      </span>
      <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--text);">
        ${iconSvg(osKey, 15)}
        <span>${osNames[osKey]}</span>
      </span>
      <span style="display:inline-flex;align-items:center;gap:5px;padding:2px 6px;border-radius:3px;font-family:var(--mono);font-size:0.66rem;font-weight:700;color:${statusCol};background:rgba(255,255,255,0.035);border:1px solid ${statusCol};">
        <span style="width:6px;height:6px;border-radius:1px;background:${statusCol};"></span>
        ${statusText}
      </span>
    `;
  }

  window.BadUSBGrafika = Object.freeze({
    ICON_PATHS,
    iconSvg,
    hydrateStaticIcons,
    getLcdCanvas,
    exportLcdPng,
    setHardwareIndicators,
    flashIr,
    onButtonPress,
    onShellClick,
    onFullscreenChange,
    enterFullscreen,
    exitFullscreen,
    isFullscreen: () => fsActive,
    renderFlipperVisual,
    renderConnectionDiagram
  });
})();
