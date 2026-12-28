/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v4.0 — Interaktywny Virtual Flipper OS
   Plik: badusb-flipper-os.js (Etap 5/9 v4.0 — Pełny system na LCD 512×256×DPR:
   sterowanie klawiaturą w trybie pełnoekranowym WASD/Strzałki/Enter/Backspace
   z fizycznym podświetleniem przycisków SVG, 5 palet LCD z Stealth Red,
   eksport ekranu LCD do PNG, 13 aplikacji w tym WiFi Marauder ESP32, BadKB
   spięty z edytorem, Sub-GHz, NFC/RFID, Infrared z błyskiem IR, GPIO, Snake)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBFlipperOS
   ========================================================================== */
(function () {
  'use strict';

  const LCD_W = 512;
  const LCD_H = 256;
  const XP_KEY = 'mecepy_flp_os_xp_v1';
  const SNAKE_BEST_KEY = 'mecepy_flp_os_snake_best_v1';
  const PREFS_KEY = 'mecepy_flp_os_prefs_v1';

  function G() { return window.BadUSBGrafika || null; }
  function A() { return window.BadUSBAudio || null; }

  // =========================================================================
  // 1. PALETY PODŚWIETLENIA LCD (5 TRYBÓW) I TRWAŁE USTAWIENIA OS
  // =========================================================================
  const LCD_THEMES = Object.freeze([
    { id: 'amber',   name: 'Amber Classic',  bg0: '#ffa828', bg1: '#ff8a08', bg2: '#e26a00', ink: '#1a0d00', dim: 'rgba(26,13,0,0.48)' },
    { id: 'green',   name: 'Matrix Green',   bg0: '#65f59c', bg1: '#2fd673', bg2: '#1ca856', ink: '#061a0e', dim: 'rgba(6,26,14,0.48)' },
    { id: 'cyan',    name: 'Cyber Ice',      bg0: '#7ce3ff', bg1: '#38bdf8', bg2: '#0ea5e9', ink: '#061420', dim: 'rgba(6,20,32,0.48)' },
    { id: 'red',     name: 'Stealth Red',    bg0: '#ff6b6b', bg1: '#dc2626', bg2: '#991b1b', ink: '#1f0505', dim: 'rgba(31,5,5,0.48)' },
    { id: 'invert',  name: 'Dark Inverted',  bg0: '#1b140d', bg1: '#120d08', bg2: '#090705', ink: '#ff961c', dim: 'rgba(255,150,28,0.48)' }
  ]);

  function loadJson(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      return v != null ? v : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_e) {}
  }

  let xpTotal = Number(loadJson(XP_KEY, 45)) || 45;
  let snakeBest = Number(loadJson(SNAKE_BEST_KEY, 0)) || 0;
  let osPrefs = Object.assign({ themeIdx: 0, gridLines: true }, loadJson(PREFS_KEY, {}));
  if (osPrefs.themeIdx < 0 || osPrefs.themeIdx >= LCD_THEMES.length) osPrefs.themeIdx = 0;

  function getLevelInfo() {
    const lvl = Math.min(30, 1 + Math.floor(xpTotal / 120));
    const curInLvl = xpTotal % 120;
    const pct = Math.min(100, Math.round((curInLvl / 120) * 100));
    let mood = 'Focused';
    if (lvl >= 12) mood = 'Tactical Ghost';
    else if (lvl >= 8) mood = 'Cyber Legend';
    else if (lvl >= 4) mood = 'Pro Operator';
    else if (lvl >= 2) mood = 'Happy';
    return { lvl, xp: xpTotal, nextXp: 120 - curInLvl, pct, mood };
  }

  function addXp(amount = 5) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    if (!n) return;
    xpTotal = Math.min(99999, xpTotal + n);
    saveJson(XP_KEY, xpTotal);
  }

  function getThemeInfo() {
    const cur = LCD_THEMES[osPrefs.themeIdx] || LCD_THEMES[0];
    return Object.assign({ index: osPrefs.themeIdx, count: LCD_THEMES.length }, cur);
  }

  function cycleTheme(delta = 1) {
    osPrefs.themeIdx = (osPrefs.themeIdx + delta + LCD_THEMES.length) % LCD_THEMES.length;
    saveJson(PREFS_KEY, osPrefs);
    const info = getThemeInfo();
    showLcdToast(`LCD: ${info.name}`, 1300);
    drawFrame(performance.now());
    return info;
  }

  // =========================================================================
  // 2. PIKSELOWE BITMAPY I KATALOG 13 APLIKACJI MENU GŁÓWNEGO
  // =========================================================================
  const DOLPHIN_FRAMES = [
    [
      '0000000000011111000000000000',
      '0000000001111111110000000000',
      '0000000111111111111100000000',
      '0000011111111111111110000000',
      '0000111111111111011111100000',
      '0011111111111111111111111100',
      '0111111111111111111111111110',
      '1110011111111111111111100000',
      '0000001111111111111100000000',
      '0000000011100011110000000000',
      '0000000110000000111000000000',
      '0000000000000000011000000000'
    ],
    [
      '0000000000001111100000000000',
      '0000000000111111111000000000',
      '0000000011111111111100000000',
      '0000001111111111111111000000',
      '0000111111111111101111110000',
      '0011111111111111111111111110',
      '0111111111111111111111111100',
      '1100001111111111111111000000',
      '0000000111111111111000000000',
      '0000000001110001110000000000',
      '0000000011000000111000000000',
      '0000000000000000001100000000'
    ]
  ];

  const PIX_LOCK = [
    '00111100',
    '01000010',
    '01000010',
    '11111111',
    '11100111',
    '11100111',
    '11111111',
    '11111111'
  ];

  const PIX_KB = [
    '011111111110',
    '100000000001',
    '101010101001',
    '100000000001',
    '101111111001',
    '011111111110'
  ];

  const MENU_ITEMS = Object.freeze([
    { id: 'badkb',    label: 'BadKB / BadUSB',  tag: 'LIVE', desc: 'Uruchom obecny skrypt' },
    { id: 'subghz',   label: 'Sub-GHz',         tag: 'RF',   desc: 'Analizator 315/433/868' },
    { id: 'wifi',     label: 'WiFi Marauder',   tag: 'ESP',  desc: 'Skaner 2.4 GHz i pakiety' },
    { id: 'nfc',      label: 'NFC 13.56 MHz',   tag: 'TAG',  desc: 'Skanuj i emuluj MIFARE' },
    { id: 'rfid',     label: '125 kHz RFID',    tag: 'LF',   desc: 'Odczyt kart EM4100' },
    { id: 'infrared', label: 'Infrared',        tag: 'IR',   desc: 'Uniwersalny pilot + LED' },
    { id: 'gpio',     label: 'GPIO & LED',      tag: 'PIN',  desc: 'Steruj pinami i diodą' },
    { id: 'ibutton',  label: 'iButton',         tag: '1-W',  desc: 'Klucze Dallas DS1990A' },
    { id: 'u2f',      label: 'U2F Token',       tag: 'KEY',  desc: 'Klucz sprzętowy FIDO' },
    { id: 'browser',  label: 'Browser /ext',    tag: 'SD',   desc: 'Sloty i pliki microSD' },
    { id: 'snake',    label: 'Apps: Snake',     tag: 'GAME', desc: 'Pikselowy Wąż (+XP)' },
    { id: 'settings', label: 'Settings',        tag: 'CFG',  desc: '5 palet LCD, siatka, FW' },
    { id: 'about',    label: 'About / System',  tag: 'v4.0', desc: 'Telemetria i informacje' }
  ]);

  // =========================================================================
  // 3. STAN WEWNĘTRZNY VIRTUAL FLIPPER OS I STAN APLIKACJI
  // =========================================================================
  let mountEl = null;
  let canvasEl = null;
  let rafId = null;
  let lastDrawTs = 0;
  let keyboardForced = false;
  let keyboardBound = false;
  const btnFlashTimers = Object.create(null);

  let callbacks = {
    onRunSimulation: null,
    onStopSimulation: null,
    onConfirmWaitOk: null,
    onLoadSlot: null,
    onLoadSdFile: null,
    onSwitchFw: null,
    onToggleHeaderBt: null,
    onToggleMute: null,
    getSlots: () => [],
    getSdFiles: () => []
  };

  let extInfo = {
    firmware: 'momentum',
    headerMode: 'usb',
    btCmd: 'BT_ID',
    filename: 'payload',
    deviceLabel: 'Default Flipper HID',
    os: 'windows',
    plMode: 'ascii',
    lineCount: 0,
    stepCount: 0,
    totalMs: 0,
    errorCount: 0,
    warnCount: 0,
    usbConnected: false,
    usbDeviceName: '',
    usbBatteryPct: null,
    usbBatteryVolts: null,
    usbSdFreeLabel: '',
    simRunning: false,
    simWaitingOk: false,
    simLine: '',
    simPct: 0,
    simStepIndex: 0
  };

  let prevSimRunning = false;

  const os = {
    screen: 'desktop',
    menuIdx: 0,
    badkbIdx: 0,
    quickIdx: 0,
    browserIdx: 0,
    settingsIdx: 0,
    lockPresses: 0,
    toastMsg: '',
    toastUntil: 0,

    // Sub-GHz
    subMode: 0,
    subFreqIdx: 1,
    subFreqs: ['315.00', '433.92', '868.35'],
    subCaptured: null,

    // WiFi Marauder (ESP32 GPIO Devboard)
    wifiMode: 0, // 0=Scan AP, 1=Channels, 2=Monitor
    wifiSelIdx: 0,
    wifiPktCount: 142,
    wifiAps: [
      { ssid: 'MECEPY_LAB_5G',  ch: 1,  rssi: -41, enc: 'WPA3' },
      { ssid: 'Flipper_AP_24',  ch: 6,  rssi: -54, enc: 'WPA2' },
      { ssid: 'CyberDesk_IoT',  ch: 11, rssi: -68, enc: 'WPA2' },
      { ssid: 'Office_Guest',   ch: 3,  rssi: -76, enc: 'OPEN' },
      { ssid: 'Hidden_Mesh_02', ch: 9,  rssi: -82, enc: 'WPA2' }
    ],

    // NFC / RFID
    nfcScanning: true,
    nfcEmulating: false,
    nfcTag: null,
    rfidScanning: true,
    rfidEmulating: false,
    rfidTag: null,

    // Infrared
    irProfileIdx: 0,
    irProfiles: ['TV Universal', 'Audio Amp', 'Projektor'],
    irBtnIdx: 0,
    irButtons: ['POWER', 'VOL +', 'VOL -', 'MUTE', 'CH +', 'CH -'],
    irLastSent: '',

    // GPIO + kontrola diody LED obudowy
    gpioIdx: 0,
    gpioPins: [
      { name: '3V3', state: true,  fixed: true },
      { name: '5V',  state: false, fixed: false },
      { name: 'PA7', state: false, fixed: false },
      { name: 'PA6', state: true,  fixed: false },
      { name: 'PA4', state: false, fixed: false },
      { name: 'PB3', state: false, fixed: false },
      { name: 'LED', state: true,  isLed: true }
    ],
    ledColors: ['#22c55e', '#ff8200', '#38bdf8', '#a855f7', '#ef4444'],
    ledColorIdx: 0,

    // iButton / U2F
    ibState: 'idle',
    ibKey: '01:A4:7C:22:9F:00:00:5D',
    u2fAuthedUntil: 0,

    // Snake
    snake: {
      cols: 28,
      rows: 11,
      body: [],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: { x: 18, y: 5 },
      score: 0,
      alive: true,
      lastStepTs: 0
    }
  };

  function showLcdToast(msg, ms = 1750) {
    os.toastMsg = String(msg || '');
    os.toastUntil = performance.now() + ms;
  }

  function resetSnake() {
    os.snake.body = [
      { x: 9, y: 5 },
      { x: 8, y: 5 },
      { x: 7, y: 5 },
      { x: 6, y: 5 }
    ];
    os.snake.dir = { x: 1, y: 0 };
    os.snake.nextDir = { x: 1, y: 0 };
    os.snake.score = 0;
    os.snake.alive = true;
    os.snake.lastStepTs = performance.now();
    spawnSnakeFood();
  }

  function spawnSnakeFood() {
    for (let tries = 0; tries < 60; tries++) {
      const fx = Math.floor(Math.random() * os.snake.cols);
      const fy = Math.floor(Math.random() * os.snake.rows);
      if (!os.snake.body.some((p) => p.x === fx && p.y === fy)) {
        os.snake.food = { x: fx, y: fy };
        return;
      }
    }
    os.snake.food = { x: 2, y: 2 };
  }

  function stepSnake(now) {
    const sn = os.snake;
    if (!sn.alive) return;
    const speedMs = Math.max(75, 152 - sn.score * 4);
    if (now - sn.lastStepTs < speedMs) return;
    sn.lastStepTs = now;

    sn.dir = sn.nextDir;
    const head = {
      x: (sn.body[0].x + sn.dir.x + sn.cols) % sn.cols,
      y: (sn.body[0].y + sn.dir.y + sn.rows) % sn.rows
    };

    if (sn.body.some((seg) => seg.x === head.x && seg.y === head.y)) {
      sn.alive = false;
      const aud = A();
      if (aud) aud.playUi('error');
      return;
    }

    sn.body.unshift(head);
    if (head.x === sn.food.x && head.y === sn.food.y) {
      sn.score += 1;
      addXp(5);
      if (sn.score > snakeBest) {
        snakeBest = sn.score;
        saveJson(SNAKE_BEST_KEY, snakeBest);
      }
      spawnSnakeFood();
      const aud = A();
      if (aud) aud.playUi('add');
    } else {
      sn.body.pop();
    }
  }

  function syncShellHardware() {
    const graf = G();
    if (!graf || !mountEl) return;

    const rfScreens = new Set(['subghz', 'wifi', 'nfc', 'rfid']);
    const rfOn = rfScreens.has(os.screen) || extInfo.headerMode === 'bt';

    let ledColor = '#22c55e';
    if (os.screen === 'gpio') {
      ledColor = os.ledColors[os.ledColorIdx];
    } else if (os.screen === 'u2f' && performance.now() < os.u2fAuthedUntil) {
      ledColor = '#22c55e';
    } else if (os.screen === 'u2f' || os.screen === 'wifi') {
      ledColor = '#38bdf8';
    } else if (os.screen === 'subghz' || os.nfcEmulating || os.rfidEmulating) {
      ledColor = '#38bdf8';
    } else if (extInfo.simRunning) {
      ledColor = '#38bdf8';
    } else if ((extInfo.errorCount || 0) > 0) {
      ledColor = '#ef4444';
    } else if ((extInfo.warnCount || 0) > 0) {
      ledColor = '#f59e0b';
    } else if (extInfo.usbConnected) {
      ledColor = '#14b8a6';
    }

    graf.setHardwareIndicators(mountEl, {
      ledColor,
      btWaves: rfOn
    });
  }

  // Wizualne podświetlenie fizycznego przycisku na obudowie SVG (np. przy sterowaniu klawiaturą)
  function flashShellButton(btnName, ms = 135) {
    if (!mountEl || !btnName) return;
    const btnEl = mountEl.querySelector(`[data-flp-btn="${btnName}"]`);
    if (!btnEl) return;

    if (btnFlashTimers[btnName]) clearTimeout(btnFlashTimers[btnName]);
    btnEl.classList.add('is-pressed');
    btnFlashTimers[btnName] = setTimeout(() => {
      btnEl.classList.remove('is-pressed');
      delete btnFlashTimers[btnName];
    }, ms);
  }

  // =========================================================================
  // 4. STEROWANIE KLAWIATURĄ W TRYBIE PEŁNOEKRANOWYM (DESK MODE)
  // =========================================================================
  function isKeyboardControlActive() {
    const graf = G();
    return keyboardForced || Boolean(graf && typeof graf.isFullscreen === 'function' && graf.isFullscreen());
  }

  function bindKeyboardControl() {
    if (keyboardBound) return;
    keyboardBound = true;

    document.addEventListener('keydown', (e) => {
      if (!isKeyboardControlActive()) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target && e.target.closest('input, textarea, select')) return;

      const key = e.key;
      const lower = key.toLowerCase();
      let mapped = null;
      let isLong = false;

      if (key === 'ArrowUp' || lower === 'w') mapped = 'up';
      else if (key === 'ArrowDown' || lower === 's') mapped = 'down';
      else if (key === 'ArrowLeft' || lower === 'a') mapped = 'left';
      else if (key === 'ArrowRight' || lower === 'd') mapped = 'right';
      else if (key === 'Enter' || key === ' ') mapped = 'ok';
      else if (key === 'Backspace') {
        mapped = 'back';
        isLong = Boolean(e.shiftKey);
      }

      if (!mapped) return;
      e.preventDefault();
      e.stopPropagation();

      const aud = A();
      if (aud && typeof aud.playDpadClick === 'function') aud.playDpadClick();
      flashShellButton(mapped, 140);
      handleButton(mapped, isLong);
    });
  }

  function setKeyboardActive(next) {
    keyboardForced = Boolean(next);
  }

  // =========================================================================
  // 5. EKSPORT ZRZUTU EKRANU LCD DO PNG (CZYSTA KLATKA BEZ TOASTA)
  // =========================================================================
  function exportScreenshot(filename = '') {
    if (!canvasEl) return '';
    // Odrysuj czystą klatkę bez tymczasowego komunikatu toast
    const savedToast = os.toastMsg;
    const savedUntil = os.toastUntil;
    os.toastMsg = '';
    os.toastUntil = 0;
    drawFrame(performance.now());

    const baseName = filename || `flipper_${os.screen}_${extInfo.filename || 'lcd'}`;
    let outName = '';
    const graf = G();
    if (graf && typeof graf.exportLcdPng === 'function') {
      outName = graf.exportLcdPng(mountEl, baseName);
    } else {
      try {
        const clean = String(baseName).replace(/[^a-zA-Z0-9_\-.]/g, '_');
        outName = `${clean}.png`;
        const a = document.createElement('a');
        a.download = outName;
        a.href = canvasEl.toDataURL('image/png');
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (_e) {
        outName = '';
      }
    }

    os.toastMsg = savedToast;
    os.toastUntil = savedUntil;
    if (outName) {
      addXp(3);
      showLcdToast('ZAPISANO ZRZUT PNG', 1400);
      drawFrame(performance.now());
    }
    return outName;
  }

  // =========================================================================
  // 6. OBSŁUGA 6 PRZYCISKÓW OBUDOWY (UP / DOWN / LEFT / RIGHT / OK / BACK)
  // =========================================================================
  function getBrowserEntries() {
    const list = [
      { kind: 'current', name: `${extInfo.filename || 'payload'}.txt`, meta: `AKTYWNY · ${extInfo.lineCount} ln` }
    ];
    const slots = typeof callbacks.getSlots === 'function' ? callbacks.getSlots() : [];
    slots.forEach((s) => {
      list.push({ kind: 'slot', id: s.id, name: `${s.name}`, meta: `SLOT · ${s.stepCount || 0} kr.` });
    });
    const sdFiles = typeof callbacks.getSdFiles === 'function' ? callbacks.getSdFiles() : [];
    sdFiles.forEach((f) => {
      list.push({ kind: 'sd', filename: f.name, name: f.name, meta: `SD · ${f.size || 0} B` });
    });
    return list;
  }

  function handleButton(btn, isLong = false) {
    if (extInfo.simRunning) {
      if (btn === 'back') {
        if (typeof callbacks.onStopSimulation === 'function') callbacks.onStopSimulation();
        showLcdToast('Zatrzymano symulacje');
        return;
      }
      if (btn === 'ok' && extInfo.simWaitingOk) {
        if (typeof callbacks.onConfirmWaitOk === 'function') callbacks.onConfirmWaitOk();
        showLcdToast('OK -> Wznowiono');
        return;
      }
      return;
    }

    if (btn === 'back' && isLong && os.screen !== 'locked') {
      os.screen = 'desktop';
      syncShellHardware();
      drawFrame(performance.now());
      return;
    }

    switch (os.screen) {
      case 'locked': {
        if (btn === 'back') {
          os.lockPresses += 1;
          if (os.lockPresses >= 3 || isLong) {
            os.lockPresses = 0;
            os.screen = 'desktop';
            showLcdToast('Odblokowano');
          }
        } else {
          os.lockPresses = 0;
        }
        break;
      }

      case 'desktop': {
        if (btn === 'ok') os.screen = 'menu';
        else if (btn === 'right') os.screen = 'passport';
        else if (btn === 'down') {
          os.browserIdx = 0;
          os.screen = 'browser';
        } else if (btn === 'left') {
          os.quickIdx = 0;
          os.screen = 'quick';
        } else if (btn === 'up') {
          os.lockPresses = 0;
          os.screen = 'locked';
        } else if (btn === 'back') {
          os.screen = 'badkb';
        }
        break;
      }

      case 'passport': {
        if (btn === 'back' || btn === 'left') os.screen = 'desktop';
        else if (btn === 'ok') {
          addXp(5);
          showLcdToast('+5 XP (Delfin szczesliwy)');
        }
        break;
      }

      case 'quick': {
        if (btn === 'back' || btn === 'right') {
          os.screen = 'desktop';
        } else if (btn === 'up') {
          os.quickIdx = (os.quickIdx + 3) % 4;
        } else if (btn === 'down') {
          os.quickIdx = (os.quickIdx + 1) % 4;
        } else if (btn === 'ok') {
          if (os.quickIdx === 0) {
            os.screen = 'badkb';
            if (typeof callbacks.onRunSimulation === 'function') callbacks.onRunSimulation();
          } else if (os.quickIdx === 1) {
            if (typeof callbacks.onToggleHeaderBt === 'function') callbacks.onToggleHeaderBt();
            showLcdToast('Przelaczono USB / BT');
          } else if (os.quickIdx === 2) {
            cycleTheme(1);
          } else {
            os.lockPresses = 0;
            os.screen = 'locked';
          }
        }
        break;
      }

      case 'menu': {
        if (btn === 'up') {
          os.menuIdx = (os.menuIdx - 1 + MENU_ITEMS.length) % MENU_ITEMS.length;
        } else if (btn === 'down') {
          os.menuIdx = (os.menuIdx + 1) % MENU_ITEMS.length;
        } else if (btn === 'back') {
          os.screen = 'desktop';
        } else if (btn === 'ok' || btn === 'right') {
          const item = MENU_ITEMS[os.menuIdx];
          if (item) openApp(item.id);
        }
        break;
      }

      case 'badkb': {
        if (btn === 'back') {
          os.screen = 'menu';
        } else if (btn === 'up') {
          os.badkbIdx = (os.badkbIdx + 2) % 3;
        } else if (btn === 'down') {
          os.badkbIdx = (os.badkbIdx + 1) % 3;
        } else if (btn === 'ok') {
          if (os.badkbIdx === 0) {
            addXp(10);
            if (typeof callbacks.onRunSimulation === 'function') callbacks.onRunSimulation();
          } else if (os.badkbIdx === 1) {
            if (typeof callbacks.onToggleHeaderBt === 'function') callbacks.onToggleHeaderBt();
            showLcdToast('Zmieniono tryb HID');
          } else {
            os.browserIdx = 0;
            os.screen = 'browser';
          }
        }
        break;
      }

      case 'browser': {
        const entries = getBrowserEntries();
        if (btn === 'back') {
          os.screen = 'desktop';
        } else if (btn === 'up') {
          os.browserIdx = (os.browserIdx - 1 + entries.length) % entries.length;
        } else if (btn === 'down') {
          os.browserIdx = (os.browserIdx + 1) % entries.length;
        } else if (btn === 'ok') {
          const chosen = entries[os.browserIdx];
          if (!chosen) break;
          if (chosen.kind === 'current') {
            os.screen = 'badkb';
          } else if (chosen.kind === 'slot' && typeof callbacks.onLoadSlot === 'function') {
            callbacks.onLoadSlot(chosen.id);
            showLcdToast(`Wczytano: ${chosen.name}`);
            os.screen = 'badkb';
          } else if (chosen.kind === 'sd' && typeof callbacks.onLoadSdFile === 'function') {
            callbacks.onLoadSdFile(chosen.filename);
            showLcdToast(`Odczyt SD: ${chosen.filename}`);
            os.screen = 'badkb';
          }
        }
        break;
      }

      case 'subghz': {
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'left') os.subMode = (os.subMode + 2) % 3;
        else if (btn === 'right') os.subMode = (os.subMode + 1) % 3;
        else if (btn === 'up') os.subFreqIdx = (os.subFreqIdx + os.subFreqs.length - 1) % os.subFreqs.length;
        else if (btn === 'down') os.subFreqIdx = (os.subFreqIdx + 1) % os.subFreqs.length;
        else if (btn === 'ok') {
          const hex = Math.floor(0x100000 + Math.random() * 0xEFFFFF).toString(16).toUpperCase();
          os.subCaptured = {
            proto: os.subFreqIdx === 2 ? 'KeeLoq 64b' : 'Princeton 24b',
            freq: `${os.subFreqs[os.subFreqIdx]} MHz`,
            key: `0x${hex}`
          };
          addXp(8);
          if (A()) A().playUi('success');
          showLcdToast(`Przechwycono ${os.subCaptured.key}`);
        }
        break;
      }

      case 'wifi': {
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'left') os.wifiMode = (os.wifiMode + 2) % 3;
        else if (btn === 'right') os.wifiMode = (os.wifiMode + 1) % 3;
        else if (btn === 'up') os.wifiSelIdx = (os.wifiSelIdx - 1 + os.wifiAps.length) % os.wifiAps.length;
        else if (btn === 'down') os.wifiSelIdx = (os.wifiSelIdx + 1) % os.wifiAps.length;
        else if (btn === 'ok') {
          // Odświeżenie skanu RSSI (czysta symulacja laboratoryjna)
          os.wifiAps.forEach((ap) => {
            const delta = Math.floor(Math.random() * 9) - 4;
            ap.rssi = Math.max(-92, Math.min(-32, ap.rssi + delta));
          });
          os.wifiPktCount += 24 + Math.floor(Math.random() * 45);
          addXp(5);
          if (A()) A().playUi('success');
          showLcdToast(`Skan 2.4GHz OK (${os.wifiAps.length} AP)`);
        }
        break;
      }

      case 'nfc': {
        if (btn === 'back') {
          os.nfcEmulating = false;
          os.screen = 'menu';
        } else if (btn === 'ok') {
          if (!os.nfcTag) {
            const uid = Array.from({ length: 7 }, () => Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0')).join(':');
            os.nfcTag = { type: 'MIFARE Classic 1K', uid };
            os.nfcScanning = false;
            addXp(8);
            if (A()) A().playUi('success');
            showLcdToast('Odczytano tag NFC!');
          } else {
            os.nfcEmulating = !os.nfcEmulating;
            showLcdToast(os.nfcEmulating ? 'Emulacja UID aktywna' : 'Zatrzymano emulacje');
          }
        } else if (btn === 'left' || btn === 'right') {
          os.nfcTag = null;
          os.nfcScanning = true;
          os.nfcEmulating = false;
        }
        break;
      }

      case 'rfid': {
        if (btn === 'back') {
          os.rfidEmulating = false;
          os.screen = 'menu';
        } else if (btn === 'ok') {
          if (!os.rfidTag) {
            const uid = Array.from({ length: 5 }, () => Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0')).join(':');
            os.rfidTag = { proto: 'EM4100 (125 kHz)', uid };
            os.rfidScanning = false;
            addXp(6);
            if (A()) A().playUi('success');
            showLcdToast('Odczytano karte RFID!');
          } else {
            os.rfidEmulating = !os.rfidEmulating;
            showLcdToast(os.rfidEmulating ? 'Emulacja 125kHz ON' : 'Emulacja OFF');
          }
        } else if (btn === 'left' || btn === 'right') {
          os.rfidTag = null;
          os.rfidScanning = true;
          os.rfidEmulating = false;
        }
        break;
      }

      case 'infrared': {
        if (btn === 'back') {
          os.screen = 'menu';
        } else if (btn === 'left') {
          os.irProfileIdx = (os.irProfileIdx - 1 + os.irProfiles.length) % os.irProfiles.length;
        } else if (btn === 'right') {
          os.irProfileIdx = (os.irProfileIdx + 1) % os.irProfiles.length;
        } else if (btn === 'up') {
          os.irBtnIdx = (os.irBtnIdx - 1 + os.irButtons.length) % os.irButtons.length;
        } else if (btn === 'down') {
          os.irBtnIdx = (os.irBtnIdx + 1) % os.irButtons.length;
        } else if (btn === 'ok') {
          const cmd = `${os.irProfiles[os.irProfileIdx]} -> ${os.irButtons[os.irBtnIdx]}`;
          os.irLastSent = cmd;
          addXp(4);
          const graf = G();
          if (graf && mountEl) graf.flashIr(mountEl, 340);
          if (A()) A().playUi('toggle');
          showLcdToast(`IR TX: ${os.irButtons[os.irBtnIdx]}`);
        }
        break;
      }

      case 'gpio': {
        if (btn === 'back') {
          os.screen = 'menu';
        } else if (btn === 'left') {
          os.gpioIdx = (os.gpioIdx - 1 + os.gpioPins.length) % os.gpioPins.length;
        } else if (btn === 'right') {
          os.gpioIdx = (os.gpioIdx + 1) % os.gpioPins.length;
        } else if (btn === 'ok' || btn === 'up' || btn === 'down') {
          const pin = os.gpioPins[os.gpioIdx];
          if (pin.isLed) {
            os.ledColorIdx = (os.ledColorIdx + 1) % os.ledColors.length;
            showLcdToast(`LED kolor #${os.ledColorIdx + 1}`);
          } else if (!pin.fixed) {
            pin.state = !pin.state;
            showLcdToast(`${pin.name} -> ${pin.state ? 'HIGH 3.3V' : 'LOW 0V'}`);
          } else {
            showLcdToast('Pin 3V3 staly');
          }
        }
        break;
      }

      case 'ibutton': {
        if (btn === 'back') {
          os.ibState = 'idle';
          os.screen = 'menu';
        } else if (btn === 'ok') {
          if (os.ibState === 'idle') {
            os.ibState = 'read';
            const b = () => Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0');
            os.ibKey = `01:${b()}:${b()}:${b()}:${b()}:00:00:${b()}`;
            addXp(5);
            if (A()) A().playUi('success');
          } else if (os.ibState === 'read') {
            os.ibState = 'emulate';
          } else {
            os.ibState = 'idle';
          }
        }
        break;
      }

      case 'u2f': {
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'ok') {
          os.u2fAuthedUntil = performance.now() + 2200;
          addXp(6);
          if (A()) A().playUi('success');
          showLcdToast('Token U2F potwierdzony!');
        }
        break;
      }

      case 'snake': {
        const sn = os.snake;
        if (btn === 'back') {
          os.screen = 'menu';
        } else if (!sn.alive && btn === 'ok') {
          resetSnake();
        } else if (btn === 'up' && sn.dir.y !== 1) {
          sn.nextDir = { x: 0, y: -1 };
        } else if (btn === 'down' && sn.dir.y !== -1) {
          sn.nextDir = { x: 0, y: 1 };
        } else if (btn === 'left' && sn.dir.x !== 1) {
          sn.nextDir = { x: -1, y: 0 };
        } else if (btn === 'right' && sn.dir.x !== -1) {
          sn.nextDir = { x: 1, y: 0 };
        }
        break;
      }

      case 'settings': {
        if (btn === 'back') {
          os.screen = 'menu';
        } else if (btn === 'up') {
          os.settingsIdx = (os.settingsIdx + 3) % 4;
        } else if (btn === 'down') {
          os.settingsIdx = (os.settingsIdx + 1) % 4;
        } else if (btn === 'ok' || btn === 'left' || btn === 'right') {
          if (os.settingsIdx === 0) {
            cycleTheme(btn === 'left' ? -1 : 1);
          } else if (os.settingsIdx === 1) {
            osPrefs.gridLines = !osPrefs.gridLines;
            saveJson(PREFS_KEY, osPrefs);
          } else if (os.settingsIdx === 2) {
            const list = ['ofw', 'momentum', 'unleashed'];
            const cur = Math.max(0, list.indexOf(extInfo.firmware));
            const nextFw = list[(cur + 1) % list.length];
            if (typeof callbacks.onSwitchFw === 'function') callbacks.onSwitchFw(nextFw);
          } else if (os.settingsIdx === 3) {
            if (typeof callbacks.onToggleMute === 'function') callbacks.onToggleMute();
          }
        }
        break;
      }

      case 'about': {
        if (btn === 'back' || btn === 'ok') os.screen = 'menu';
        break;
      }

      default:
        os.screen = 'desktop';
    }

    syncShellHardware();
    drawFrame(performance.now());
  }

  function openApp(appId) {
    os.screen = appId;
    if (appId === 'snake') resetSnake();
    if (appId === 'browser') os.browserIdx = 0;
    if (appId === 'badkb') os.badkbIdx = 0;
    syncShellHardware();
    drawFrame(performance.now());
  }

  function goHome() {
    os.screen = 'desktop';
    syncShellHardware();
    drawFrame(performance.now());
  }

  // =========================================================================
  // 7. POMOCNIKI RYSOWANIA LCD (512×256 × DPR)
  // =========================================================================
  function trunc(str, maxLen) {
    const s = String(str || '');
    return s.length > maxLen ? s.slice(0, Math.max(1, maxLen - 1)) + '…' : s;
  }

  function drawBitmap(ctx, grid, sx, sy, cell, color) {
    ctx.fillStyle = color;
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        if (row[c] === '1') ctx.fillRect(sx + c * cell, sy + r * cell, cell, cell);
      }
    }
  }

  function drawStatusBar(ctx, th, titleLeft, rightText) {
    ctx.fillStyle = th.ink;
    ctx.fillRect(0, 0, LCD_W, 38);

    ctx.fillStyle = th.bg0;
    ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleLeft, 12, 20);

    ctx.textAlign = 'right';
    ctx.fillText(rightText, LCD_W - 76, 20);
    ctx.textAlign = 'left';

    const batPct = extInfo.usbBatteryPct != null ? extInfo.usbBatteryPct : 92;
    const bars = Math.max(1, Math.min(3, Math.ceil(batPct / 33)));
    ctx.strokeStyle = th.bg0;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(LCD_W - 64, 10, 42, 18);
    ctx.fillStyle = th.bg0;
    ctx.fillRect(LCD_W - 20, 14, 5, 10);
    for (let i = 0; i < bars; i++) {
      ctx.fillRect(LCD_W - 59 + i * 11, 14, 8, 10);
    }
  }

  function drawFooterBar(ctx, th, leftHint, rightHint) {
    ctx.fillStyle = th.dim;
    ctx.fillRect(14, LCD_H - 36, LCD_W - 28, 2);
    ctx.fillStyle = th.ink;
    ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(leftHint, 14, LCD_H - 17);
    if (rightHint) {
      ctx.textAlign = 'right';
      ctx.fillText(rightHint, LCD_W - 14, LCD_H - 17);
      ctx.textAlign = 'left';
    }
  }

  // =========================================================================
  // 8. RENDEROWANIE POSZCZEGÓLNYCH EKRANÓW VIRTUAL FLIPPER OS
  // =========================================================================
  function renderDesktop(ctx, th, now) {
    const d = new Date();
    const clock = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const modeTag = extInfo.usbConnected ? 'USB-CLI' : (extInfo.headerMode === 'bt' ? 'BLE' : 'USB');
    const fwShort = extInfo.firmware === 'ofw' ? 'OFW' : (extInfo.firmware === 'unleashed' ? 'UNLSH' : 'MNTM');
    drawStatusBar(ctx, th, `${fwShort} · ${modeTag}`, clock);

    const frameIdx = Math.floor(now / 520) % DOLPHIN_FRAMES.length;
    const bob = Math.round(Math.sin(now * 0.004) * 5);
    drawBitmap(ctx, DOLPHIN_FRAMES[frameIdx], 28, 72 + bob, 6.2, th.ink);

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(228, 52, 266, 118);

    const fileTxt = trunc(`${extInfo.filename || 'payload'}.txt`, 19);
    ctx.fillStyle = th.ink;
    ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(fileTxt, 240, 74);

    ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`OS: ${String(extInfo.os || 'windows').toUpperCase()} | PL: ${String(extInfo.plMode || 'ascii').toUpperCase()}`, 240, 104);
    ctx.fillText(`LN: ${extInfo.lineCount} | ~${((extInfo.totalMs || 0) / 1000).toFixed(1)}s`, 240, 128);

    const badgeTxt = extInfo.errorCount > 0
      ? `ERR:${extInfo.errorCount}`
      : (extInfo.warnCount > 0 ? `WARN:${extInfo.warnCount}` : 'READY · 40ms');
    ctx.fillRect(240, 142, 146, 20);
    ctx.fillStyle = th.bg0;
    ctx.font = '700 13px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(badgeTxt, 248, 153);

    ctx.fillStyle = th.ink;
    ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('[^] LOCK   [v] /ext   [<] QUICK', 18, 196);
    drawFooterBar(ctx, th, '[OK] MENU (13 APPS)', '[>] PASZPORT · [BACK] BADKB');
  }

  function renderLocked(ctx, th) {
    drawStatusBar(ctx, th, 'FLIPPER LOCKED', 'SAFE');
    drawBitmap(ctx, PIX_LOCK, 224, 64, 8, th.ink);
    ctx.fillStyle = th.ink;
    ctx.textAlign = 'center';
    ctx.font = '700 22px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('EKRAN ZABLOKOWANY', LCD_W / 2, 160);
    ctx.font = '600 16px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`Wcisnij BACK 3 razy (${os.lockPresses}/3)`, LCD_W / 2, 194);
    ctx.textAlign = 'left';
  }

  function renderPassport(ctx, th) {
    const lv = getLevelInfo();
    drawStatusBar(ctx, th, 'PASSPORT', `LVL ${lv.lvl}`);

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 54, 152, 122);
    drawBitmap(ctx, DOLPHIN_FRAMES[0], 28, 86, 4.7, th.ink);

    const name = trunc(extInfo.usbDeviceName || 'Mecepy_FZ', 15);
    ctx.fillStyle = th.ink;
    ctx.font = '700 22px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(name, 186, 72);

    ctx.font = '600 16px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`Nastroj: ${lv.mood}`, 186, 102);
    ctx.fillText(`Poziom:  ${lv.lvl}  (${lv.xp} XP)`, 186, 128);
    ctx.fillText(`Snake:   Best ${snakeBest}`, 186, 154);

    ctx.strokeRect(18, 190, LCD_W - 36, 20);
    ctx.fillRect(22, 194, Math.round(((LCD_W - 44) * lv.pct) / 100), 12);

    drawFooterBar(ctx, th, '[OK] POGLASZCZ (+5 XP)', '[BACK] PULPIT');
  }

  function renderQuickActions(ctx, th) {
    drawStatusBar(ctx, th, 'QUICK ACTIONS', 'MENU');
    const items = [
      'Uruchom symulacje BadKB',
      `Przelacz HID (${extInfo.headerMode === 'bt' ? 'BT -> USB' : 'USB -> BT'})`,
      `Zmien kolor LCD (${getThemeInfo().name})`,
      'Zablokuj Flippera'
    ];
    items.forEach((lbl, i) => {
      const y = 56 + i * 39;
      if (i === os.quickIdx) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(16, y - 15, LCD_W - 32, 32);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.fillStyle = th.ink;
      }
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`${i === os.quickIdx ? '>' : ' '} ${trunc(lbl, 34)}`, 26, y + 1);
    });
    drawFooterBar(ctx, th, '[OK] WYKONAJ', '[BACK] PULPIT');
  }

  function renderMainMenu(ctx, th) {
    drawStatusBar(ctx, th, 'MAIN MENU', `${os.menuIdx + 1}/${MENU_ITEMS.length}`);
    const visible = 4;
    const start = Math.max(0, Math.min(MENU_ITEMS.length - visible, os.menuIdx - 1));

    for (let i = 0; i < visible; i++) {
      const idx = start + i;
      const it = MENU_ITEMS[idx];
      if (!it) continue;
      const y = 52 + i * 41;
      const sel = idx === os.menuIdx;

      if (sel) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(14, y - 4, LCD_W - 38, 36);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.fillStyle = th.ink;
      }

      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`[${it.tag}] ${it.label}`, 24, y + 14);

      if (sel) {
        ctx.textAlign = 'right';
        ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(trunc(it.desc, 22), LCD_W - 34, y + 14);
        ctx.textAlign = 'left';
      }
    }

    const sbX = LCD_W - 14;
    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(sbX, 50, 6, 162);
    const thumbH = Math.max(20, Math.round((162 / MENU_ITEMS.length) * visible));
    const thumbY = 50 + Math.round(((162 - thumbH) * os.menuIdx) / Math.max(1, MENU_ITEMS.length - 1));
    ctx.fillStyle = th.ink;
    ctx.fillRect(sbX, thumbY, 6, thumbH);

    drawFooterBar(ctx, th, '[OK] OTWORZ', '[BACK] PULPIT');
  }

  function renderBadKb(ctx, th, now) {
    const fileLabel = trunc(`${extInfo.filename || 'payload'}.txt`, 24);
    const modeTag = extInfo.headerMode === 'bt' ? 'BLE' : 'USB';
    drawStatusBar(ctx, th, extInfo.simRunning ? 'BADKB · RUNNING' : 'BADKB · PAYLOAD', modeTag);

    if (extInfo.simRunning) {
      ctx.fillStyle = th.ink;
      ctx.font = '700 20px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`FILE: ${fileLabel}`, 18, 66);

      ctx.fillStyle = th.ink;
      ctx.fillRect(16, 88, LCD_W - 32, 42);
      ctx.fillStyle = th.bg0;
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`> ${trunc(extInfo.simLine || 'EXEC', 34)}`, 26, 110);

      if (extInfo.simWaitingOk) {
        const blink = Math.floor(now / 360) % 2 === 0;
        ctx.fillStyle = th.ink;
        if (blink) ctx.fillRect(16, 140, LCD_W - 32, 32);
        ctx.fillStyle = blink ? th.bg0 : th.ink;
        ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('WAIT_FOR_BUTTON -> WCISNIJ [OK]', LCD_W / 2, 157);
        ctx.textAlign = 'left';
      } else {
        const pct = Math.max(0, Math.min(100, Number(extInfo.simPct) || 0));
        ctx.strokeStyle = th.ink;
        ctx.lineWidth = 3;
        ctx.strokeRect(18, 148, LCD_W - 36, 26);
        ctx.fillStyle = th.ink;
        ctx.fillRect(23, 153, Math.round(((LCD_W - 46) * pct) / 100), 16);
      }

      drawFooterBar(ctx, th, `KROK ${extInfo.simStepIndex}/${Math.max(1, extInfo.stepCount)}`, `${Math.round(extInfo.simPct || 0)}% · [BACK] STOP`);
      return;
    }

    drawBitmap(ctx, PIX_KB, 18, 56, 5.2, th.ink);
    ctx.fillStyle = th.ink;
    ctx.font = '700 20px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(fileLabel, 96, 66);
    ctx.font = '600 14px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`HID: ${trunc(extInfo.deviceLabel, 26)}`, 96, 90);

    const actions = [
      'RUN PAYLOAD (Uruchom symulator)',
      `Tryb polaczenia: ${extInfo.headerMode === 'bt' ? 'Bluetooth' : 'USB Cable'}`,
      'Otworz przegladarke /ext/badusb/'
    ];
    actions.forEach((a, i) => {
      const y = 124 + i * 32;
      if (i === os.badkbIdx) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(16, y - 13, LCD_W - 32, 27);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.fillStyle = th.ink;
      }
      ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`${i === os.badkbIdx ? '>' : ' '} ${a}`, 24, y + 1);
    });

    drawFooterBar(ctx, th, '[OK] WYBIERZ', '[BACK] MENU');
  }

  function renderBrowser(ctx, th) {
    const entries = getBrowserEntries();
    if (os.browserIdx >= entries.length) os.browserIdx = 0;
    drawStatusBar(ctx, th, '/ext/badusb/', `${entries.length} PLIK.`);

    const visible = 4;
    const start = Math.max(0, Math.min(Math.max(0, entries.length - visible), os.browserIdx - 1));
    for (let i = 0; i < visible; i++) {
      const idx = start + i;
      const item = entries[idx];
      if (!item) continue;
      const y = 52 + i * 40;
      const sel = idx === os.browserIdx;
      if (sel) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(14, y - 4, LCD_W - 28, 34);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.fillStyle = th.ink;
      }
      ctx.font = '700 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(trunc(item.name, 22), 24, y + 13);
      ctx.textAlign = 'right';
      ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(item.meta, LCD_W - 24, y + 13);
      ctx.textAlign = 'left';
    }

    drawFooterBar(ctx, th, '[OK] WCZYTAJ DO EDYTORA', '[BACK] PULPIT');
  }

  function renderSubGhz(ctx, th, now) {
    const modeNames = ['ANALYZER', 'READ', 'READ RAW'];
    drawStatusBar(ctx, th, `SUB-GHZ · ${modeNames[os.subMode]}`, `${os.subFreqs[os.subFreqIdx]}M`);

    if (os.subMode === 0) {
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(18, 50, LCD_W - 36, 118);
      ctx.fillStyle = th.ink;
      let peakRssi = -92;
      for (let i = 0; i < 24; i++) {
        const wave = Math.abs(Math.sin(now * 0.0042 + i * 0.52) * Math.cos(now * 0.0021 - i * 0.28));
        const h = Math.max(8, Math.round(wave * 98));
        const rssi = -95 + Math.round(wave * 55);
        if (rssi > peakRssi) peakRssi = rssi;
        ctx.fillRect(26 + i * 19, 162 - h, 13, h);
      }
      ctx.font = '700 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`PEAK: ${os.subFreqs[os.subFreqIdx]} MHz   RSSI: ${peakRssi} dBm`, 18, 192);
    } else if (os.subMode === 1) {
      ctx.fillStyle = th.ink;
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`Nasluch: ${os.subFreqs[os.subFreqIdx]} MHz (AM650)`, 18, 72);
      if (os.subCaptured) {
        ctx.strokeStyle = th.ink;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(18, 94, LCD_W - 36, 86);
        ctx.fillText(`PROTO: ${os.subCaptured.proto}`, 30, 120);
        ctx.fillText(`KEY:   ${os.subCaptured.key}`, 30, 152);
      } else {
        ctx.font = '600 16px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Oczekiwanie na sygnal RF...', 18, 126);
        ctx.fillText('Wcisnij [OK], aby zasymulowac odczyt.', 18, 154);
      }
    } else {
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(18, 52, LCD_W - 36, 122);
      ctx.fillStyle = th.ink;
      for (let x = 24; x < LCD_W - 28; x += 10) {
        const v = Math.sin(x * 0.08 + now * 0.01) * Math.sin(x * 0.023 - now * 0.004);
        const h = Math.round(Math.abs(v) * 92);
        ctx.fillRect(x, 113 - h / 2, 6, Math.max(4, h));
      }
      ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`RAW REC · ${os.subFreqs[os.subFreqIdx]} MHz · OK = CAPTURE`, 18, 196);
    }

    drawFooterBar(ctx, th, '[</>] TRYB  [^/v] PASMO', '[OK] CAPTURE');
  }

  function renderWifiMarauder(ctx, th, now) {
    const modeNames = ['SCAN AP', 'CHANNELS', 'PKT MON'];
    drawStatusBar(ctx, th, `ESP32 · ${modeNames[os.wifiMode]}`, '2.4GHz');

    if (os.wifiMode === 0) {
      const visible = 4;
      const start = Math.max(0, Math.min(os.wifiAps.length - visible, os.wifiSelIdx - 1));
      for (let i = 0; i < visible; i++) {
        const idx = start + i;
        const ap = os.wifiAps[idx];
        if (!ap) continue;
        const y = 52 + i * 40;
        const sel = idx === os.wifiSelIdx;
        if (sel) {
          ctx.fillStyle = th.ink;
          ctx.fillRect(14, y - 4, LCD_W - 28, 34);
          ctx.fillStyle = th.bg0;
        } else {
          ctx.fillStyle = th.ink;
        }
        ctx.font = '700 16px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(trunc(ap.ssid, 16), 22, y + 13);
        ctx.textAlign = 'right';
        ctx.font = '600 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`CH${String(ap.ch).padStart(2, '0')} ${ap.rssi}dBm ${ap.enc}`, LCD_W - 22, y + 13);
        ctx.textAlign = 'left';
      }
    } else if (os.wifiMode === 1) {
      // Widmo kanałów WiFi 1..13
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(18, 50, LCD_W - 36, 120);
      ctx.fillStyle = th.ink;
      for (let ch = 1; ch <= 13; ch++) {
        const matching = os.wifiAps.filter((a) => Math.abs(a.ch - ch) <= 1);
        const base = matching.length > 0 ? 0.45 + matching.length * 0.2 : 0.12;
        const jitter = 0.12 * Math.abs(Math.sin(now * 0.005 + ch * 1.1));
        const h = Math.min(104, Math.round((base + jitter) * 96));
        const x = 28 + (ch - 1) * 35;
        ctx.fillRect(x, 166 - h, 24, h);
        ctx.font = '700 12px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(String(ch), x + 5, 188);
      }
    } else {
      // Monitor ramek Beacon / Probe
      const livePkts = os.wifiPktCount + Math.floor((now / 260) % 90);
      ctx.fillStyle = th.ink;
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`PROMISCUOUS MONITOR · CH ${os.wifiAps[os.wifiSelIdx].ch}`, 18, 68);
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(18, 86, LCD_W - 36, 108);
      ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`BEACON FRAMES: ${livePkts}`, 30, 112);
      ctx.fillText(`PROBE REQ:     ${Math.floor(livePkts * 0.34)}`, 30, 138);
      ctx.fillText(`TARGET SSID:   ${trunc(os.wifiAps[os.wifiSelIdx].ssid, 18)}`, 30, 164);
    }

    drawFooterBar(ctx, th, '[</>] TRYB  [^/v] AP', '[OK] SKANUJ');
  }

  function renderNfcOrRfid(ctx, th, now, isNfc) {
    const title = isNfc ? 'NFC · 13.56 MHz' : 'RFID · 125 kHz';
    const tag = isNfc ? os.nfcTag : os.rfidTag;
    const emu = isNfc ? os.nfcEmulating : os.rfidEmulating;
    drawStatusBar(ctx, th, title, emu ? 'EMULATE' : (tag ? 'READ OK' : 'SCAN'));

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 3;
    const cx = 86;
    const cy = 128;
    for (let i = 0; i < 3; i++) {
      const r = 16 + (((now * 0.04) + i * 22) % 62);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = th.ink;
    if (tag) {
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(isNfc ? tag.type : tag.proto, 174, 84);
      ctx.font = '700 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('UID:', 174, 116);
      ctx.fillText(tag.uid, 174, 140);
      ctx.fillRect(174, 158, 224, 28);
      ctx.fillStyle = th.bg0;
      ctx.fillText(emu ? 'EMULACJA AKTYWNA' : '[OK] EMULUJ KARTE', 184, 173);
    } else {
      ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('Przyloz karte / tag...', 174, 102);
      ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('Wcisnij [OK], aby odczytac', 174, 134);
      ctx.fillText('losowy identyfikator UID.', 174, 158);
    }

    drawFooterBar(ctx, th, '[OK] ODCZYT / EMULUJ', '[</>] RESET · [BACK]');
  }

  function renderInfrared(ctx, th) {
    drawStatusBar(ctx, th, 'INFRARED REMOTE', os.irProfiles[os.irProfileIdx].toUpperCase());

    const cols = 3;
    os.irButtons.forEach((lbl, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 18 + col * 162;
      const y = 56 + row * 56;
      const sel = i === os.irBtnIdx;

      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.6;
      if (sel) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(x, y, 150, 44);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.strokeRect(x, y, 150, 44);
        ctx.fillStyle = th.ink;
      }
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, x + 75, y + 23);
      ctx.textAlign = 'left';
    });

    ctx.fillStyle = th.ink;
    ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(os.irLastSent ? `LAST TX: ${os.irLastSent}` : 'Wybierz przycisk i wcisnij [OK] (blysk IR)', 18, 194);
    drawFooterBar(ctx, th, '[</>] URZADZENIE  [OK] WYSLIJ', '[BACK] MENU');
  }

  function renderGpio(ctx, th) {
    drawStatusBar(ctx, th, 'GPIO · PINOUT & LED', '3.3V');

    os.gpioPins.forEach((p, i) => {
      const x = 18 + i * 68;
      const sel = i === os.gpioIdx;
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = sel ? 3.5 : 2;
      ctx.strokeRect(x, 60, 58, 96);

      if (p.state || p.isLed) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(x + 8, 70, 42, 34);
      }

      ctx.fillStyle = (p.state || p.isLed) ? th.bg0 : th.ink;
      ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.isLed ? 'RGB' : (p.state ? 'HI' : 'LO'), x + 29, 88);

      ctx.fillStyle = th.ink;
      ctx.fillText(p.name, x + 29, 134);
      if (sel) ctx.fillText('^', x + 29, 174);
      ctx.textAlign = 'left';
    });

    const activePin = os.gpioPins[os.gpioIdx];
    ctx.fillStyle = th.ink;
    ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
    const desc = activePin.isLed
      ? `Dioda obudowy LED: kolor ${os.ledColorIdx + 1}/${os.ledColors.length} ([OK] zmien)`
      : `Pin ${activePin.name}: stan ${activePin.state ? 'HIGH (3.3V)' : 'LOW (0V)'}`;
    ctx.fillText(desc, 18, 198);

    drawFooterBar(ctx, th, '[</>] PIN   [OK] PRZELACZ', '[BACK] MENU');
  }

  function renderIButton(ctx, th) {
    drawStatusBar(ctx, th, 'iBUTTON · 1-WIRE', os.ibState.toUpperCase());
    ctx.fillStyle = th.ink;
    ctx.font = '700 20px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('Dallas DS1990A (Cyfral)', 20, 78);

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(20, 100, LCD_W - 40, 62);
    ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(os.ibState === 'idle' ? 'WCISNIJ [OK] ABY ODCZYTAC' : os.ibKey, LCD_W / 2, 132);
    ctx.textAlign = 'left';

    ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
    const stMsg = os.ibState === 'emulate'
      ? 'Status: Emulacja klucza na stykach iButton...'
      : (os.ibState === 'read' ? 'Odczytano klucz. Wcisnij [OK], aby emulowac.' : 'Gotowy do odczytu pestki iButton.');
    ctx.fillText(stMsg, 20, 192);
    drawFooterBar(ctx, th, '[OK] ODCZYT / EMULUJ', '[BACK] MENU');
  }

  function renderU2F(ctx, th, now) {
    const authed = now < os.u2fAuthedUntil;
    drawStatusBar(ctx, th, 'U2F · FIDO TOKEN', authed ? 'OK' : 'WAIT');

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 62, LCD_W - 64, 114);

    ctx.fillStyle = th.ink;
    ctx.textAlign = 'center';
    ctx.font = '700 24px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(authed ? 'AUTORYZACJA OK!' : 'WYMAGANE POTWIERDZENIE', LCD_W / 2, 102);
    ctx.font = '600 16px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(authed ? 'Klucz FIDO U2F zaakceptowany (+6 XP)' : 'Wcisnij [OK], aby zatwierdzic logowanie', LCD_W / 2, 144);
    ctx.textAlign = 'left';

    drawFooterBar(ctx, th, '[OK] POTWIERDZ U2F', '[BACK] MENU');
  }

  function renderSnake(ctx, th, now) {
    stepSnake(now);
    const sn = os.snake;
    drawStatusBar(ctx, th, `SNAKE · SCORE: ${sn.score}`, `BEST:${snakeBest}`);

    const cell = 16;
    const ox = 32;
    const oy = 46;
    const gw = sn.cols * cell;
    const gh = sn.rows * cell;

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(ox - 2, oy - 2, gw + 4, gh + 4);

    ctx.fillStyle = th.ink;
    const fPad = (Math.floor(now / 220) % 2 === 0) ? 2 : 4;
    ctx.fillRect(ox + sn.food.x * cell + fPad, oy + sn.food.y * cell + fPad, cell - fPad * 2, cell - fPad * 2);

    sn.body.forEach((seg, idx) => {
      const p = idx === 0 ? 1 : 2;
      ctx.fillRect(ox + seg.x * cell + p, oy + seg.y * cell + p, cell - p * 2, cell - p * 2);
    });

    if (!sn.alive) {
      ctx.fillStyle = th.ink;
      ctx.fillRect(106, 92, 300, 74);
      ctx.fillStyle = th.bg0;
      ctx.textAlign = 'center';
      ctx.font = '700 24px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('GAME OVER', LCD_W / 2, 118);
      ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('[OK] ZAGRAJ PONOWNIE · [BACK]', LCD_W / 2, 148);
      ctx.textAlign = 'left';
    }

    drawFooterBar(ctx, th, 'D-PAD / WASD: STERUJ', '[BACK] WYJDZ');
  }

  function renderSettings(ctx, th) {
    drawStatusBar(ctx, th, 'OS SETTINGS', 'v4.0');
    const curTheme = LCD_THEMES[osPrefs.themeIdx];
    const muted = A() ? A().isMuted() : false;
    const rows = [
      `Kolor LCD:   < ${curTheme.name} >`,
      `Siatka STN:  ${osPrefs.gridLines ? 'WLACZONA' : 'WYLACZONA'}`,
      `Firmware:    ${String(extInfo.firmware || 'momentum').toUpperCase()}`,
      `Dzwiek/SFX:  ${muted ? 'WYCISZONY' : 'WLACZONY'}`
    ];

    rows.forEach((r, i) => {
      const y = 58 + i * 38;
      if (i === os.settingsIdx) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(16, y - 14, LCD_W - 32, 31);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.fillStyle = th.ink;
      }
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`${i === os.settingsIdx ? '>' : ' '} ${r}`, 24, y + 1);
    });

    drawFooterBar(ctx, th, '[OK / </>] ZMIEN', '[BACK] MENU');
  }

  function renderAbout(ctx, th) {
    drawStatusBar(ctx, th, 'ABOUT MECEPY STUDIO', 'v4.0');
    ctx.fillStyle = th.ink;
    ctx.font = '700 20px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('MECEPY BadUSB / BadKB v4.0', 20, 72);
    ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('Autor: Mecepy (by Mecepy Studio)', 20, 102);
    ctx.fillText('Desk Mode (WASD/Strzalki) · 13 Apps', 20, 128);

    if (extInfo.usbConnected) {
      const bat = extInfo.usbBatteryPct != null ? `${extInfo.usbBatteryPct}%` : '--%';
      const sd = extInfo.usbSdFreeLabel || 'OK';
      ctx.fillText(`USB LIVE: ${trunc(extInfo.usbDeviceName || 'Flipper', 14)} · BAT ${bat}`, 20, 158);
      ctx.fillText(`microSD wolne: ${sd} · 40ms SAFE`, 20, 184);
    } else {
      ctx.fillText('Auto-Fix · Smart Paste · PRO · CRC', 20, 158);
      ctx.fillText('URL: mecepy.github.io/BadUSB/', 20, 184);
    }
    drawFooterBar(ctx, th, '100% OFFLINE STUDIO', '[BACK] MENU');
  }

  // =========================================================================
  // 9. GŁÓWNA FUNKCJA RENDEROWANIA KLATKI LCD + PĘTLA ANIMACJI
  // =========================================================================
  function drawFrame(now) {
    if (!canvasEl) return;
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    const tw = Math.round(LCD_W * dpr);
    const thPx = Math.round(LCD_H * dpr);
    if (canvasEl.width !== tw || canvasEl.height !== thPx) {
      canvasEl.width = tw;
      canvasEl.height = thPx;
    }

    const ctx = canvasEl.getContext('2d');
    const th = LCD_THEMES[osPrefs.themeIdx] || LCD_THEMES[0];

    ctx.save();
    ctx.scale(dpr, dpr);

    const bg = ctx.createRadialGradient(LCD_W * 0.5, LCD_H * 0.45, 24, LCD_W * 0.5, LCD_H * 0.5, LCD_W * 0.72);
    bg.addColorStop(0, th.bg0);
    bg.addColorStop(0.65, th.bg1);
    bg.addColorStop(1, th.bg2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    if (osPrefs.gridLines) {
      ctx.fillStyle = 'rgba(26, 13, 0, 0.045)';
      for (let x = 0; x < LCD_W; x += 4) ctx.fillRect(x, 0, 1, LCD_H);
      for (let y = 0; y < LCD_H; y += 4) ctx.fillRect(0, y, LCD_W, 1);
    }

    const activeScreen = extInfo.simRunning ? 'badkb' : os.screen;

    switch (activeScreen) {
      case 'desktop':  renderDesktop(ctx, th, now); break;
      case 'locked':   renderLocked(ctx, th); break;
      case 'passport': renderPassport(ctx, th); break;
      case 'quick':    renderQuickActions(ctx, th); break;
      case 'menu':     renderMainMenu(ctx, th); break;
      case 'badkb':    renderBadKb(ctx, th, now); break;
      case 'browser':  renderBrowser(ctx, th); break;
      case 'subghz':   renderSubGhz(ctx, th, now); break;
      case 'wifi':     renderWifiMarauder(ctx, th, now); break;
      case 'nfc':      renderNfcOrRfid(ctx, th, now, true); break;
      case 'rfid':     renderNfcOrRfid(ctx, th, now, false); break;
      case 'infrared': renderInfrared(ctx, th); break;
      case 'gpio':     renderGpio(ctx, th); break;
      case 'ibutton':  renderIButton(ctx, th); break;
      case 'u2f':      renderU2F(ctx, th, now); break;
      case 'snake':    renderSnake(ctx, th, now); break;
      case 'settings': renderSettings(ctx, th); break;
      case 'about':    renderAbout(ctx, th); break;
      default:         renderDesktop(ctx, th, now);
    }

    if (os.toastMsg && now < os.toastUntil) {
      ctx.fillStyle = th.ink;
      ctx.fillRect(36, LCD_H - 68, LCD_W - 72, 30);
      ctx.strokeStyle = th.bg0;
      ctx.lineWidth = 2;
      ctx.strokeRect(39, LCD_H - 65, LCD_W - 78, 24);
      ctx.fillStyle = th.bg0;
      ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(trunc(os.toastMsg, 34), LCD_W / 2, LCD_H - 53);
      ctx.textAlign = 'left';
    }

    const sheen = ctx.createLinearGradient(0, 0, LCD_W * 0.65, LCD_H * 0.75);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
    sheen.addColorStop(0.46, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, LCD_W, LCD_H);

    ctx.strokeStyle = 'rgba(26, 13, 0, 0.25)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, LCD_W - 4, LCD_H - 4);

    ctx.restore();
  }

  function startLoop() {
    if (rafId !== null) return;
    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || !canvasEl) return;

      const fastScreens = (
        os.screen === 'snake' ||
        os.screen === 'subghz' ||
        os.screen === 'wifi' ||
        os.screen === 'nfc' ||
        os.screen === 'rfid' ||
        extInfo.simRunning
      );
      const minInterval = fastScreens ? 28 : 95;
      if (now - lastDrawTs < minInterval) return;
      lastDrawTs = now;
      drawFrame(now);
    };
    rafId = requestAnimationFrame(tick);
  }

  // =========================================================================
  // 10. API PUBLICZNE DLA badusb-grafika.js I badusb-ui.js
  // =========================================================================
  function attach(mount, canvas, info) {
    mountEl = mount;
    canvasEl = canvas;
    if (info && typeof info === 'object') {
      extInfo = Object.assign({}, extInfo, info);
      if (extInfo.simRunning && !prevSimRunning) {
        os.screen = 'badkb';
      }
      prevSimRunning = Boolean(extInfo.simRunning);
    }
    bindKeyboardControl();
    syncShellHardware();
    drawFrame(performance.now());
    startLoop();
  }

  function setCallbacks(cbObj) {
    if (cbObj && typeof cbObj === 'object') {
      callbacks = Object.assign(callbacks, cbObj);
    }
  }

  window.BadUSBFlipperOS = Object.freeze({
    attach,
    setCallbacks,
    handleButton,
    flashShellButton,
    setKeyboardActive,
    cycleTheme,
    getThemeInfo,
    exportScreenshot,
    openApp,
    goHome,
    addXp,
    getLevelInfo,
    getCurrentScreen: () => os.screen
  });
})();
