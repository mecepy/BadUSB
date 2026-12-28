/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v4.1 — Virtual Flipper OS (Ultimate Edition)
   Plik: badusb-flipper-os.js (Pełna symulacja systemu Flipper Zero na ekranie
   LCD 512×256×DPR: 4 sceny delfina, PIN-Lock, wirtualny system plików /ext,
   BadKB spięty z edytorem, Sub-GHz + TX/Saved, WiFi Marauder ESP32, NFC/RFID
   + Detect Reader, Infrared z nauką i błyskiem IR, GPIO + I2C Scanner + UART,
   iButton, U2F, Apps: Tetris, Snake, Piezo Music Player, Stopwatch/Dice,
   5 palet LCD, pełne sterowanie klawiaturą WASD/Strzałki i zrzut LCD PNG)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBFlipperOS
   ========================================================================== */
(function () {
  'use strict';

  const LCD_W = 512;
  const LCD_H = 256;
  const XP_KEY = 'mecepy_flp_os_xp_v1';
  const SNAKE_BEST_KEY = 'mecepy_flp_os_snake_best_v1';
  const TETRIS_BEST_KEY = 'mecepy_flp_os_tetris_best_v1';
  const PREFS_KEY = 'mecepy_flp_os_prefs_v1';
  const VFS_KEY = 'mecepy_flp_os_vfs_v1';

  function G() { return window.BadUSBGrafika || null; }
  function A() { return window.BadUSBAudio || null; }

  // =========================================================================
  // 1. PALETY PODŚWIETLENIA LCD (5 TRYBÓW), PREFERENCJE I WIRTUALNA KARTA SD
  // =========================================================================
  const LCD_THEMES = Object.freeze([
    { id: 'amber',   name: 'Amber Classic',  bg0: '#ffa828', bg1: '#ff8a08', bg2: '#e26a00', ink: '#1a0d00', dim: 'rgba(26,13,0,0.46)' },
    { id: 'green',   name: 'Matrix Green',   bg0: '#65f59c', bg1: '#2fd673', bg2: '#1ca856', ink: '#061a0e', dim: 'rgba(6,26,14,0.46)' },
    { id: 'cyan',    name: 'Cyber Ice',      bg0: '#7ce3ff', bg1: '#38bdf8', bg2: '#0ea5e9', ink: '#061420', dim: 'rgba(6,20,32,0.46)' },
    { id: 'red',     name: 'Stealth Red',    bg0: '#ff6b6b', bg1: '#dc2626', bg2: '#991b1b', ink: '#1f0505', dim: 'rgba(31,5,5,0.46)' },
    { id: 'invert',  name: 'Dark Inverted',  bg0: '#1b140d', bg1: '#120d08', bg2: '#090705', ink: '#ff961c', dim: 'rgba(255,150,28,0.46)' }
  ]);

  const DESK_SCENES = Object.freeze(['Auto', 'Hacking', 'Radar RF', 'Chilling', 'Music']);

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

  function defaultVfs() {
    return {
      subghz: [
        { name: 'Brama_Garaz.sub', proto: 'Came 12bit', freq: '433.92', key: '0x00000A4F' },
        { name: 'Szlaban_Baza.sub', proto: 'Princeton 24b', freq: '433.92', key: '0x007C91E2' },
        { name: 'Pilot_LED.sub', proto: 'Nice FLO 24b', freq: '868.35', key: '0x00D41B88' }
      ],
      nfc: [
        { name: 'Karta_Biuro.nfc', type: 'MIFARE Classic 1K', uid: '04:A2:7C:19:E8:4B:80', atqa: '00 04', sak: '08' },
        { name: 'Tag_Mecepy.nfc', type: 'NTAG215 (540B)', uid: '04:5E:11:9A:22:C0:01', atqa: '00 44', sak: '00' }
      ],
      rfid: [
        { name: 'Brelok_Klatka.rfid', proto: 'EM4100 (125kHz)', uid: '2A:00:8F:4C:11' },
        { name: 'Wejscie_Lab.rfid', proto: 'HID Prox 26b', uid: '10:04:7B:E2:99' }
      ],
      infrared: [
        { name: 'TV_Power.ir', proto: 'NECext', addr: '0x04 0x00', cmd: '0x08 0x00' },
        { name: 'Audio_Mute.ir', proto: 'Samsung32', addr: '0x07 0x07', cmd: '0x0F 0x00' }
      ],
      ibutton: [
        { name: 'Pestka_Dom.ibtn', proto: 'Dallas DS1990A', key: '01:A4:7C:22:9F:00:00:5D' }
      ]
    };
  }

  let xpTotal = Number(loadJson(XP_KEY, 65)) || 65;
  let snakeBest = Number(loadJson(SNAKE_BEST_KEY, 0)) || 0;
  let tetrisBest = Number(loadJson(TETRIS_BEST_KEY, 0)) || 0;
  let osPrefs = Object.assign({ themeIdx: 0, gridLines: true, deskSceneIdx: 0, pinEnabled: false }, loadJson(PREFS_KEY, {}));
  if (osPrefs.themeIdx < 0 || osPrefs.themeIdx >= LCD_THEMES.length) osPrefs.themeIdx = 0;

  let vfs = Object.assign(defaultVfs(), loadJson(VFS_KEY, {}));
  function persistVfs() { saveJson(VFS_KEY, vfs); }

  function getLevelInfo() {
    const lvl = Math.min(30, 1 + Math.floor(xpTotal / 120));
    const curInLvl = xpTotal % 120;
    const pct = Math.min(100, Math.round((curInLvl / 120) * 100));
    let mood = 'Focused';
    if (lvl >= 14) mood = 'Tactical Ghost';
    else if (lvl >= 9) mood = 'Cyber Legend';
    else if (lvl >= 5) mood = 'Pro Operator';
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
  // 2. PIKSELOWE BITMAPY, LISTY MENU I PIEZO BUZZER TRACKS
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

  const PIX_LAPTOP = [
    '011111111110',
    '010000000010',
    '010110110010',
    '010100000010',
    '011111111110',
    '111111111111'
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

  const DOLPHIN_QUOTES = Object.freeze([
    'Gotowy na HID 40ms!',
    'Wcisnij OK po Menu',
    'Skrypt z CRC OK!',
    'Skanuje 433.92 MHz...',
    'Sprawdz Tetrisa w Apps!',
    'by Mecepy Studio v4.1'
  ]);

  const MENU_ITEMS = Object.freeze([
    { id: 'badkb',       label: 'BadKB / BadUSB',  tag: 'HID',  desc: 'Uruchom obecny skrypt' },
    { id: 'subghz_menu', label: 'Sub-GHz',         tag: 'RF',   desc: 'Read, RAW, Analyzer, Saved' },
    { id: 'wifi',        label: 'WiFi Marauder',   tag: 'ESP',  desc: 'Skaner 2.4 GHz, Kanały, Pkt' },
    { id: 'nfc_menu',    label: 'NFC 13.56 MHz',   tag: 'NFC',  desc: 'Read, Saved, Detect Reader' },
    { id: 'rfid_menu',   label: '125 kHz RFID',    tag: 'LF',   desc: 'Read, Saved, Emulate' },
    { id: 'ir_menu',     label: 'Infrared',        tag: 'IR',   desc: 'Piloty, Learn IR, Saved' },
    { id: 'gpio_menu',   label: 'GPIO & Tools',    tag: 'PIN',  desc: 'Piny, LED RGB, I2C, UART' },
    { id: 'ibutton',     label: 'iButton 1-Wire',  tag: '1-W',  desc: 'Dallas DS1990A + Saved' },
    { id: 'u2f',         label: 'U2F Token',       tag: 'FIDO', desc: 'Klucz sprzętowy FIDO2' },
    { id: 'apps_menu',   label: 'Apps & Games',    tag: 'APPS', desc: 'Tetris, Snake, Music, Stoper' },
    { id: 'browser',     label: 'Archive /ext',    tag: 'SD',   desc: 'Katalogi i zapisane pliki' },
    { id: 'settings',    label: 'Settings',        tag: 'CFG',  desc: 'LCD, Scena, PIN, FW, Audio' },
    { id: 'about',       label: 'About / Power',   tag: 'SYS',  desc: 'Telemetria USB i system' }
  ]);

  const APPS_LIST = Object.freeze([
    { id: 'tetris',    label: 'Tetris (Blocks)', tag: 'GAME', desc: '10×15 + NEXT + Best Score' },
    { id: 'snake',     label: 'Snake Classic',   tag: 'GAME', desc: 'Pikselowy Wąż (+XP)' },
    { id: 'music',     label: 'Music Player',    tag: 'FMF',  desc: 'Piezo Buzzer (5 utworów)' },
    { id: 'stopwatch', label: 'Stoper & Kostki', tag: 'UTIL', desc: 'Pomiar czasu + D6/D20' }
  ]);

  // Melodie Piezo Buzzer (częstotliwość Hz, czas trwania w ms) — mroczne i klasyczne, zero wesołych dzwoneczków
  const BUZZER_TRACKS = Object.freeze([
    {
      name: 'DOOM E1M1 (Piezo Riff)',
      bpm: 185,
      notes: [
        [164.8, 120], [164.8, 120], [329.6, 120], [164.8, 120], [164.8, 120], [293.7, 120], [164.8, 120], [164.8, 120],
        [261.6, 120], [164.8, 120], [164.8, 120], [233.1, 120], [164.8, 120], [164.8, 120], [246.9, 120], [261.6, 120],
        [164.8, 120], [164.8, 120], [329.6, 120], [164.8, 120], [164.8, 120], [293.7, 120], [164.8, 120], [164.8, 120],
        [261.6, 120], [164.8, 120], [164.8, 120], [233.1, 360], [0, 120]
      ]
    },
    {
      name: 'Tetris (Korobeiniki)',
      bpm: 150,
      notes: [
        [329.6, 260], [246.9, 130], [261.6, 130], [293.7, 260], [261.6, 130], [246.9, 130],
        [220.0, 260], [220.0, 130], [261.6, 130], [329.6, 260], [293.7, 130], [261.6, 130],
        [246.9, 390], [261.6, 130], [293.7, 260], [329.6, 260],
        [261.6, 260], [220.0, 260], [220.0, 390], [0, 130]
      ]
    },
    {
      name: 'Dark Cyberpunk Bass',
      bpm: 132,
      notes: [
        [146.8, 150], [146.8, 150], [220.0, 150], [146.8, 150], [233.1, 150], [220.0, 150], [174.6, 150], [146.8, 150],
        [116.5, 150], [116.5, 150], [174.6, 150], [116.5, 150], [220.0, 150], [196.0, 150], [174.6, 150], [164.8, 150]
      ]
    },
    {
      name: 'Imperial March (Low)',
      bpm: 112,
      notes: [
        [220.0, 340], [220.0, 340], [220.0, 340], [174.6, 250], [261.6, 110],
        [220.0, 340], [174.6, 250], [261.6, 110], [220.0, 620], [0, 120],
        [329.6, 340], [329.6, 340], [329.6, 340], [349.2, 250], [261.6, 110],
        [207.7, 340], [174.6, 250], [261.6, 110], [220.0, 620], [0, 140]
      ]
    },
    {
      name: 'Flipper Metal Thrash',
      bpm: 195,
      notes: [
        [146.8, 110], [146.8, 110], [146.8, 110], [155.6, 110], [146.8, 110], [146.8, 110], [196.0, 110], [146.8, 110],
        [146.8, 110], [146.8, 110], [207.7, 110], [196.0, 110], [174.6, 110], [155.6, 110], [146.8, 220], [0, 110]
      ]
    }
  ]);

  // =========================================================================
  // 3. STAN WEWNĘTRZNY VIRTUAL FLIPPER OS I SILNIK TETRISA / BUZZERA
  // =========================================================================
  let mountEl = null;
  let canvasEl = null;
  let rafId = null;
  let lastDrawTs = 0;
  let keyboardForced = false;
  let keyboardBound = false;
  const btnFlashTimers = Object.create(null);

  // Piezo Buzzer Web Audio (osobny, nie koliduje z BadUSBAudio, szanuje mute)
  let piezoCtx = null;
  let piezoTimer = null;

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

  const PIN_CODE = ['up', 'up', 'down', 'right'];

  const os = {
    screen: 'desktop',
    menuIdx: 0,
    subMenuIdx: 0,
    appsIdx: 0,
    badkbIdx: 0,
    quickIdx: 0,
    settingsIdx: 0,
    lockPresses: 0,
    pinInput: [],
    toastMsg: '',
    toastUntil: 0,
    bootQuoteIdx: Math.floor(Math.random() * DOLPHIN_QUOTES.length),

    // Archive / Browser
    browserDir: 'root', // root | badusb | subghz | nfc | rfid | infrared | ibutton
    browserIdx: 0,

    // Sub-GHz
    subMode: 0, // 0=Analyzer, 1=Read, 2=RAW, 3=Saved
    subFreqIdx: 1,
    subFreqs: ['315.00', '433.92', '868.35'],
    subCaptured: null,
    subSavedIdx: 0,
    subTxUntil: 0,
    subRawRecording: false,

    // WiFi Marauder
    wifiMode: 0, // 0=Scan AP, 1=Channels, 2=Packet Mon, 3=Beacon Spam
    wifiSelIdx: 0,
    wifiPktCount: 186,
    wifiSpamActive: false,
    wifiAps: [
      { ssid: 'MECEPY_LAB_5G',  ch: 1,  rssi: -39, enc: 'WPA3' },
      { ssid: 'Flipper_AP_24',  ch: 6,  rssi: -52, enc: 'WPA2' },
      { ssid: 'CyberDesk_IoT',  ch: 11, rssi: -66, enc: 'WPA2' },
      { ssid: 'Piekary_Mesh',   ch: 3,  rssi: -74, enc: 'WPA2' },
      { ssid: 'Guest_OpenNet',  ch: 9,  rssi: -81, enc: 'OPEN' }
    ],

    // NFC
    nfcMode: 0, // 0=Read, 1=Saved, 2=Detect Reader
    nfcTag: null,
    nfcEmulating: false,
    nfcSavedIdx: 0,
    nfcScanProgress: 0,
    nfcNonces: 0,

    // RFID
    rfidMode: 0, // 0=Read, 1=Saved
    rfidTag: null,
    rfidEmulating: false,
    rfidSavedIdx: 0,

    // Infrared
    irMode: 0, // 0=Universal, 1=Learn, 2=Saved
    irProfileIdx: 0,
    irProfiles: ['TV Universal', 'Audio Amp', 'Projektor', 'Klima AC', 'Taśma LED'],
    irBtnIdx: 0,
    irButtons: ['POWER', 'VOL +', 'VOL -', 'MUTE', 'CH +', 'CH -'],
    irAcTemp: 21,
    irLastSent: '',
    irLearned: null,
    irSavedIdx: 0,

    // GPIO
    gpioMode: 0, // 0=Pins/LED, 1=I2C Scanner, 2=UART Console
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
    ledColors: ['#22c55e', '#ff8200', '#38bdf8', '#a855f7', '#ef4444', 'STROBE'],
    ledColorIdx: 0,
    i2cScanned: false,
    i2cFound: [0x20, 0x3C, 0x50, 0x76],
    uartLines: [
      'UART 115200 8N1 READY',
      '[RX] ESP32-S2 Marauder v0.13',
      '[RX] Heap free: 184220 B',
      '[TX] ping -> PONG OK'
    ],

    // iButton & U2F
    ibState: 'idle',
    ibKey: '01:A4:7C:22:9F:00:00:5D',
    ibSavedIdx: 0,
    u2fAuthedUntil: 0,

    // Music Player
    musicIdx: 0,
    musicPlaying: false,
    musicNoteIdx: 0,
    musicCurFreq: 0,

    // Stopwatch & Dice
    swRunning: false,
    swStartTs: 0,
    swAccumMs: 0,
    swLaps: [],
    diceMax: 20,
    diceVal: 20,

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
    },

    // Tetris (10×15)
    tetris: {
      cols: 10,
      rows: 15,
      board: [],
      cur: null,
      nextType: 0,
      score: 0,
      lines: 0,
      level: 1,
      alive: true,
      lastDropTs: 0
    }
  };

  function showLcdToast(msg, ms = 1650) {
    os.toastMsg = String(msg || '');
    os.toastUntil = performance.now() + ms;
  }

  // =========================================================================
  // 4. SILNIK GRY TETRIS (7 FIGUR, ROTACJA Z WALL-KICK, HARD DROP, REKORD)
  // =========================================================================
  const TETRO_SHAPES = Object.freeze([
    [[1, 1, 1, 1]],                       // I
    [[1, 1], [1, 1]],                     // O
    [[0, 1, 0], [1, 1, 1]],               // T
    [[0, 1, 1], [1, 1, 0]],               // S
    [[1, 1, 0], [0, 1, 1]],               // Z
    [[1, 0, 0], [1, 1, 1]],               // J
    [[0, 0, 1], [1, 1, 1]]                // L
  ]);

  function cloneMatrix(m) {
    return m.map((r) => r.slice());
  }

  function rotateMatrixCW(m) {
    const rows = m.length;
    const cols = m[0].length;
    const out = Array.from({ length: cols }, () => new Array(rows).fill(0));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out[c][rows - 1 - r] = m[r][c];
      }
    }
    return out;
  }

  function tetrisCollides(shape, ox, oy) {
    const t = os.tetris;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = ox + c;
        const ny = oy + r;
        if (nx < 0 || nx >= t.cols || ny >= t.rows) return true;
        if (ny >= 0 && t.board[ny][nx]) return true;
      }
    }
    return false;
  }

  function tetrisSpawnPiece() {
    const t = os.tetris;
    const type = t.nextType;
    t.nextType = Math.floor(Math.random() * TETRO_SHAPES.length);
    const shape = cloneMatrix(TETRO_SHAPES[type]);
    const x = Math.floor((t.cols - shape[0].length) / 2);
    const y = 0;
    t.cur = { type, shape, x, y };
    if (tetrisCollides(shape, x, y)) {
      t.alive = false;
      if (A()) A().playUi('error');
    }
  }

  function resetTetris() {
    const t = os.tetris;
    t.board = Array.from({ length: t.rows }, () => new Array(t.cols).fill(0));
    t.score = 0;
    t.lines = 0;
    t.level = 1;
    t.alive = true;
    t.nextType = Math.floor(Math.random() * TETRO_SHAPES.length);
    t.lastDropTs = performance.now();
    tetrisSpawnPiece();
  }

  function tetrisLockAndClear() {
    const t = os.tetris;
    const cur = t.cur;
    if (!cur) return;

    for (let r = 0; r < cur.shape.length; r++) {
      for (let c = 0; c < cur.shape[r].length; c++) {
        if (cur.shape[r][c]) {
          const ny = cur.y + r;
          const nx = cur.x + c;
          if (ny >= 0 && ny < t.rows && nx >= 0 && nx < t.cols) {
            t.board[ny][nx] = 1;
          }
        }
      }
    }

    let cleared = 0;
    for (let r = t.rows - 1; r >= 0; r--) {
      if (t.board[r].every((cell) => cell === 1)) {
        t.board.splice(r, 1);
        t.board.unshift(new Array(t.cols).fill(0));
        cleared += 1;
        r += 1;
      }
    }

    if (cleared > 0) {
      const pts = [0, 100, 300, 500, 800][cleared] || 1000;
      t.score += pts * t.level;
      t.lines += cleared;
      t.level = 1 + Math.floor(t.lines / 6);
      addXp(cleared * 6);
      if (A()) A().playUi('success');
    } else {
      t.score += 10;
    }

    if (t.score > tetrisBest) {
      tetrisBest = t.score;
      saveJson(TETRIS_BEST_KEY, tetrisBest);
    }
    tetrisSpawnPiece();
  }

  function tetrisTryMove(dx, dy) {
    const t = os.tetris;
    if (!t.alive || !t.cur) return false;
    if (!tetrisCollides(t.cur.shape, t.cur.x + dx, t.cur.y + dy)) {
      t.cur.x += dx;
      t.cur.y += dy;
      return true;
    }
    return false;
  }

  function tetrisTryRotate() {
    const t = os.tetris;
    if (!t.alive || !t.cur) return;
    const rot = rotateMatrixCW(t.cur.shape);
    const kicks = [0, -1, 1, -2, 2];
    for (let i = 0; i < kicks.length; i++) {
      if (!tetrisCollides(rot, t.cur.x + kicks[i], t.cur.y)) {
        t.cur.shape = rot;
        t.cur.x += kicks[i];
        return;
      }
    }
  }

  function tetrisHardDrop() {
    const t = os.tetris;
    if (!t.alive || !t.cur) return;
    while (tetrisTryMove(0, 1)) {
      t.score += 2;
    }
    tetrisLockAndClear();
    t.lastDropTs = performance.now();
  }

  function stepTetris(now) {
    const t = os.tetris;
    if (!t.alive || !t.cur) return;
    const interval = Math.max(140, 620 - (t.level - 1) * 65);
    if (now - t.lastDropTs < interval) return;
    t.lastDropTs = now;
    if (!tetrisTryMove(0, 1)) {
      tetrisLockAndClear();
    }
  }

  // =========================================================================
  // 5. SILNIK GRY SNAKE + PIEZO BUZZER MUSIC PLAYER
  // =========================================================================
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
    const speedMs = Math.max(72, 150 - sn.score * 4);
    if (now - sn.lastStepTs < speedMs) return;
    sn.lastStepTs = now;

    sn.dir = sn.nextDir;
    const head = {
      x: (sn.body[0].x + sn.dir.x + sn.cols) % sn.cols,
      y: (sn.body[0].y + sn.dir.y + sn.rows) % sn.rows
    };

    if (sn.body.some((seg) => seg.x === head.x && seg.y === head.y)) {
      sn.alive = false;
      if (A()) A().playUi('error');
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
      if (A()) A().playUi('add');
    } else {
      sn.body.pop();
    }
  }

  function stopPiezoMusic() {
    os.musicPlaying = false;
    os.musicCurFreq = 0;
    if (piezoTimer !== null) {
      clearTimeout(piezoTimer);
      piezoTimer = null;
    }
  }

  function playPiezoTone(freq, durMs) {
    if (!freq || freq <= 0) return;
    if (A() && A().isMuted()) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!piezoCtx) piezoCtx = new AC();
      if (piezoCtx.state === 'suspended') piezoCtx.resume().catch(() => {});

      const now = piezoCtx.currentTime;
      const osc = piezoCtx.createOscillator();
      const flt = piezoCtx.createBiquadFilter();
      const gain = piezoCtx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);

      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1900, now);

      const durSec = Math.max(0.03, (durMs * 0.86) / 1000);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      osc.connect(flt);
      flt.connect(gain);
      gain.connect(piezoCtx.destination);
      osc.start(now);
      osc.stop(now + durSec + 0.02);
    } catch (_e) {}
  }

  function startPiezoMusic() {
    stopPiezoMusic();
    os.musicPlaying = true;
    os.musicNoteIdx = 0;

    const scheduleNext = () => {
      if (!os.musicPlaying || os.screen !== 'music' || document.hidden) {
        stopPiezoMusic();
        return;
      }
      const track = BUZZER_TRACKS[os.musicIdx] || BUZZER_TRACKS[0];
      const pair = track.notes[os.musicNoteIdx % track.notes.length];
      const freq = pair[0];
      const dur = pair[1];
      os.musicCurFreq = freq;
      playPiezoTone(freq, dur);
      os.musicNoteIdx = (os.musicNoteIdx + 1) % track.notes.length;
      piezoTimer = setTimeout(scheduleNext, dur);
    };

    scheduleNext();
  }

  // =========================================================================
  // 6. SYNCHRONIZACJA SPRZĘTOWA OBUDOWY (LED, STROBE, FALE RF, KLAWIATURA)
  // =========================================================================
  function syncShellHardware(now = performance.now()) {
    const graf = G();
    if (!graf || !mountEl) return;

    const rfScreens = new Set(['subghz', 'wifi', 'nfc', 'rfid']);
    const rfOn = rfScreens.has(os.screen) || extInfo.headerMode === 'bt' || now < os.subTxUntil;

    let ledColor = '#22c55e';
    if (os.screen === 'gpio') {
      const c = os.ledColors[os.ledColorIdx];
      if (c === 'STROBE') {
        const pal = ['#ff8200', '#38bdf8', '#22c55e', '#a855f7', '#ef4444'];
        ledColor = pal[Math.floor(now / 190) % pal.length];
      } else {
        ledColor = c;
      }
    } else if (now < os.subTxUntil) {
      ledColor = '#ff8200';
    } else if (os.screen === 'u2f' && now < os.u2fAuthedUntil) {
      ledColor = '#22c55e';
    } else if (os.screen === 'u2f' || os.screen === 'wifi' || os.screen === 'subghz' || os.nfcEmulating || os.rfidEmulating) {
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

      if (A() && typeof A().playDpadClick === 'function') A().playDpadClick();
      flashShellButton(mapped, 140);
      handleButton(mapped, isLong);
    });
  }

  function setKeyboardActive(next) {
    keyboardForced = Boolean(next);
  }

  function exportScreenshot(filename = '') {
    if (!canvasEl) return '';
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
  // 7. POMOCNIKI ARCHIVE / BROWSER (/ext)
  // =========================================================================
  function getBrowserEntries() {
    if (os.browserDir === 'root') {
      const slotsCount = (typeof callbacks.getSlots === 'function' ? callbacks.getSlots().length : 0);
      const sdCount = (typeof callbacks.getSdFiles === 'function' ? callbacks.getSdFiles().length : 0);
      return [
        { kind: 'dir', dir: 'badusb',   name: '/ext/badusb/',   meta: `${1 + slotsCount + sdCount} plik.` },
        { kind: 'dir', dir: 'subghz',   name: '/ext/subghz/',   meta: `${vfs.subghz.length} .sub` },
        { kind: 'dir', dir: 'nfc',      name: '/ext/nfc/',      meta: `${vfs.nfc.length} .nfc` },
        { kind: 'dir', dir: 'rfid',     name: '/ext/rfid/',     meta: `${vfs.rfid.length} .rfid` },
        { kind: 'dir', dir: 'infrared', name: '/ext/infrared/', meta: `${vfs.infrared.length} .ir` },
        { kind: 'dir', dir: 'ibutton',  name: '/ext/ibutton/',  meta: `${vfs.ibutton.length} .ibtn` }
      ];
    }

    if (os.browserDir === 'badusb') {
      const list = [
        { kind: 'current', name: `${extInfo.filename || 'payload'}.txt`, meta: `AKTYWNY · ${extInfo.lineCount} ln` }
      ];
      const slots = typeof callbacks.getSlots === 'function' ? callbacks.getSlots() : [];
      slots.forEach((s) => list.push({ kind: 'slot', id: s.id, name: s.name, meta: `SLOT · ${s.stepCount || 0} kr.` }));
      const sdFiles = typeof callbacks.getSdFiles === 'function' ? callbacks.getSdFiles() : [];
      sdFiles.forEach((f) => list.push({ kind: 'sd', filename: f.name, name: f.name, meta: `SD · ${f.size || 0} B` }));
      return list;
    }

    if (os.browserDir === 'subghz') {
      return vfs.subghz.map((x, i) => ({ kind: 'sub', idx: i, name: x.name, meta: `${x.freq}M` }));
    }
    if (os.browserDir === 'nfc') {
      return vfs.nfc.map((x, i) => ({ kind: 'nfc', idx: i, name: x.name, meta: 'EMULATE' }));
    }
    if (os.browserDir === 'rfid') {
      return vfs.rfid.map((x, i) => ({ kind: 'rfid', idx: i, name: x.name, meta: '125kHz' }));
    }
    if (os.browserDir === 'infrared') {
      return vfs.infrared.map((x, i) => ({ kind: 'ir', idx: i, name: x.name, meta: x.proto }));
    }
    if (os.browserDir === 'ibutton') {
      return vfs.ibutton.map((x, i) => ({ kind: 'ibtn', idx: i, name: x.name, meta: '1-Wire' }));
    }
    return [];
  }

  // =========================================================================
  // 8. OBSŁUGA 6 PRZYCISKÓW OBUDOWY (UP / DOWN / LEFT / RIGHT / OK / BACK)
  // =========================================================================
  function leaveCurrentScreen() {
    if (os.screen === 'music') stopPiezoMusic();
  }

  function openApp(appId) {
    leaveCurrentScreen();
    os.screen = appId;
    os.subMenuIdx = 0;
    if (appId === 'snake') resetSnake();
    if (appId === 'tetris') resetTetris();
    if (appId === 'browser') {
      os.browserDir = 'root';
      os.browserIdx = 0;
    }
    if (appId === 'badkb') os.badkbIdx = 0;
    if (appId === 'apps_menu') os.appsIdx = 0;
    syncShellHardware();
    drawFrame(performance.now());
  }

  function goHome() {
    leaveCurrentScreen();
    os.screen = 'desktop';
    syncShellHardware();
    drawFrame(performance.now());
  }

  function handleButton(btn, isLong = false) {
    // 1. Aktywna symulacja skryptu BadKB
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

    // Długie BACK z dowolnej aplikacji -> szybki powrót na Pulpit
    if (btn === 'back' && isLong && os.screen !== 'locked') {
      goHome();
      return;
    }

    switch (os.screen) {
      case 'locked': {
        if (osPrefs.pinEnabled) {
          if (['up', 'down', 'left', 'right'].includes(btn)) {
            os.pinInput.push(btn);
            if (os.pinInput.length >= PIN_CODE.length) {
              const ok = PIN_CODE.every((v, i) => os.pinInput[i] === v);
              os.pinInput = [];
              if (ok) {
                os.screen = 'desktop';
                if (A()) A().playUi('success');
                showLcdToast('PIN OK · Odblokowano');
              } else {
                if (A()) A().playUi('error');
                showLcdToast('Bledny PIN! (^ ^ v >)');
              }
            }
          } else if (btn === 'back' && isLong) {
            os.pinInput = [];
            os.screen = 'desktop';
            showLcdToast('Odblokowano awaryjnie');
          }
        } else {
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
        }
        break;
      }

      case 'desktop': {
        if (btn === 'ok') os.screen = 'menu';
        else if (btn === 'right') os.screen = 'passport';
        else if (btn === 'down') {
          os.browserDir = 'badusb';
          os.browserIdx = 0;
          os.screen = 'browser';
        } else if (btn === 'left') {
          os.quickIdx = 0;
          os.screen = 'quick';
        } else if (btn === 'up') {
          os.lockPresses = 0;
          os.pinInput = [];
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
          os.bootQuoteIdx = (os.bootQuoteIdx + 1) % DOLPHIN_QUOTES.length;
          showLcdToast('+5 XP · Delfin zadowolony');
        }
        break;
      }

      case 'quick': {
        if (btn === 'back' || btn === 'right') os.screen = 'desktop';
        else if (btn === 'up') os.quickIdx = (os.quickIdx + 4) % 5;
        else if (btn === 'down') os.quickIdx = (os.quickIdx + 1) % 5;
        else if (btn === 'ok') {
          if (os.quickIdx === 0) {
            os.screen = 'badkb';
            if (typeof callbacks.onRunSimulation === 'function') callbacks.onRunSimulation();
          } else if (os.quickIdx === 1) {
            if (typeof callbacks.onToggleHeaderBt === 'function') callbacks.onToggleHeaderBt();
            showLcdToast('Przelaczono USB / BT');
          } else if (os.quickIdx === 2) {
            cycleTheme(1);
          } else if (os.quickIdx === 3) {
            openApp('tetris');
          } else {
            os.lockPresses = 0;
            os.pinInput = [];
            os.screen = 'locked';
          }
        }
        break;
      }

      case 'menu': {
        if (btn === 'up') os.menuIdx = (os.menuIdx - 1 + MENU_ITEMS.length) % MENU_ITEMS.length;
        else if (btn === 'down') os.menuIdx = (os.menuIdx + 1) % MENU_ITEMS.length;
        else if (btn === 'back') os.screen = 'desktop';
        else if (btn === 'ok' || btn === 'right') {
          const it = MENU_ITEMS[os.menuIdx];
          if (it) openApp(it.id);
        }
        break;
      }

      // --- PODMENU: SUB-GHZ ---
      case 'subghz_menu': {
        const count = 4;
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'up') os.subMenuIdx = (os.subMenuIdx + count - 1) % count;
        else if (btn === 'down') os.subMenuIdx = (os.subMenuIdx + 1) % count;
        else if (btn === 'ok' || btn === 'right') {
          os.subMode = os.subMenuIdx;
          os.screen = 'subghz';
        }
        break;
      }

      case 'subghz': {
        if (btn === 'back') {
          os.subRawRecording = false;
          os.screen = 'subghz_menu';
        } else if (os.subMode === 3) {
          // Saved .sub
          const list = vfs.subghz;
          if (btn === 'up' && list.length) os.subSavedIdx = (os.subSavedIdx + list.length - 1) % list.length;
          else if (btn === 'down' && list.length) os.subSavedIdx = (os.subSavedIdx + 1) % list.length;
          else if (btn === 'ok' && list[os.subSavedIdx]) {
            const sig = list[os.subSavedIdx];
            os.subTxUntil = performance.now() + 950;
            addXp(4);
            if (A()) A().playUi('toggle');
            showLcdToast(`TX ${sig.freq}MHz -> ${sig.key}`);
          }
        } else if (btn === 'left') {
          os.subMode = (os.subMode + 3) % 4;
        } else if (btn === 'right') {
          os.subMode = (os.subMode + 1) % 4;
        } else if (btn === 'up') {
          os.subFreqIdx = (os.subFreqIdx + os.subFreqs.length - 1) % os.subFreqs.length;
        } else if (btn === 'down') {
          os.subFreqIdx = (os.subFreqIdx + 1) % os.subFreqs.length;
        } else if (btn === 'ok') {
          if (os.subMode === 2) {
            os.subRawRecording = !os.subRawRecording;
            showLcdToast(os.subRawRecording ? 'RAW REC: Nagrywanie...' : 'RAW Zatrzymano');
          } else if (os.subMode === 1 && os.subCaptured) {
            // Zapisz do /ext/subghz/
            const name = `Cap_${os.subCaptured.key.slice(-4)}.sub`;
            vfs.subghz.unshift({ name, proto: os.subCaptured.proto, freq: os.subFreqs[os.subFreqIdx], key: os.subCaptured.key });
            if (vfs.subghz.length > 12) vfs.subghz.pop();
            persistVfs();
            addXp(10);
            if (A()) A().playUi('success');
            showLcdToast(`Zapisano ${name}!`);
            os.subCaptured = null;
          } else {
            const protos = ['Came 12bit', 'Princeton 24b', 'Nice FLO 24b', 'KeeLoq 64b'];
            const hex = Math.floor(0x100000 + Math.random() * 0xEFFFFF).toString(16).toUpperCase();
            os.subCaptured = {
              proto: protos[Math.floor(Math.random() * protos.length)],
              freq: `${os.subFreqs[os.subFreqIdx]} MHz`,
              key: `0x${hex}`
            };
            os.subMode = 1;
            addXp(8);
            if (A()) A().playUi('success');
            showLcdToast(`Odczytano! [OK] Zapisz`);
          }
        }
        break;
      }

      // --- PODMENU: NFC ---
      case 'nfc_menu': {
        const count = 3;
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'up') os.subMenuIdx = (os.subMenuIdx + count - 1) % count;
        else if (btn === 'down') os.subMenuIdx = (os.subMenuIdx + 1) % count;
        else if (btn === 'ok' || btn === 'right') {
          os.nfcMode = os.subMenuIdx;
          os.nfcEmulating = false;
          os.screen = 'nfc';
        }
        break;
      }

      case 'nfc': {
        if (btn === 'back') {
          os.nfcEmulating = false;
          os.screen = 'nfc_menu';
        } else if (os.nfcMode === 1) {
          const list = vfs.nfc;
          if (btn === 'up' && list.length) { os.nfcSavedIdx = (os.nfcSavedIdx + list.length - 1) % list.length; os.nfcEmulating = false; }
          else if (btn === 'down' && list.length) { os.nfcSavedIdx = (os.nfcSavedIdx + 1) % list.length; os.nfcEmulating = false; }
          else if (btn === 'ok' && list[os.nfcSavedIdx]) {
            os.nfcEmulating = !os.nfcEmulating;
            if (A()) A().playUi('toggle');
            showLcdToast(os.nfcEmulating ? `Emulacja: ${list[os.nfcSavedIdx].name}` : 'Emulacja STOP');
          }
        } else if (os.nfcMode === 2) {
          if (btn === 'ok') {
            os.nfcNonces += 1;
            addXp(6);
            if (A()) A().playUi('success');
            showLcdToast(`MfKey32: zebrano nonce #${os.nfcNonces}`);
          }
        } else {
          if (btn === 'ok') {
            if (!os.nfcTag) {
              const types = [
                { type: 'MIFARE Classic 1K', atqa: '00 04', sak: '08' },
                { type: 'NTAG215 (540B)', atqa: '00 44', sak: '00' },
                { type: 'MIFARE DESFire EV2', atqa: '03 44', sak: '20' }
              ];
              const pick = types[Math.floor(Math.random() * types.length)];
              const uid = Array.from({ length: 7 }, () => Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0')).join(':');
              os.nfcTag = Object.assign({ uid }, pick);
              addXp(8);
              if (A()) A().playUi('success');
              showLcdToast('Tag OK · [OK] Zapisz / [>] Emu');
            } else {
              const name = `Tag_${os.nfcTag.uid.slice(-5).replace(':', '')}.nfc`;
              vfs.nfc.unshift(Object.assign({ name }, os.nfcTag));
              if (vfs.nfc.length > 10) vfs.nfc.pop();
              persistVfs();
              addXp(8);
              if (A()) A().playUi('success');
              showLcdToast(`Zapisano ${name}!`);
              os.nfcTag = null;
            }
          } else if (btn === 'right' && os.nfcTag) {
            os.nfcEmulating = !os.nfcEmulating;
            showLcdToast(os.nfcEmulating ? 'Emulacja UID ON' : 'Emulacja OFF');
          } else if (btn === 'left') {
            os.nfcTag = null;
            os.nfcEmulating = false;
          }
        }
        break;
      }

      // --- PODMENU: RFID 125 kHz ---
      case 'rfid_menu': {
        const count = 2;
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'up') os.subMenuIdx = (os.subMenuIdx + count - 1) % count;
        else if (btn === 'down') os.subMenuIdx = (os.subMenuIdx + 1) % count;
        else if (btn === 'ok' || btn === 'right') {
          os.rfidMode = os.subMenuIdx;
          os.rfidEmulating = false;
          os.screen = 'rfid';
        }
        break;
      }

      case 'rfid': {
        if (btn === 'back') {
          os.rfidEmulating = false;
          os.screen = 'rfid_menu';
        } else if (os.rfidMode === 1) {
          const list = vfs.rfid;
          if (btn === 'up' && list.length) { os.rfidSavedIdx = (os.rfidSavedIdx + list.length - 1) % list.length; os.rfidEmulating = false; }
          else if (btn === 'down' && list.length) { os.rfidSavedIdx = (os.rfidSavedIdx + 1) % list.length; os.rfidEmulating = false; }
          else if (btn === 'ok' && list[os.rfidSavedIdx]) {
            os.rfidEmulating = !os.rfidEmulating;
            showLcdToast(os.rfidEmulating ? 'Emulacja 125kHz ON' : 'Emulacja OFF');
          }
        } else {
          if (btn === 'ok') {
            if (!os.rfidTag) {
              const protos = ['EM4100 (125kHz)', 'HID Prox 26b', 'Indala 26b'];
              const uid = Array.from({ length: 5 }, () => Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0')).join(':');
              os.rfidTag = { proto: protos[Math.floor(Math.random() * protos.length)], uid };
              addXp(6);
              if (A()) A().playUi('success');
              showLcdToast('Karta OK · [OK] Zapisz');
            } else {
              const name = `Key_${os.rfidTag.uid.slice(-5).replace(':', '')}.rfid`;
              vfs.rfid.unshift(Object.assign({ name }, os.rfidTag));
              if (vfs.rfid.length > 10) vfs.rfid.pop();
              persistVfs();
              addXp(6);
              showLcdToast(`Zapisano ${name}!`);
              os.rfidTag = null;
            }
          } else if (btn === 'right' && os.rfidTag) {
            os.rfidEmulating = !os.rfidEmulating;
          } else if (btn === 'left') {
            os.rfidTag = null;
            os.rfidEmulating = false;
          }
        }
        break;
      }

      // --- PODMENU: INFRARED ---
      case 'ir_menu': {
        const count = 3;
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'up') os.subMenuIdx = (os.subMenuIdx + count - 1) % count;
        else if (btn === 'down') os.subMenuIdx = (os.subMenuIdx + 1) % count;
        else if (btn === 'ok' || btn === 'right') {
          os.irMode = os.subMenuIdx;
          os.screen = 'infrared';
        }
        break;
      }

      case 'infrared': {
        const triggerIrTx = (label) => {
          os.irLastSent = label;
          addXp(4);
          if (G() && mountEl) G().flashIr(mountEl, 340);
          if (A()) A().playUi('toggle');
          showLcdToast(`IR TX: ${label}`);
        };

        if (btn === 'back') {
          os.screen = 'ir_menu';
        } else if (os.irMode === 1) {
          // Learn New Remote
          if (btn === 'ok') {
            if (!os.irLearned) {
              const protos = ['NECext', 'Samsung32', 'SonySIRC', 'RC5'];
              const hex2 = () => '0x' + Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0');
              os.irLearned = { proto: protos[Math.floor(Math.random() * protos.length)], addr: `${hex2()} 0x00`, cmd: `${hex2()} 0x00` };
              addXp(7);
              if (A()) A().playUi('success');
              showLcdToast('Przechwycono IR! [OK] Zapisz');
            } else {
              const name = `Rem_${os.irLearned.cmd.slice(2, 4)}.ir`;
              vfs.infrared.unshift(Object.assign({ name }, os.irLearned));
              if (vfs.infrared.length > 10) vfs.infrared.pop();
              persistVfs();
              showLcdToast(`Zapisano ${name}!`);
              os.irLearned = null;
            }
          } else if (btn === 'left' || btn === 'right') {
            os.irLearned = null;
          }
        } else if (os.irMode === 2) {
          const list = vfs.infrared;
          if (btn === 'up' && list.length) os.irSavedIdx = (os.irSavedIdx + list.length - 1) % list.length;
          else if (btn === 'down' && list.length) os.irSavedIdx = (os.irSavedIdx + 1) % list.length;
          else if (btn === 'ok' && list[os.irSavedIdx]) {
            triggerIrTx(list[os.irSavedIdx].name);
          }
        } else {
          // Universal Remote
          if (btn === 'left') os.irProfileIdx = (os.irProfileIdx + os.irProfiles.length - 1) % os.irProfiles.length;
          else if (btn === 'right') os.irProfileIdx = (os.irProfileIdx + 1) % os.irProfiles.length;
          else if (btn === 'up') os.irBtnIdx = (os.irBtnIdx + os.irButtons.length - 1) % os.irButtons.length;
          else if (btn === 'down') os.irBtnIdx = (os.irBtnIdx + 1) % os.irButtons.length;
          else if (btn === 'ok') {
            const prof = os.irProfiles[os.irProfileIdx];
            const bLbl = os.irButtons[os.irBtnIdx];
            if (os.irProfileIdx === 3) {
              if (bLbl === 'VOL +') os.irAcTemp = Math.min(30, os.irAcTemp + 1);
              else if (bLbl === 'VOL -') os.irAcTemp = Math.max(16, os.irAcTemp - 1);
              triggerIrTx(`AC ${os.irAcTemp}C (${bLbl})`);
            } else {
              triggerIrTx(`${prof} -> ${bLbl}`);
            }
          }
        }
        break;
      }

      // --- PODMENU: GPIO & HARDWARE ---
      case 'gpio_menu': {
        const count = 3;
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'up') os.subMenuIdx = (os.subMenuIdx + count - 1) % count;
        else if (btn === 'down') os.subMenuIdx = (os.subMenuIdx + 1) % count;
        else if (btn === 'ok' || btn === 'right') {
          os.gpioMode = os.subMenuIdx;
          os.screen = 'gpio';
        }
        break;
      }

      case 'gpio': {
        if (btn === 'back') {
          os.screen = 'gpio_menu';
        } else if (os.gpioMode === 1) {
          if (btn === 'ok') {
            os.i2cScanned = true;
            addXp(5);
            if (A()) A().playUi('success');
            showLcdToast(`I2C: znaleziono ${os.i2cFound.length} urz.`);
          }
        } else if (os.gpioMode === 2) {
          if (btn === 'ok') {
            const msgs = [
              '[TX] AT+INFO -> OK 240MHz',
              '[RX] BME280: 23.4C 48%RH',
              '[RX] BUS 3.3V STABLE',
              '[TX] status -> READY'
            ];
            os.uartLines.push(msgs[Math.floor(Math.random() * msgs.length)]);
            if (os.uartLines.length > 5) os.uartLines.shift();
            if (A()) A().playUi('click');
          }
        } else {
          if (btn === 'left') os.gpioIdx = (os.gpioIdx + os.gpioPins.length - 1) % os.gpioPins.length;
          else if (btn === 'right') os.gpioIdx = (os.gpioIdx + 1) % os.gpioPins.length;
          else if (btn === 'ok' || btn === 'up' || btn === 'down') {
            const pin = os.gpioPins[os.gpioIdx];
            if (pin.isLed) {
              os.ledColorIdx = (os.ledColorIdx + 1) % os.ledColors.length;
              const col = os.ledColors[os.ledColorIdx];
              showLcdToast(col === 'STROBE' ? 'LED: TRYB STROBE!' : `LED kolor #${os.ledColorIdx + 1}`);
            } else if (!pin.fixed) {
              pin.state = !pin.state;
              showLcdToast(`${pin.name} -> ${pin.state ? 'HIGH 3.3V' : 'LOW 0V'}`);
            } else {
              showLcdToast('Pin 3V3 staly');
            }
          }
        }
        break;
      }

      // --- WIFI MARAUDER ---
      case 'wifi': {
        if (btn === 'back') {
          os.wifiSpamActive = false;
          os.screen = 'menu';
        } else if (btn === 'left') {
          os.wifiMode = (os.wifiMode + 3) % 4;
        } else if (btn === 'right') {
          os.wifiMode = (os.wifiMode + 1) % 4;
        } else if (btn === 'up') {
          os.wifiSelIdx = (os.wifiSelIdx + os.wifiAps.length - 1) % os.wifiAps.length;
        } else if (btn === 'down') {
          os.wifiSelIdx = (os.wifiSelIdx + 1) % os.wifiAps.length;
        } else if (btn === 'ok') {
          if (os.wifiMode === 3) {
            os.wifiSpamActive = !os.wifiSpamActive;
            showLcdToast(os.wifiSpamActive ? 'Lab Beacon Sim: ON' : 'Lab Beacon Sim: OFF');
          } else {
            os.wifiAps.forEach((ap) => {
              ap.rssi = Math.max(-92, Math.min(-32, ap.rssi + (Math.floor(Math.random() * 9) - 4)));
            });
            os.wifiPktCount += 31 + Math.floor(Math.random() * 52);
            addXp(5);
            if (A()) A().playUi('success');
            showLcdToast(`Skan 2.4GHz OK (${os.wifiAps.length} AP)`);
          }
        }
        break;
      }

      // --- BADKB ---
      case 'badkb': {
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'up') os.badkbIdx = (os.badkbIdx + 2) % 3;
        else if (btn === 'down') os.badkbIdx = (os.badkbIdx + 1) % 3;
        else if (btn === 'ok') {
          if (os.badkbIdx === 0) {
            addXp(10);
            if (typeof callbacks.onRunSimulation === 'function') callbacks.onRunSimulation();
          } else if (os.badkbIdx === 1) {
            if (typeof callbacks.onToggleHeaderBt === 'function') callbacks.onToggleHeaderBt();
            showLcdToast('Zmieniono tryb HID');
          } else {
            os.browserDir = 'badusb';
            os.browserIdx = 0;
            os.screen = 'browser';
          }
        }
        break;
      }

      // --- ARCHIVE / BROWSER ---
      case 'browser': {
        const entries = getBrowserEntries();
        if (btn === 'back') {
          if (os.browserDir !== 'root') {
            os.browserDir = 'root';
            os.browserIdx = 0;
          } else {
            os.screen = 'desktop';
          }
        } else if (btn === 'up' && entries.length) {
          os.browserIdx = (os.browserIdx + entries.length - 1) % entries.length;
        } else if (btn === 'down' && entries.length) {
          os.browserIdx = (os.browserIdx + 1) % entries.length;
        } else if (btn === 'ok' && entries[os.browserIdx]) {
          const ch = entries[os.browserIdx];
          if (ch.kind === 'dir') {
            os.browserDir = ch.dir;
            os.browserIdx = 0;
          } else if (ch.kind === 'current') {
            os.screen = 'badkb';
          } else if (ch.kind === 'slot' && typeof callbacks.onLoadSlot === 'function') {
            callbacks.onLoadSlot(ch.id);
            showLcdToast(`Wczytano: ${ch.name}`);
            os.screen = 'badkb';
          } else if (ch.kind === 'sd' && typeof callbacks.onLoadSdFile === 'function') {
            callbacks.onLoadSdFile(ch.filename);
            showLcdToast(`Odczyt SD: ${ch.filename}`);
            os.screen = 'badkb';
          } else if (ch.kind === 'sub') {
            os.subMode = 3;
            os.subSavedIdx = ch.idx;
            os.screen = 'subghz';
          } else if (ch.kind === 'nfc') {
            os.nfcMode = 1;
            os.nfcSavedIdx = ch.idx;
            os.screen = 'nfc';
          } else if (ch.kind === 'rfid') {
            os.rfidMode = 1;
            os.rfidSavedIdx = ch.idx;
            os.screen = 'rfid';
          } else if (ch.kind === 'ir') {
            os.irMode = 2;
            os.irSavedIdx = ch.idx;
            os.screen = 'infrared';
          } else if (ch.kind === 'ibtn') {
            os.ibKey = vfs.ibutton[ch.idx].key;
            os.ibState = 'read';
            os.screen = 'ibutton';
          }
        }
        break;
      }

      // --- IBUTTON & U2F ---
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
        } else if (btn === 'right' && os.ibState !== 'idle') {
          const name = `Key_${os.ibKey.slice(-2)}.ibtn`;
          vfs.ibutton.unshift({ name, proto: 'Dallas DS1990A', key: os.ibKey });
          if (vfs.ibutton.length > 8) vfs.ibutton.pop();
          persistVfs();
          showLcdToast(`Zapisano ${name}!`);
        }
        break;
      }

      case 'u2f': {
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'ok') {
          os.u2fAuthedUntil = performance.now() + 2400;
          addXp(6);
          if (A()) A().playUi('success');
          showLcdToast('Token FIDO2 potwierdzony!');
        }
        break;
      }

      // --- APPS & GAMES ---
      case 'apps_menu': {
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'up') os.appsIdx = (os.appsIdx + APPS_LIST.length - 1) % APPS_LIST.length;
        else if (btn === 'down') os.appsIdx = (os.appsIdx + 1) % APPS_LIST.length;
        else if (btn === 'ok' || btn === 'right') {
          const app = APPS_LIST[os.appsIdx];
          if (app) openApp(app.id);
        }
        break;
      }

      case 'tetris': {
        if (btn === 'back') os.screen = 'apps_menu';
        else if (!os.tetris.alive && btn === 'ok') resetTetris();
        else if (btn === 'left') tetrisTryMove(-1, 0);
        else if (btn === 'right') tetrisTryMove(1, 0);
        else if (btn === 'up') tetrisTryRotate();
        else if (btn === 'down') {
          if (!tetrisTryMove(0, 1)) tetrisLockAndClear();
          os.tetris.lastDropTs = performance.now();
        } else if (btn === 'ok') {
          tetrisHardDrop();
        }
        break;
      }

      case 'snake': {
        const sn = os.snake;
        if (btn === 'back') os.screen = 'apps_menu';
        else if (!sn.alive && btn === 'ok') resetSnake();
        else if (btn === 'up' && sn.dir.y !== 1) sn.nextDir = { x: 0, y: -1 };
        else if (btn === 'down' && sn.dir.y !== -1) sn.nextDir = { x: 0, y: 1 };
        else if (btn === 'left' && sn.dir.x !== 1) sn.nextDir = { x: -1, y: 0 };
        else if (btn === 'right' && sn.dir.x !== -1) sn.nextDir = { x: 1, y: 0 };
        break;
      }

      case 'music': {
        if (btn === 'back') {
          stopPiezoMusic();
          os.screen = 'apps_menu';
        } else if (btn === 'up') {
          os.musicIdx = (os.musicIdx + BUZZER_TRACKS.length - 1) % BUZZER_TRACKS.length;
          if (os.musicPlaying) startPiezoMusic();
        } else if (btn === 'down') {
          os.musicIdx = (os.musicIdx + 1) % BUZZER_TRACKS.length;
          if (os.musicPlaying) startPiezoMusic();
        } else if (btn === 'ok') {
          if (os.musicPlaying) stopPiezoMusic();
          else startPiezoMusic();
        }
        break;
      }

      case 'stopwatch': {
        if (btn === 'back') {
          os.screen = 'apps_menu';
        } else if (btn === 'ok') {
          if (os.swRunning) {
            os.swAccumMs += performance.now() - os.swStartTs;
            os.swRunning = false;
          } else {
            os.swStartTs = performance.now();
            os.swRunning = true;
          }
        } else if (btn === 'up') {
          const curMs = os.swAccumMs + (os.swRunning ? performance.now() - os.swStartTs : 0);
          os.swLaps.unshift((curMs / 1000).toFixed(2) + 's');
          if (os.swLaps.length > 3) os.swLaps.pop();
        } else if (btn === 'down') {
          os.swRunning = false;
          os.swAccumMs = 0;
          os.swLaps = [];
        } else if (btn === 'left') {
          const pool = [6, 12, 20, 100];
          const idx = (pool.indexOf(os.diceMax) + 1) % pool.length;
          os.diceMax = pool[idx];
          os.diceVal = 1 + Math.floor(Math.random() * os.diceMax);
        } else if (btn === 'right') {
          os.diceVal = 1 + Math.floor(Math.random() * os.diceMax);
          addXp(2);
          showLcdToast(`Rzut D${os.diceMax} -> ${os.diceVal}`);
        }
        break;
      }

      // --- SETTINGS & ABOUT ---
      case 'settings': {
        const count = 6;
        if (btn === 'back') os.screen = 'menu';
        else if (btn === 'up') os.settingsIdx = (os.settingsIdx + count - 1) % count;
        else if (btn === 'down') os.settingsIdx = (os.settingsIdx + 1) % count;
        else if (btn === 'ok' || btn === 'left' || btn === 'right') {
          const delta = btn === 'left' ? -1 : 1;
          if (os.settingsIdx === 0) {
            cycleTheme(delta);
          } else if (os.settingsIdx === 1) {
            osPrefs.deskSceneIdx = (osPrefs.deskSceneIdx + delta + DESK_SCENES.length) % DESK_SCENES.length;
            saveJson(PREFS_KEY, osPrefs);
          } else if (os.settingsIdx === 2) {
            osPrefs.gridLines = !osPrefs.gridLines;
            saveJson(PREFS_KEY, osPrefs);
          } else if (os.settingsIdx === 3) {
            osPrefs.pinEnabled = !osPrefs.pinEnabled;
            saveJson(PREFS_KEY, osPrefs);
            if (osPrefs.pinEnabled) showLcdToast('PIN: ^ ^ v > (Gora,Gora,Dol,Prawo)');
          } else if (os.settingsIdx === 4) {
            const list = ['ofw', 'momentum', 'unleashed'];
            const cur = Math.max(0, list.indexOf(extInfo.firmware));
            const nextFw = list[(cur + delta + list.length) % list.length];
            if (typeof callbacks.onSwitchFw === 'function') callbacks.onSwitchFw(nextFw);
          } else if (os.settingsIdx === 5) {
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

  // =========================================================================
  // 9. POMOCNIKI RYSOWANIA LCD (512×256 × DPR)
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
    ctx.fillRect(0, 0, LCD_W, 36);

    ctx.fillStyle = th.bg0;
    ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleLeft, 12, 19);

    ctx.textAlign = 'right';
    ctx.fillText(rightText, LCD_W - 76, 19);
    ctx.textAlign = 'left';

    const batPct = extInfo.usbBatteryPct != null ? extInfo.usbBatteryPct : 94;
    const bars = Math.max(1, Math.min(3, Math.ceil(batPct / 33)));
    ctx.strokeStyle = th.bg0;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(LCD_W - 64, 9, 42, 18);
    ctx.fillStyle = th.bg0;
    ctx.fillRect(LCD_W - 20, 13, 5, 10);
    for (let i = 0; i < bars; i++) {
      ctx.fillRect(LCD_W - 59 + i * 11, 13, 8, 10);
    }
  }

  function drawFooterBar(ctx, th, leftHint, rightHint) {
    ctx.fillStyle = th.dim;
    ctx.fillRect(14, LCD_H - 34, LCD_W - 28, 2);
    ctx.fillStyle = th.ink;
    ctx.font = '700 13.5px "JetBrains Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(leftHint, 14, LCD_H - 16);
    if (rightHint) {
      ctx.textAlign = 'right';
      ctx.fillText(rightHint, LCD_W - 14, LCD_H - 16);
      ctx.textAlign = 'left';
    }
  }

  function drawSimpleSubMenu(ctx, th, title, tag, items, selIdx, footerRight = '[BACK] MENU') {
    drawStatusBar(ctx, th, title, tag);
    items.forEach((it, i) => {
      const y = 52 + i * 40;
      const sel = i === selIdx;
      if (sel) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(14, y - 4, LCD_W - 28, 34);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.fillStyle = th.ink;
      }
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`${sel ? '>' : ' '} ${it.label}`, 22, y + 13);
      if (it.meta) {
        ctx.textAlign = 'right';
        ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(it.meta, LCD_W - 24, y + 13);
        ctx.textAlign = 'left';
      }
    });
    drawFooterBar(ctx, th, '[OK] OTWORZ', footerRight);
  }

  // =========================================================================
  // 10. RENDEROWANIE EKRANÓW VIRTUAL FLIPPER OS v4.1
  // =========================================================================
  function renderDesktop(ctx, th, now) {
    const d = new Date();
    const clock = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const modeTag = extInfo.usbConnected ? 'USB-CLI' : (extInfo.headerMode === 'bt' ? 'BLE' : 'USB');
    const fwShort = extInfo.firmware === 'ofw' ? 'OFW' : (extInfo.firmware === 'unleashed' ? 'UNLSH' : 'MNTM');
    const muteMark = A() && A().isMuted() ? ' M' : '';
    drawStatusBar(ctx, th, `${fwShort} · ${modeTag}${muteMark}`, clock);

    // Wybór sceny animacji delfina
    let sceneMode = osPrefs.deskSceneIdx;
    if (sceneMode === 0) {
      sceneMode = 1 + (Math.floor(now / 12000) % 4);
    }

    const frameIdx = Math.floor(now / 520) % DOLPHIN_FRAMES.length;
    const bob = Math.round(Math.sin(now * 0.004) * 4);
    drawBitmap(ctx, DOLPHIN_FRAMES[frameIdx], 20, 72 + bob, 5.6, th.ink);

    // Dodatki zależne od wybranej sceny delfina
    ctx.fillStyle = th.ink;
    ctx.strokeStyle = th.ink;
    if (sceneMode === 1) {
      // Hacking: pikselowy laptop przed delfinem
      drawBitmap(ctx, PIX_LAPTOP, 148, 128, 4.5, th.ink);
    } else if (sceneMode === 2) {
      // Radar RF: rozchodzące się fale nad delfinem
      ctx.lineWidth = 2.4;
      const r1 = 10 + Math.floor((now * 0.03) % 24);
      ctx.beginPath();
      ctx.arc(174, 96, r1, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();
    } else if (sceneMode === 3) {
      // Chilling: animowane Zzz
      const phase = Math.floor(now / 420) % 3;
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText('z', 162, 72 - phase * 4);
      if (phase >= 1) ctx.fillText('Z', 176, 62 - phase * 3);
    } else if (sceneMode === 4) {
      // Music: animowane nutki
      const ny = Math.round(Math.sin(now * 0.007) * 6);
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText('♪', 164, 72 + ny);
      ctx.fillText('♫', 184, 62 - ny);
    }

    // Dymek dialogowy pod delfinem
    const quoteIdx = (os.bootQuoteIdx + Math.floor(now / 9000)) % DOLPHIN_QUOTES.length;
    ctx.font = '700 12.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`"${trunc(DOLPHIN_QUOTES[quoteIdx], 23)}"`, 18, 184);

    // Karta aktywnego projektu BadKB po prawej
    ctx.lineWidth = 2.6;
    ctx.strokeRect(228, 48, 268, 122);

    const fileTxt = trunc(`${extInfo.filename || 'payload'}.txt`, 19);
    ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(fileTxt, 240, 70);

    ctx.font = '600 14.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`OS: ${String(extInfo.os || 'windows').toUpperCase()} | PL: ${String(extInfo.plMode || 'ascii').toUpperCase()}`, 240, 99);
    ctx.fillText(`LN: ${extInfo.lineCount} | ~${((extInfo.totalMs || 0) / 1000).toFixed(1)}s`, 240, 123);

    const badgeTxt = extInfo.errorCount > 0
      ? `ERR:${extInfo.errorCount}`
      : (extInfo.warnCount > 0 ? `WARN:${extInfo.warnCount}` : 'READY · 40ms');
    ctx.fillRect(240, 140, 148, 20);
    ctx.fillStyle = th.bg0;
    ctx.font = '700 13px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(badgeTxt, 248, 151);

    ctx.fillStyle = th.ink;
    ctx.font = '700 13.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('[^] LOCK   [v] /ext   [<] QUICK', 18, 204);
    drawFooterBar(ctx, th, '[OK] MENU (13 APPS)', '[>] PASZPORT · [BACK] BADKB');
  }

  function renderLocked(ctx, th) {
    drawStatusBar(ctx, th, 'FLIPPER LOCKED', osPrefs.pinEnabled ? 'PIN' : 'SAFE');
    drawBitmap(ctx, PIX_LOCK, 224, 54, 7.5, th.ink);
    ctx.fillStyle = th.ink;
    ctx.textAlign = 'center';
    ctx.font = '700 21px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('EKRAN ZABLOKOWANY', LCD_W / 2, 144);
    ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
    if (osPrefs.pinEnabled) {
      const dots = Array.from({ length: PIN_CODE.length }, (_, i) => (i < os.pinInput.length ? '[*]' : '[ ]')).join(' ');
      ctx.fillText(`PIN D-Pad: ${dots}`, LCD_W / 2, 178);
      ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('Domyslny kod: Gora, Gora, Dol, Prawo', LCD_W / 2, 206);
    } else {
      ctx.fillText(`Wcisnij BACK 3 razy (${os.lockPresses}/3)`, LCD_W / 2, 182);
    }
    ctx.textAlign = 'left';
  }

  function renderPassport(ctx, th) {
    const lv = getLevelInfo();
    drawStatusBar(ctx, th, 'PASSPORT', `LVL ${lv.lvl}`);

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 50, 152, 122);
    drawBitmap(ctx, DOLPHIN_FRAMES[0], 28, 82, 4.7, th.ink);

    const name = trunc(extInfo.usbDeviceName || 'Mecepy_FZ', 15);
    ctx.fillStyle = th.ink;
    ctx.font = '700 22px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(name, 186, 68);

    ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`Nastroj: ${lv.mood}`, 186, 96);
    ctx.fillText(`Poziom:  ${lv.lvl}  (${lv.xp} XP)`, 186, 120);
    ctx.fillText(`Tetris:  ${tetrisBest} | Snake: ${snakeBest}`, 186, 144);
    ctx.fillText(`Zapisane VFS: ${vfs.subghz.length + vfs.nfc.length + vfs.rfid.length + vfs.infrared.length} plik.`, 186, 168);

    ctx.strokeRect(18, 188, LCD_W - 36, 20);
    ctx.fillRect(22, 192, Math.round(((LCD_W - 44) * lv.pct) / 100), 12);

    drawFooterBar(ctx, th, '[OK] POGLASZCZ (+5 XP)', '[BACK] PULPIT');
  }

  function renderQuickActions(ctx, th) {
    drawStatusBar(ctx, th, 'QUICK ACTIONS', 'MENU');
    const items = [
      'Uruchom symulacje BadKB',
      `Przelacz HID (${extInfo.headerMode === 'bt' ? 'BT -> USB' : 'USB -> BT'})`,
      `Kolor LCD (${getThemeInfo().name})`,
      'Szybki start: Tetris (Blocks)',
      'Zablokuj Flippera'
    ];
    items.forEach((lbl, i) => {
      const y = 50 + i * 33;
      if (i === os.quickIdx) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(16, y - 12, LCD_W - 32, 27);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.fillStyle = th.ink;
      }
      ctx.font = '700 15.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`${i === os.quickIdx ? '>' : ' '} ${trunc(lbl, 36)}`, 24, y + 2);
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
      const y = 50 + i * 41;
      const sel = idx === os.menuIdx;

      if (sel) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(14, y - 4, LCD_W - 38, 35);
        ctx.fillStyle = th.bg0;
      } else {
        ctx.fillStyle = th.ink;
      }

      ctx.font = '700 17.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`[${it.tag}] ${it.label}`, 22, y + 14);

      if (sel) {
        ctx.textAlign = 'right';
        ctx.font = '600 12.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(trunc(it.desc, 22), LCD_W - 34, y + 14);
        ctx.textAlign = 'left';
      }
    }

    const sbX = LCD_W - 14;
    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(sbX, 48, 6, 162);
    const thumbH = Math.max(18, Math.round((162 / MENU_ITEMS.length) * visible));
    const thumbY = 48 + Math.round(((162 - thumbH) * os.menuIdx) / Math.max(1, MENU_ITEMS.length - 1));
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
      ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`FILE: ${fileLabel}`, 18, 64);

      ctx.fillStyle = th.ink;
      ctx.fillRect(16, 86, LCD_W - 32, 42);
      ctx.fillStyle = th.bg0;
      ctx.font = '700 17.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`> ${trunc(extInfo.simLine || 'EXEC', 34)}`, 26, 108);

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

    drawBitmap(ctx, PIX_KB, 18, 54, 5.2, th.ink);
    ctx.fillStyle = th.ink;
    ctx.font = '700 20px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(fileLabel, 96, 64);
    ctx.font = '600 14px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`HID: ${trunc(extInfo.deviceLabel, 26)}`, 96, 88);

    const actions = [
      'RUN PAYLOAD (Uruchom symulator)',
      `Tryb polaczenia: ${extInfo.headerMode === 'bt' ? 'Bluetooth' : 'USB Cable'}`,
      'Otworz przegladarke /ext/badusb/'
    ];
    actions.forEach((a, i) => {
      const y = 122 + i * 32;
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

  function renderSubGhz(ctx, th, now) {
    const modes = ['ANALYZER', 'READ', 'READ RAW', 'SAVED'];
    drawStatusBar(ctx, th, `SUB-GHZ · ${modes[os.subMode]}`, `${os.subFreqs[os.subFreqIdx]}M`);

    if (os.subMode === 0) {
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(18, 48, LCD_W - 36, 118);
      ctx.fillStyle = th.ink;
      let peakRssi = -92;
      for (let i = 0; i < 24; i++) {
        const wave = Math.abs(Math.sin(now * 0.0044 + i * 0.52) * Math.cos(now * 0.0021 - i * 0.28));
        const h = Math.max(8, Math.round(wave * 98));
        const rssi = -95 + Math.round(wave * 56);
        if (rssi > peakRssi) peakRssi = rssi;
        ctx.fillRect(26 + i * 19, 160 - h, 13, h);
      }
      ctx.font = '700 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`PEAK: ${os.subFreqs[os.subFreqIdx]} MHz   RSSI: ${peakRssi} dBm`, 18, 192);
      drawFooterBar(ctx, th, '[</>] TRYB  [^/v] PASMO', '[OK] CAPTURE');
    } else if (os.subMode === 1) {
      ctx.fillStyle = th.ink;
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`Nasluch: ${os.subFreqs[os.subFreqIdx]} MHz (AM650)`, 18, 68);
      if (os.subCaptured) {
        ctx.strokeStyle = th.ink;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(18, 88, LCD_W - 36, 94);
        ctx.fillText(`PROTO: ${os.subCaptured.proto}`, 30, 114);
        ctx.fillText(`KEY:   ${os.subCaptured.key}`, 30, 144);
        ctx.font = '600 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Wcisnij [OK], aby zapisac do /ext/subghz/', 30, 170);
      } else {
        ctx.font = '600 15.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Oczekiwanie na sygnal pilota RF...', 18, 120);
        ctx.fillText('Wcisnij [OK], aby przechwycic ramke.', 18, 148);
      }
      drawFooterBar(ctx, th, '[OK] PRZECHWYC / ZAPISZ', '[BACK] SUB-GHZ');
    } else if (os.subMode === 2) {
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(18, 50, LCD_W - 36, 120);
      ctx.fillStyle = th.ink;
      const spd = os.subRawRecording ? 0.014 : 0.005;
      for (let x = 24; x < LCD_W - 28; x += 9) {
        const v = Math.sin(x * 0.08 + now * spd) * Math.sin(x * 0.023 - now * 0.004);
        const h = Math.round(Math.abs(v) * (os.subRawRecording ? 96 : 42));
        ctx.fillRect(x, 110 - h / 2, 5, Math.max(4, h));
      }
      ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(os.subRawRecording ? `● REC RAW · ${os.subFreqs[os.subFreqIdx]} MHz` : `RAW STANDBY · ${os.subFreqs[os.subFreqIdx]} MHz`, 18, 194);
      drawFooterBar(ctx, th, '[OK] REC / STOP', '[BACK] SUB-GHZ');
    } else {
      const list = vfs.subghz;
      const visible = 4;
      const start = Math.max(0, Math.min(Math.max(0, list.length - visible), os.subSavedIdx - 1));
      for (let i = 0; i < visible; i++) {
        const idx = start + i;
        const sig = list[idx];
        if (!sig) continue;
        const y = 50 + i * 40;
        const sel = idx === os.subSavedIdx;
        if (sel) { ctx.fillStyle = th.ink; ctx.fillRect(14, y - 4, LCD_W - 28, 34); ctx.fillStyle = th.bg0; }
        else ctx.fillStyle = th.ink;
        ctx.font = '700 15.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(trunc(sig.name, 20), 22, y + 13);
        ctx.textAlign = 'right';
        ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`${sig.freq}M · ${sig.key}`, LCD_W - 22, y + 13);
        ctx.textAlign = 'left';
      }
      drawFooterBar(ctx, th, now < os.subTxUntil ? '>>> NADAWANIE TX...' : '[OK] NADAWANIE (TX)', '[BACK] SUB-GHZ');
    }
  }

  function renderWifiMarauder(ctx, th, now) {
    const modeNames = ['SCAN AP', 'CHANNELS', 'PKT MON', 'BEACON SIM'];
    drawStatusBar(ctx, th, `ESP32 · ${modeNames[os.wifiMode]}`, '2.4GHz');

    if (os.wifiMode === 0) {
      const visible = 4;
      const start = Math.max(0, Math.min(os.wifiAps.length - visible, os.wifiSelIdx - 1));
      for (let i = 0; i < visible; i++) {
        const idx = start + i;
        const ap = os.wifiAps[idx];
        if (!ap) continue;
        const y = 50 + i * 40;
        const sel = idx === os.wifiSelIdx;
        if (sel) { ctx.fillStyle = th.ink; ctx.fillRect(14, y - 4, LCD_W - 28, 34); ctx.fillStyle = th.bg0; }
        else ctx.fillStyle = th.ink;
        ctx.font = '700 15.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(trunc(ap.ssid, 16), 22, y + 13);
        ctx.textAlign = 'right';
        ctx.font = '600 13.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`CH${String(ap.ch).padStart(2, '0')} ${ap.rssi}dBm ${ap.enc}`, LCD_W - 22, y + 13);
        ctx.textAlign = 'left';
      }
      drawFooterBar(ctx, th, '[</>] TRYB  [^/v] AP', '[OK] SKANUJ');
    } else if (os.wifiMode === 1) {
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(18, 48, LCD_W - 36, 120);
      ctx.fillStyle = th.ink;
      for (let ch = 1; ch <= 13; ch++) {
        const matching = os.wifiAps.filter((a) => Math.abs(a.ch - ch) <= 1);
        const base = matching.length > 0 ? 0.44 + matching.length * 0.2 : 0.12;
        const jitter = 0.12 * Math.abs(Math.sin(now * 0.005 + ch * 1.1));
        const h = Math.min(104, Math.round((base + jitter) * 96));
        const x = 28 + (ch - 1) * 35;
        ctx.fillRect(x, 164 - h, 24, h);
        ctx.font = '700 12px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(String(ch), x + 5, 186);
      }
      drawFooterBar(ctx, th, '[</>] TRYB  [OK] ODSWIEZ', '[BACK] MENU');
    } else if (os.wifiMode === 2) {
      const livePkts = os.wifiPktCount + Math.floor((now / 240) % 120);
      ctx.fillStyle = th.ink;
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`MONITOR · CH ${os.wifiAps[os.wifiSelIdx].ch} (${trunc(os.wifiAps[os.wifiSelIdx].ssid, 14)})`, 18, 62);
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(18, 80, LCD_W - 36, 118);
      ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`BEACON: ${livePkts}   PROBE: ${Math.floor(livePkts * 0.34)}`, 30, 104);
      ctx.fillText(`EAPOL:  ${Math.floor(livePkts / 45)}     DEAUTH: 0`, 30, 130);
      // Mini wykres aktywności
      for (let i = 0; i < 28; i++) {
        const bh = 6 + Math.round(Math.abs(Math.sin(now * 0.008 + i * 0.7)) * 34);
        ctx.fillRect(30 + i * 16, 188 - bh, 10, bh);
      }
      drawFooterBar(ctx, th, '[</>] TRYB', '[BACK] MENU');
    } else {
      ctx.fillStyle = th.ink;
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('BEACON LIST (SYMULACJA LAB)', 18, 66);
      const fakeList = ['MECEPY_STUDIO_01', 'FLIPPER_ZERO_SIM', 'BADKB_40MS_SAFE', 'VIRTUAL_OS_v4'];
      fakeList.forEach((s, i) => {
        const blink = os.wifiSpamActive && (Math.floor(now / 260) % fakeList.length === i);
        ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`${blink ? '>>>' : '   '} ${s}`, 24, 100 + i * 24);
      });
      drawFooterBar(ctx, th, os.wifiSpamActive ? '[OK] ZATRZYMAJ SIM' : '[OK] URUCHOM SIM', '[BACK] MENU');
    }
  }

  function renderNfc(ctx, th, now) {
    const titles = ['NFC · READ', 'NFC · SAVED', 'NFC · DETECT READER'];
    drawStatusBar(ctx, th, titles[os.nfcMode], os.nfcEmulating ? 'EMULATE' : '13.56M');

    if (os.nfcMode === 1) {
      const list = vfs.nfc;
      const visible = 4;
      const start = Math.max(0, Math.min(Math.max(0, list.length - visible), os.nfcSavedIdx - 1));
      for (let i = 0; i < visible; i++) {
        const idx = start + i;
        const t = list[idx];
        if (!t) continue;
        const y = 50 + i * 40;
        const sel = idx === os.nfcSavedIdx;
        if (sel) { ctx.fillStyle = th.ink; ctx.fillRect(14, y - 4, LCD_W - 28, 34); ctx.fillStyle = th.bg0; }
        else ctx.fillStyle = th.ink;
        ctx.font = '700 15.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(trunc(t.name, 19), 22, y + 13);
        ctx.textAlign = 'right';
        ctx.font = '600 12.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(sel && os.nfcEmulating ? 'EMULATING...' : t.uid.slice(0, 14), LCD_W - 22, y + 13);
        ctx.textAlign = 'left';
      }
      drawFooterBar(ctx, th, '[OK] EMULUJ / STOP', '[BACK] NFC');
      return;
    }

    if (os.nfcMode === 2) {
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.8;
      ctx.strokeRect(20, 54, LCD_W - 40, 134);
      ctx.fillStyle = th.ink;
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('MfKey32 · Detekcja Czytnika', 34, 82);
      ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`Zebrane probki Nonce: ${os.nfcNonces}`, 34, 118);
      ctx.fillText('Przyloz Flippera do czytnika i kliknij [OK].', 34, 150);
      drawFooterBar(ctx, th, '[OK] ZBIERZ NONCE', '[BACK] NFC');
      return;
    }

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const r = 16 + (((now * 0.04) + i * 22) % 60);
      ctx.beginPath();
      ctx.arc(84, 126, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = th.ink;
    if (os.nfcTag) {
      ctx.font = '700 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(os.nfcTag.type, 168, 72);
      ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`UID:  ${os.nfcTag.uid}`, 168, 102);
      ctx.fillText(`ATQA: ${os.nfcTag.atqa}  SAK: ${os.nfcTag.sak}`, 168, 128);
      ctx.fillRect(168, 148, 250, 28);
      ctx.fillStyle = th.bg0;
      ctx.fillText(os.nfcEmulating ? 'EMULACJA AKTYWNA' : '[OK] ZAPISZ · [>] EMULUJ', 178, 163);
    } else {
      ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('Przyloz karte NFC...', 168, 98);
      ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('Wcisnij [OK], aby odczytac', 168, 130);
      ctx.fillText('UID, ATQA i SAK karty.', 168, 154);
    }
    drawFooterBar(ctx, th, '[OK] ODCZYT / ZAPISZ', '[<] RESET · [BACK]');
  }

  function renderRfid(ctx, th, now) {
    drawStatusBar(ctx, th, os.rfidMode === 1 ? 'RFID · SAVED' : 'RFID · 125 kHz', os.rfidEmulating ? 'EMULATE' : 'LF');

    if (os.rfidMode === 1) {
      const list = vfs.rfid;
      const visible = 4;
      const start = Math.max(0, Math.min(Math.max(0, list.length - visible), os.rfidSavedIdx - 1));
      for (let i = 0; i < visible; i++) {
        const idx = start + i;
        const t = list[idx];
        if (!t) continue;
        const y = 50 + i * 40;
        const sel = idx === os.rfidSavedIdx;
        if (sel) { ctx.fillStyle = th.ink; ctx.fillRect(14, y - 4, LCD_W - 28, 34); ctx.fillStyle = th.bg0; }
        else ctx.fillStyle = th.ink;
        ctx.font = '700 15.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(trunc(t.name, 19), 22, y + 13);
        ctx.textAlign = 'right';
        ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(sel && os.rfidEmulating ? 'EMULATING...' : t.uid, LCD_W - 22, y + 13);
        ctx.textAlign = 'left';
      }
      drawFooterBar(ctx, th, '[OK] EMULUJ / STOP', '[BACK] RFID');
      return;
    }

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const r = 16 + (((now * 0.036) + i * 22) % 60);
      ctx.beginPath();
      ctx.arc(84, 126, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = th.ink;
    if (os.rfidTag) {
      ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(os.rfidTag.proto, 168, 84);
      ctx.font = '700 16px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`UID: ${os.rfidTag.uid}`, 168, 118);
      ctx.fillRect(168, 148, 250, 28);
      ctx.fillStyle = th.bg0;
      ctx.fillText(os.rfidEmulating ? 'EMULACJA 125kHz ON' : '[OK] ZAPISZ · [>] EMULUJ', 178, 163);
    } else {
      ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('Przyloz brelok RFID...', 168, 98);
      ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('Wcisnij [OK], aby zeskanowac', 168, 130);
      ctx.fillText('EM4100 / HID Prox / Indala.', 168, 154);
    }
    drawFooterBar(ctx, th, '[OK] ODCZYT / ZAPISZ', '[<] RESET · [BACK]');
  }

  function renderInfrared(ctx, th) {
    if (os.irMode === 1) {
      drawStatusBar(ctx, th, 'IR · LEARN REMOTE', 'RX');
      ctx.fillStyle = th.ink;
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(20, 56, LCD_W - 40, 128);
      if (os.irLearned) {
        ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`PROTO: ${os.irLearned.proto}`, 34, 88);
        ctx.fillText(`ADDR:  ${os.irLearned.addr}`, 34, 118);
        ctx.fillText(`CMD:   ${os.irLearned.cmd}`, 34, 148);
      } else {
        ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Skieruj pilota na lewe okno IR', 34, 96);
        ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Wcisnij [OK], aby przechwycic sygnal.', 34, 134);
      }
      drawFooterBar(ctx, th, os.irLearned ? '[OK] ZAPISZ DO /ext/infrared/' : '[OK] PRZECHWYC IR', '[BACK] IR');
      return;
    }

    if (os.irMode === 2) {
      drawStatusBar(ctx, th, 'IR · SAVED REMOTES', `${vfs.infrared.length} PLIK.`);
      const list = vfs.infrared;
      list.slice(0, 4).forEach((rem, i) => {
        const y = 50 + i * 40;
        const sel = i === os.irSavedIdx;
        if (sel) { ctx.fillStyle = th.ink; ctx.fillRect(14, y - 4, LCD_W - 28, 34); ctx.fillStyle = th.bg0; }
        else ctx.fillStyle = th.ink;
        ctx.font = '700 16px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(trunc(rem.name, 18), 22, y + 13);
        ctx.textAlign = 'right';
        ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`${rem.proto} · ${rem.cmd}`, LCD_W - 22, y + 13);
        ctx.textAlign = 'left';
      });
      drawFooterBar(ctx, th, '[OK] WYSLIJ SYGNAL IR', '[BACK] IR');
      return;
    }

    const prof = os.irProfiles[os.irProfileIdx];
    const tag = os.irProfileIdx === 3 ? `AC ${os.irAcTemp}C` : prof.toUpperCase();
    drawStatusBar(ctx, th, 'IR · UNIVERSAL', trunc(tag, 12));

    const labels = os.irProfileIdx === 3
      ? ['POWER', 'TEMP +', 'TEMP -', 'FAN', 'COOL', 'HEAT']
      : (os.irProfileIdx === 4 ? ['ON/OFF', 'RED', 'GREEN', 'BLUE', 'STROBE', 'BRIGHT'] : os.irButtons);

    labels.forEach((lbl, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 18 + col * 162;
      const y = 54 + row * 56;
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
      ctx.font = '700 16.5px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, x + 75, y + 23);
      ctx.textAlign = 'left';
    });

    ctx.fillStyle = th.ink;
    ctx.font = '600 14.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(os.irLastSent ? `LAST TX: ${trunc(os.irLastSent, 34)}` : 'Wybierz przycisk i wcisnij [OK] (czerwony blysk IR)', 18, 194);
    drawFooterBar(ctx, th, '[</>] PROFIL  [OK] WYSLIJ IR', '[BACK] IR');
  }

  function renderGpio(ctx, th) {
    if (os.gpioMode === 1) {
      drawStatusBar(ctx, th, 'GPIO · I2C SCANNER', '100kHz');
      ctx.fillStyle = th.ink;
      ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('Magistrala SDA=PC1  SCL=PC0 (3.3V Pull-up)', 18, 56);
      const addrs = [0x20, 0x27, 0x3C, 0x48, 0x50, 0x57, 0x68, 0x76];
      const names = { 0x20: 'PCF8574', 0x3C: 'SSD1306', 0x50: 'EEPROM', 0x76: 'BME280' };
      addrs.forEach((a, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = 18 + col * 120;
        const y = 76 + row * 56;
        const hit = os.i2cScanned && os.i2cFound.includes(a);
        ctx.strokeStyle = th.ink;
        ctx.lineWidth = 2.2;
        if (hit) { ctx.fillStyle = th.ink; ctx.fillRect(x, y, 110, 44); ctx.fillStyle = th.bg0; }
        else { ctx.strokeRect(x, y, 110, 44); ctx.fillStyle = th.ink; }
        ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`0x${a.toString(16).toUpperCase()}`, x + 55, y + 15);
        ctx.font = '600 11.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(hit ? (names[a] || 'FOUND') : '--', x + 55, y + 33);
        ctx.textAlign = 'left';
      });
      drawFooterBar(ctx, th, '[OK] SKANUJ MAGISTRALE I2C', '[BACK] GPIO');
      return;
    }

    if (os.gpioMode === 2) {
      drawStatusBar(ctx, th, 'GPIO · USB-UART', '115200');
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(16, 48, LCD_W - 32, 152);
      ctx.fillStyle = th.ink;
      ctx.font = '600 14.5px "JetBrains Mono", Consolas, monospace';
      os.uartLines.forEach((ln, i) => {
        ctx.fillText(trunc(ln, 42), 26, 70 + i * 26);
      });
      drawFooterBar(ctx, th, '[OK] WYSLIJ RAMKE TEST', '[BACK] GPIO');
      return;
    }

    drawStatusBar(ctx, th, 'GPIO · PINOUT & LED', '3.3V');
    os.gpioPins.forEach((p, i) => {
      const x = 18 + i * 68;
      const sel = i === os.gpioIdx;
      ctx.strokeStyle = th.ink;
      ctx.lineWidth = sel ? 3.5 : 2;
      ctx.strokeRect(x, 58, 58, 96);

      if (p.state || p.isLed) {
        ctx.fillStyle = th.ink;
        ctx.fillRect(x + 8, 68, 42, 34);
      }

      ctx.fillStyle = (p.state || p.isLed) ? th.bg0 : th.ink;
      ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.isLed ? 'RGB' : (p.state ? 'HI' : 'LO'), x + 29, 86);

      ctx.fillStyle = th.ink;
      ctx.fillText(p.name, x + 29, 132);
      if (sel) ctx.fillText('^', x + 29, 172);
      ctx.textAlign = 'left';
    });

    const activePin = os.gpioPins[os.gpioIdx];
    ctx.fillStyle = th.ink;
    ctx.font = '700 14.5px "JetBrains Mono", Consolas, monospace';
    const ledName = os.ledColors[os.ledColorIdx];
    const desc = activePin.isLed
      ? `Dioda LED obudowy: ${ledName === 'STROBE' ? 'STROBE RGB' : 'Kolor ' + (os.ledColorIdx + 1) + '/' + os.ledColors.length}`
      : `Pin ${activePin.name}: stan ${activePin.state ? 'HIGH (3.3V)' : 'LOW (0V)'}`;
    ctx.fillText(desc, 18, 198);

    drawFooterBar(ctx, th, '[</>] PIN   [OK] PRZELACZ', '[BACK] GPIO');
  }

  function renderTetris(ctx, th, now) {
    stepTetris(now);
    const t = os.tetris;
    drawStatusBar(ctx, th, `TETRIS · LVL ${t.level}`, `BEST:${tetrisBest}`);

    const cell = 13;
    const ox = 186;
    const oy = 46;
    const gw = t.cols * cell;
    const gh = t.rows * cell;

    // Plansza 10×15 na środku
    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(ox - 2, oy - 2, gw + 4, gh + 4);

    // Zablokowane klocki
    ctx.fillStyle = th.ink;
    for (let r = 0; r < t.rows; r++) {
      for (let c = 0; c < t.cols; c++) {
        if (t.board[r][c]) {
          ctx.fillRect(ox + c * cell + 1, oy + r * cell + 1, cell - 2, cell - 2);
        }
      }
    }

    // Spadający klocek + cień (ghost piece)
    if (t.cur && t.alive) {
      let ghostY = t.cur.y;
      while (!tetrisCollides(t.cur.shape, t.cur.x, ghostY + 1)) ghostY += 1;

      ctx.strokeStyle = th.dim;
      ctx.lineWidth = 1.4;
      for (let r = 0; r < t.cur.shape.length; r++) {
        for (let c = 0; c < t.cur.shape[r].length; c++) {
          if (t.cur.shape[r][c]) {
            ctx.strokeRect(ox + (t.cur.x + c) * cell + 2, oy + (ghostY + r) * cell + 2, cell - 4, cell - 4);
          }
        }
      }

      ctx.fillStyle = th.ink;
      for (let r = 0; r < t.cur.shape.length; r++) {
        for (let c = 0; c < t.cur.shape[r].length; c++) {
          if (t.cur.shape[r][c]) {
            ctx.fillRect(ox + (t.cur.x + c) * cell + 1, oy + (t.cur.y + r) * cell + 1, cell - 2, cell - 2);
          }
        }
      }
    }

    // Lewy panel: Statystyki
    ctx.fillStyle = th.ink;
    ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('SCORE', 18, 66);
    ctx.font = '700 22px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(String(t.score), 18, 92);

    ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`LINES: ${t.lines}`, 18, 134);
    ctx.fillText(`LEVEL: ${t.level}`, 18, 160);
    ctx.font = '600 12.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('[</>] RUCH', 18, 198);
    ctx.fillText('[^]   OBROT', 18, 218);
    ctx.fillText('[OK]  ZRZUT', 18, 238);

    // Prawy panel: NEXT piece
    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(344, 52, 146, 94);
    ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('NEXT', 358, 72);

    const nextShape = TETRO_SHAPES[t.nextType] || TETRO_SHAPES[0];
    const nCell = 15;
    const nsx = 417 - (nextShape[0].length * nCell) / 2;
    const nsy = 112 - (nextShape.length * nCell) / 2;
    for (let r = 0; r < nextShape.length; r++) {
      for (let c = 0; c < nextShape[r].length; c++) {
        if (nextShape[r][c]) ctx.fillRect(nsx + c * nCell + 1, nsy + r * nCell + 1, nCell - 2, nCell - 2);
      }
    }

    ctx.font = '600 12.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('[v]  SZYBKO', 344, 198);
    ctx.fillText('[BACK] WYJDZ', 344, 220);

    if (!t.alive) {
      ctx.fillStyle = th.ink;
      ctx.fillRect(102, 92, 308, 74);
      ctx.fillStyle = th.bg0;
      ctx.textAlign = 'center';
      ctx.font = '700 24px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('GAME OVER', LCD_W / 2, 118);
      ctx.font = '600 14.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('[OK] NOWA GRA · [BACK] APPS', LCD_W / 2, 148);
      ctx.textAlign = 'left';
    }
  }

  function renderSnake(ctx, th, now) {
    stepSnake(now);
    const sn = os.snake;
    drawStatusBar(ctx, th, `SNAKE · SCORE: ${sn.score}`, `BEST:${snakeBest}`);

    const cell = 16;
    const ox = 32;
    const oy = 44;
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
      ctx.font = '600 14.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText('[OK] ZAGRAJ PONOWNIE · [BACK]', LCD_W / 2, 148);
      ctx.textAlign = 'left';
    }

    drawFooterBar(ctx, th, 'D-PAD / WASD: STERUJ', '[BACK] APPS');
  }

  function renderMusicPlayer(ctx, th, now) {
    const tr = BUZZER_TRACKS[os.musicIdx] || BUZZER_TRACKS[0];
    drawStatusBar(ctx, th, 'PIEZO MUSIC (.FMF)', os.musicPlaying ? 'PLAY' : 'STOP');

    // Lista utworów po lewej
    BUZZER_TRACKS.forEach((t, i) => {
      const y = 52 + i * 31;
      const sel = i === os.musicIdx;
      if (sel) { ctx.fillStyle = th.ink; ctx.fillRect(14, y - 11, 294, 26); ctx.fillStyle = th.bg0; }
      else ctx.fillStyle = th.ink;
      ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`${sel ? '>' : ' '} ${trunc(t.name, 22)}`, 20, y + 2);
    });

    // Wizualizator piezo po prawej
    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(322, 46, 174, 152);
    ctx.fillStyle = th.ink;
    ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`${tr.bpm} BPM`, 334, 66);
    ctx.fillText(os.musicPlaying ? `${Math.round(os.musicCurFreq)} Hz` : 'STANDBY', 334, 88);

    for (let i = 0; i < 10; i++) {
      const amp = os.musicPlaying
        ? 0.25 + 0.72 * Math.abs(Math.sin(now * 0.012 + i * 0.8 + os.musicCurFreq * 0.02))
        : 0.12;
      const bh = Math.round(amp * 72);
      ctx.fillRect(334 + i * 15, 188 - bh, 10, bh);
    }

    drawFooterBar(ctx, th, '[OK] PLAY / STOP · [^/v] UTWOR', '[BACK] APPS');
  }

  function renderStopwatch(ctx, th, now) {
    drawStatusBar(ctx, th, 'STOPER & KOSTKI', `D${os.diceMax}`);
    const curMs = os.swAccumMs + (os.swRunning ? now - os.swStartTs : 0);
    const totalSec = curMs / 1000;
    const mins = Math.floor(totalSec / 60);
    const secs = (totalSec % 60).toFixed(2).padStart(5, '0');

    // Lewa połowa: Stoper
    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(16, 48, 288, 154);
    ctx.fillStyle = th.ink;
    ctx.font = '700 34px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`${String(mins).padStart(2, '0')}:${secs}`, 30, 90);
    ctx.font = '600 13.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(os.swRunning ? '[OK] PAUZA  [^] LAP' : '[OK] START  [v] RESET', 30, 126);
    os.swLaps.forEach((lp, i) => {
      ctx.fillText(`LAP ${i + 1}: ${lp}`, 30, 152 + i * 18);
    });

    // Prawa połowa: Kostka D6/D12/D20/D100
    ctx.strokeRect(318, 48, 178, 154);
    ctx.textAlign = 'center';
    ctx.font = '700 15px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`KOSTKA D${os.diceMax}`, 407, 72);
    ctx.font = '700 48px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(String(os.diceVal), 407, 130);
    ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('[<] TYP  [>] RZUT', 407, 182);
    ctx.textAlign = 'left';

    drawFooterBar(ctx, th, '[OK] STOPER  [>] RZUT KOSTKA', '[BACK] APPS');
  }

  function renderBrowser(ctx, th) {
    const entries = getBrowserEntries();
    if (os.browserIdx >= entries.length) os.browserIdx = 0;
    const pathTitle = os.browserDir === 'root' ? 'ARCHIVE /ext' : `/ext/${os.browserDir}/`;
    drawStatusBar(ctx, th, pathTitle, `${entries.length} EL.`);

    const visible = 4;
    const start = Math.max(0, Math.min(Math.max(0, entries.length - visible), os.browserIdx - 1));
    for (let i = 0; i < visible; i++) {
      const idx = start + i;
      const item = entries[idx];
      if (!item) continue;
      const y = 50 + i * 40;
      const sel = idx === os.browserIdx;
      if (sel) { ctx.fillStyle = th.ink; ctx.fillRect(14, y - 4, LCD_W - 28, 34); ctx.fillStyle = th.bg0; }
      else ctx.fillStyle = th.ink;
      ctx.font = '700 15.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(trunc(item.name, 22), 22, y + 13);
      ctx.textAlign = 'right';
      ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(item.meta, LCD_W - 22, y + 13);
      ctx.textAlign = 'left';
    }

    drawFooterBar(ctx, th, '[OK] OTWORZ / WCZYTAJ', os.browserDir === 'root' ? '[BACK] PULPIT' : '[BACK] KATALOG WYZEJ');
  }

  function renderIButton(ctx, th) {
    drawStatusBar(ctx, th, 'iBUTTON · 1-WIRE', os.ibState.toUpperCase());
    ctx.fillStyle = th.ink;
    ctx.font = '700 19px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('Dallas DS1990A (Cyfral)', 20, 74);

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(20, 96, LCD_W - 40, 62);
    ctx.font = '700 18.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(os.ibState === 'idle' ? 'WCISNIJ [OK] ABY ODCZYTAC' : os.ibKey, LCD_W / 2, 128);
    ctx.textAlign = 'left';

    ctx.font = '600 14.5px "JetBrains Mono", Consolas, monospace';
    const stMsg = os.ibState === 'emulate'
      ? 'Status: Emulacja klucza 1-Wire...'
      : (os.ibState === 'read' ? 'Odczytano! [OK] Emuluj · [>] Zapisz do /ext' : 'Gotowy do odczytu pestki iButton.');
    ctx.fillText(stMsg, 20, 190);
    drawFooterBar(ctx, th, '[OK] ODCZYT / EMULUJ', '[>] ZAPISZ · [BACK]');
  }

  function renderU2F(ctx, th, now) {
    const authed = now < os.u2fAuthedUntil;
    drawStatusBar(ctx, th, 'U2F · FIDO2 TOKEN', authed ? 'OK' : 'WAIT');

    ctx.strokeStyle = th.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 60, LCD_W - 64, 114);

    ctx.fillStyle = th.ink;
    ctx.textAlign = 'center';
    ctx.font = '700 23px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(authed ? 'AUTORYZACJA OK!' : 'WYMAGANE POTWIERDZENIE', LCD_W / 2, 100);
    ctx.font = '600 15.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(authed ? 'Klucz FIDO2 zaakceptowany (+6 XP)' : 'Wcisnij [OK], aby zatwierdzic logowanie', LCD_W / 2, 142);
    ctx.textAlign = 'left';

    drawFooterBar(ctx, th, '[OK] POTWIERDZ U2F', '[BACK] MENU');
  }

  function renderSettings(ctx, th) {
    drawStatusBar(ctx, th, 'OS SETTINGS', `${os.settingsIdx + 1}/6`);
    const curTheme = LCD_THEMES[osPrefs.themeIdx];
    const muted = A() ? A().isMuted() : false;
    const rows = [
      `Kolor LCD:   < ${curTheme.name} >`,
      `Scena Pulpit:< ${DESK_SCENES[osPrefs.deskSceneIdx]} >`,
      `Siatka STN:  ${osPrefs.gridLines ? 'WLACZONA' : 'WYLACZONA'}`,
      `PIN Blokady: ${osPrefs.pinEnabled ? 'WL (^ ^ v >)' : 'WYLACZONY'}`,
      `Firmware:    ${String(extInfo.firmware || 'momentum').toUpperCase()}`,
      `Dzwiek/SFX:  ${muted ? 'WYCISZONY' : 'WLACZONY'}`
    ];

    const visible = 4;
    const start = Math.max(0, Math.min(rows.length - visible, os.settingsIdx - 1));
    for (let i = 0; i < visible; i++) {
      const idx = start + i;
      const y = 54 + i * 40;
      const sel = idx === os.settingsIdx;
      if (sel) { ctx.fillStyle = th.ink; ctx.fillRect(16, y - 14, LCD_W - 32, 32); ctx.fillStyle = th.bg0; }
      else ctx.fillStyle = th.ink;
      ctx.font = '700 16.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(`${sel ? '>' : ' '} ${rows[idx]}`, 24, y + 2);
    }

    drawFooterBar(ctx, th, '[OK / </>] ZMIEN', '[BACK] MENU');
  }

  function renderAbout(ctx, th) {
    drawStatusBar(ctx, th, 'SYSTEM & POWER INFO', 'v4.1');
    ctx.fillStyle = th.ink;
    ctx.font = '700 19.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('MECEPY BadUSB / BadKB v4.1', 20, 68);
    ctx.font = '600 14.5px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('Autor: Mecepy (by Mecepy Studio)', 20, 96);
    ctx.fillText('Virtual Flipper OS · 13 Apps + VFS', 20, 122);

    if (extInfo.usbConnected) {
      const bat = extInfo.usbBatteryPct != null ? `${extInfo.usbBatteryPct}%` : '--%';
      const volts = extInfo.usbBatteryVolts ? ` (${extInfo.usbBatteryVolts}V)` : '';
      const sd = extInfo.usbSdFreeLabel || 'OK';
      ctx.fillText(`USB: ${trunc(extInfo.usbDeviceName || 'Flipper', 14)} · BAT ${bat}${volts}`, 20, 152);
      ctx.fillText(`SD wolne: ${sd} · 40ms SAFE`, 20, 178);
    } else {
      ctx.fillText('Desk Mode: WASD/Strzalki + Zrzut PNG', 20, 152);
      ctx.fillText('URL: mecepy.github.io/BadUSB/', 20, 178);
    }
    drawFooterBar(ctx, th, '100% OFFLINE STUDIO', '[BACK] MENU');
  }

  // =========================================================================
  // 11. GŁÓWNA PĘTLA RENDEROWANIA LCD (DPR HiDPI)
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
      case 'desktop':     renderDesktop(ctx, th, now); break;
      case 'locked':      renderLocked(ctx, th); break;
      case 'passport':    renderPassport(ctx, th); break;
      case 'quick':       renderQuickActions(ctx, th); break;
      case 'menu':        renderMainMenu(ctx, th); break;
      case 'badkb':       renderBadKb(ctx, th, now); break;
      case 'subghz_menu': drawSimpleSubMenu(ctx, th, 'SUB-GHZ', 'RF', [
        { label: 'Frequency Analyzer', meta: 'RSSI 24-ch' },
        { label: 'Read (Przechwyc)', meta: 'AM650' },
        { label: 'Read RAW', meta: 'Oscyloskop' },
        { label: 'Saved Signals', meta: `${vfs.subghz.length} .sub` }
      ], os.subMenuIdx); break;
      case 'subghz':      renderSubGhz(ctx, th, now); break;
      case 'wifi':        renderWifiMarauder(ctx, th, now); break;
      case 'nfc_menu':    drawSimpleSubMenu(ctx, th, 'NFC 13.56 MHz', 'HF', [
        { label: 'Read Card / Tag', meta: 'MIFARE/NTAG' },
        { label: 'Saved Cards', meta: `${vfs.nfc.length} .nfc` },
        { label: 'Detect Reader', meta: 'MfKey32' }
      ], os.subMenuIdx); break;
      case 'nfc':         renderNfc(ctx, th, now); break;
      case 'rfid_menu':   drawSimpleSubMenu(ctx, th, '125 kHz RFID', 'LF', [
        { label: 'Read Key / Fob', meta: 'EM4100/HID' },
        { label: 'Saved Keys', meta: `${vfs.rfid.length} .rfid` }
      ], os.subMenuIdx); break;
      case 'rfid':        renderRfid(ctx, th, now); break;
      case 'ir_menu':     drawSimpleSubMenu(ctx, th, 'INFRARED', 'IR', [
        { label: 'Universal Remotes', meta: '5 profili' },
        { label: 'Learn New Remote', meta: 'RX Odczyt' },
        { label: 'Saved Remotes', meta: `${vfs.infrared.length} .ir` }
      ], os.subMenuIdx); break;
      case 'infrared':    renderInfrared(ctx, th); break;
      case 'gpio_menu':   drawSimpleSubMenu(ctx, th, 'GPIO & HARDWARE', '3.3V', [
        { label: 'Manual Pinout & LED', meta: 'RGB + Strobe' },
        { label: 'I2C Bus Scanner', meta: '0x00..0x7F' },
        { label: 'USB-UART Bridge', meta: '115200 8N1' }
      ], os.subMenuIdx); break;
      case 'gpio':        renderGpio(ctx, th); break;
      case 'apps_menu':   drawSimpleSubMenu(ctx, th, 'APPS & GAMES', `${APPS_LIST.length} APPS`, APPS_LIST.map((a) => ({ label: `[${a.tag}] ${a.label}`, meta: a.desc })), os.appsIdx); break;
      case 'tetris':      renderTetris(ctx, th, now); break;
      case 'snake':       renderSnake(ctx, th, now); break;
      case 'music':       renderMusicPlayer(ctx, th, now); break;
      case 'stopwatch':   renderStopwatch(ctx, th, now); break;
      case 'browser':     renderBrowser(ctx, th); break;
      case 'ibutton':     renderIButton(ctx, th); break;
      case 'u2f':         renderU2F(ctx, th, now); break;
      case 'settings':    renderSettings(ctx, th); break;
      case 'about':       renderAbout(ctx, th); break;
      default:            renderDesktop(ctx, th, now);
    }

    if (os.toastMsg && now < os.toastUntil) {
      ctx.fillStyle = th.ink;
      ctx.fillRect(32, LCD_H - 66, LCD_W - 64, 30);
      ctx.strokeStyle = th.bg0;
      ctx.lineWidth = 2;
      ctx.strokeRect(35, LCD_H - 63, LCD_W - 70, 24);
      ctx.fillStyle = th.bg0;
      ctx.font = '700 13.5px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(trunc(os.toastMsg, 36), LCD_W / 2, LCD_H - 51);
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
        os.screen === 'tetris' ||
        os.screen === 'stopwatch' ||
        os.screen === 'music' ||
        os.screen === 'subghz' ||
        os.screen === 'wifi' ||
        os.screen === 'nfc' ||
        os.screen === 'rfid' ||
        (os.screen === 'gpio' && os.ledColors[os.ledColorIdx] === 'STROBE') ||
        extInfo.simRunning
      );
      const minInterval = fastScreens ? 28 : 95;
      if (now - lastDrawTs < minInterval) return;
      lastDrawTs = now;
      if (os.screen === 'gpio' && os.ledColors[os.ledColorIdx] === 'STROBE') syncShellHardware(now);
      drawFrame(now);
    };
    rafId = requestAnimationFrame(tick);
  }

  // =========================================================================
  // 12. API PUBLICZNE DLA badusb-grafika.js I badusb-ui.js
  // =========================================================================
  function attach(mount, canvas, info) {
    mountEl = mount;
    canvasEl = canvas;
    if (info && typeof info === 'object') {
      extInfo = Object.assign({}, extInfo, info);
      if (extInfo.simRunning && !prevSimRunning) {
        leaveCurrentScreen();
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
