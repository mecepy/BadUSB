/* ==========================================================================
   MECEPY BadUSB / BadKB Studio — Baza Danych, Smart Blocks, Makr i Szablonów
   Plik: badusb-dane.js (Etap 4/9 v2.0 — 30 bloków: 12 inteligentnych narzędzi
   + 18 komend DuckyScript/BadKB, profile OFW/Momentum/Unleashed, 0 emoji)
   Autor: Mecepy (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBDane
   ========================================================================== */
(function () {
  'use strict';

  // =========================================================================
  // 1. PROFILE FIRMWARE FLIPPER ZERO
  // =========================================================================
  const FIRMWARES = Object.freeze({
    ofw: {
      id: 'ofw',
      name: 'Oficjalny (OFW)',
      appName: 'BadUSB',
      bt: true,
      btDefaultCmd: 'BLE_ID',
      stringDelay: true,
      mouse: true,
      duckyLang: false,
      maxHoldKeys: 5,
      hint: 'Oficjalny firmware Flipper Zero (1.x+): obsługuje USB (ID), Bluetooth (BLE_ID / BT_ID), STRING_DELAY, DEFAULT_STRING_DELAY, MEDIA, GLOBE, SYSRQ, HOLD (maks. 5 klawiszy) oraz akcje myszy.'
    },
    momentum: {
      id: 'momentum',
      name: 'Momentum (BadKB)',
      appName: 'BadKB',
      bt: true,
      btDefaultCmd: 'BT_ID',
      stringDelay: true,
      mouse: true,
      duckyLang: false,
      maxHoldKeys: 5,
      hint: 'Momentum Firmware (silnik BadKB): pełna obsługa USB (ID) oraz Bluetooth (BT_ID / BLE_ID), myszy z przytrzymaniem przycisku, MEDIA, GLOBE, STRING_DELAY, HOLD/RELEASE oraz układu klawiatury w menu BadKB.'
    },
    unleashed: {
      id: 'unleashed',
      name: 'Unleashed (BadKB)',
      appName: 'BadKB',
      bt: true,
      btDefaultCmd: 'BT_ID',
      stringDelay: true,
      mouse: true,
      duckyLang: true,
      maxHoldKeys: 5,
      hint: 'Unleashed Firmware (silnik BadKB): obsługuje pełny zestaw komend USB/Bluetooth, akcje myszy, MEDIA, STRING_DELAY oraz opcjonalną dyrektywę DUCKY_LANG do wymuszenia układu klawiatury.'
    }
  });

  // =========================================================================
  // 2. PRESETY URZĄDZEŃ USB (VID:PID), BLUETOOTH (MAC) I UKŁADÓW JĘZYKOWYCH
  // =========================================================================
  const USB_PRESETS = Object.freeze([
    { label: 'Własne / Ręczne', vidPid: '', desc: '' },
    { label: 'Logitech K120 USB Keyboard', vidPid: '046D:C31C', desc: 'Logitech:USB Keyboard' },
    { label: 'Logitech Unifying Receiver', vidPid: '046D:C52B', desc: 'Logitech:USB Receiver' },
    { label: 'Dell KB216 Wired Keyboard', vidPid: '413C:2113', desc: 'Dell:Dell KB216 Wired Keyboard' },
    { label: 'Microsoft Wired Keyboard 600', vidPid: '045E:0750', desc: 'Microsoft:Wired Keyboard 600' },
    { label: 'Apple Magic / Aluminum USB', vidPid: '05AC:024F', desc: 'Apple Inc.:Apple Keyboard' },
    { label: 'HP Elite USB Keyboard', vidPid: '03F0:034A', desc: 'HP:HP Elite USB Keyboard' },
    { label: 'Lenovo Preferred Pro II', vidPid: '17EF:608C', desc: 'Lenovo:Traditional USB Keyboard' },
    { label: 'Cherry KC 1000 Office', vidPid: '046A:0023', desc: 'Cherry GmbH:HID Keyboard' },
    { label: 'Corsair K70 Gaming HID', vidPid: '1B1C:1B13', desc: 'Corsair:Gaming Keyboard' }
  ]);

  const BT_PRESETS = Object.freeze([
    { label: 'Własne / Ręczne', mac: '', name: '' },
    { label: 'Logitech MX Keys', mac: 'D4:6A:6A:12:34:56', name: 'Logitech MX Keys' },
    { label: 'Apple Magic Keyboard', mac: 'A4:83:E7:45:67:89', name: 'Magic Keyboard' },
    { label: 'Microsoft Designer Compact', mac: '60:45:BD:21:43:65', name: 'Designer Compact KB' },
    { label: 'Keychron K2 Mechanical', mac: 'E4:65:B8:33:22:11', name: 'Keychron K2' },
    { label: 'Logitech K380 Multi-Device', mac: 'D4:6A:6A:98:76:54', name: 'Keyboard K380' },
    { label: 'Generic HID Keyboard', mac: 'CA:FE:BA:BE:01:02', name: 'BT HID Keyboard' }
  ]);

  const DUCKY_LANGS = Object.freeze([
    { code: '', label: 'Domyślny z ustawień Flippera (brak dyrektywy)' },
    { code: 'pl', label: 'pl — Polski (Programisty)' },
    { code: 'us', label: 'us — Angielski (en-US)' },
    { code: 'gb', label: 'gb — Brytyjski (en-UK)' },
    { code: 'de', label: 'de — Niemiecki (QWERTZ)' },
    { code: 'fr', label: 'fr — Francuski (AZERTY)' },
    { code: 'es', label: 'es — Hiszpański' }
  ]);

  // =========================================================================
  // 3. KLAWISZE SPECJALNE, MULTIMEDIA, SMART PRESETY I POLSKIE ZNAKI
  // =========================================================================
  const SPECIAL_KEYS = Object.freeze([
    'r', 't', 'c', 'v', 'x', 'a', 's', 'z', 'y', 'l', 'd', 'e', 'f', 'w', 'q', 'n', 'p', 'k',
    'ENTER', 'SPACE', 'TAB', 'ESC', 'BACKSPACE', 'DELETE', 'INSERT',
    'UP', 'DOWN', 'LEFT', 'RIGHT', 'HOME', 'END', 'PAGEUP', 'PAGEDOWN',
    'PRINTSCREEN', 'SCROLLLOCK', 'PAUSE', 'CAPSLOCK', 'NUMLOCK', 'MENU',
    'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'
  ]);

  const HOLDABLE_KEYS = Object.freeze([
    'SHIFT', 'CTRL', 'ALT', 'GUI',
    'LEFTCLICK', 'RIGHTCLICK', 'MIDDLECLICK',
    'SPACE', 'ENTER', 'TAB', 'UP', 'DOWN', 'LEFT', 'RIGHT',
    'w', 'a', 's', 'd', 'e', 'f'
  ]);

  const MEDIA_KEYS = Object.freeze([
    { code: 'PLAY_PAUSE',  label: 'PLAY_PAUSE — Odtwórz / Pauza' },
    { code: 'VOLUME_UP',   label: 'VOLUME_UP — Głośniej' },
    { code: 'VOLUME_DOWN', label: 'VOLUME_DOWN — Ciszej' },
    { code: 'MUTE',        label: 'MUTE — Wycisz dźwięk' },
    { code: 'NEXT_TRACK',  label: 'NEXT_TRACK — Następny utwór' },
    { code: 'PREV_TRACK',  label: 'PREV_TRACK — Poprzedni utwór' },
    { code: 'STOP',        label: 'STOP — Zatrzymaj odtwarzanie' },
    { code: 'BRIGHT_UP',   label: 'BRIGHT_UP — Rozjaśnij ekran' },
    { code: 'BRIGHT_DOWN', label: 'BRIGHT_DOWN — Przyciemnij ekran' },
    { code: 'SNAPSHOT',    label: 'SNAPSHOT — Migawka aparatu (telefon)' },
    { code: 'REFRESH',     label: 'REFRESH — Odśwież przeglądarkę' },
    { code: 'EJECT',       label: 'EJECT — Wysuń napęd / klawiatura iOS' },
    { code: 'POWER',       label: 'POWER — Przycisk zasilania / uśpij' },
    { code: 'FN',          label: 'FN — Klawisz Fn / Globe (Mac)' }
  ]);

  const GLOBE_SHORTCUTS = Object.freeze([
    { key: 'h',     label: 'GLOBE h — Ekran główny (iPadOS)' },
    { key: 'c',     label: 'GLOBE c — Centrum sterowania (macOS/iPadOS)' },
    { key: 'n',     label: 'GLOBE n — Centrum powiadomień' },
    { key: 'f',     label: 'GLOBE f — Pełny ekran aplikacji (macOS)' },
    { key: 'q',     label: 'GLOBE q — Szybka notatka' },
    { key: 'a',     label: 'GLOBE a — Dock (macOS)' },
    { key: 'e',     label: 'GLOBE e — Selektor znaków' },
    { key: 'SPACE', label: 'GLOBE SPACE — Zmiana języka klawiatury' }
  ]);

  const ALTCHAR_PRESETS = Object.freeze([
    { code: '0169', label: '© (0169)' },
    { code: '0174', label: '® (0174)' },
    { code: '0128', label: '€ (0128)' },
    { code: '0176', label: '° (0176)' },
    { code: '0181', label: 'µ (0181)' },
    { code: '0151', label: '— (0151)' },
    { code: '64',   label: '@ (64)' },
    { code: '92',   label: '\\ (92)' }
  ]);

  const SYSRQ_KEYS = Object.freeze([
    { key: 's', label: 'SYSRQ s — Synchronizuj dyski (Sync)' },
    { key: 'u', label: 'SYSRQ u — Przemontuj partycje Read-Only' },
    { key: 'b', label: 'SYSRQ b — Natychmiastowy restart (Reboot)' },
    { key: 'o', label: 'SYSRQ o — Natychmiastowe wyłączenie (Poweroff)' },
    { key: 'f', label: 'SYSRQ f — Wywołaj OOM Killer' },
    { key: 'k', label: 'SYSRQ k — Zabij procesy na bieżącym TTY' }
  ]);

  // Podpowiedzi dla Smart Blocks
  const SMART_APP_PRESETS = Object.freeze({
    windows: [
      { value: 'notepad', label: 'Notatnik (notepad)' },
      { value: 'calc', label: 'Kalkulator (calc)' },
      { value: 'mspaint', label: 'Paint (mspaint)' },
      { value: 'powershell', label: 'PowerShell' },
      { value: 'cmd', label: 'Wiersz poleceń (cmd)' },
      { value: 'wt', label: 'Windows Terminal (wt)' },
      { value: 'explorer', label: 'Eksplorator plików' },
      { value: 'taskmgr', label: 'Menedżer zadań (taskmgr)' },
      { value: 'ms-settings:', label: 'Ustawienia Windows' },
      { value: 'code', label: 'Visual Studio Code (code)' }
    ],
    macos: [
      { value: 'Terminal', label: 'Terminal' },
      { value: 'Safari', label: 'Safari' },
      { value: 'TextEdit', label: 'TextEdit' },
      { value: 'Calculator', label: 'Kalkulator' },
      { value: 'Finder', label: 'Finder' },
      { value: 'Visual Studio Code', label: 'Visual Studio Code' }
    ],
    linux: [
      { value: 'gnome-terminal', label: 'GNOME Terminal' },
      { value: 'firefox', label: 'Firefox' },
      { value: 'nautilus', label: 'Pliki (Nautilus)' },
      { value: 'code', label: 'Visual Studio Code' },
      { value: 'gedit', label: 'Edytor tekstu (gedit)' }
    ]
  });

  const SMART_FOLDER_PRESETS = Object.freeze({
    windows: [
      { value: '%USERPROFILE%\\Desktop', label: 'Pulpit (%USERPROFILE%\\Desktop)' },
      { value: '%USERPROFILE%\\Downloads', label: 'Pobrane (%USERPROFILE%\\Downloads)' },
      { value: '%USERPROFILE%\\Documents', label: 'Dokumenty (%USERPROFILE%\\Documents)' },
      { value: '%APPDATA%', label: 'AppData Roaming (%APPDATA%)' },
      { value: '%TEMP%', label: 'Folder tymczasowy (%TEMP%)' },
      { value: 'C:\\', label: 'Dysk C:\\' }
    ],
    macos: [
      { value: '~/Desktop', label: 'Biurko (~/Desktop)' },
      { value: '~/Downloads', label: 'Pobrane (~/Downloads)' },
      { value: '~/Documents', label: 'Dokumenty (~/Documents)' },
      { value: '/Applications', label: 'Aplikacje (/Applications)' }
    ],
    linux: [
      { value: '~/Desktop', label: 'Pulpit (~/Desktop)' },
      { value: '~/Downloads', label: 'Pobrane (~/Downloads)' },
      { value: '~/Documents', label: 'Dokumenty (~/Documents)' },
      { value: '/tmp', label: 'Tymczasowy (/tmp)' }
    ]
  });

  const SMART_SYSTEM_ACTIONS = Object.freeze([
    { code: 'lock',       label: 'Zablokuj ekran sesji' },
    { code: 'desktop',    label: 'Pokaż pulpit (zminimalizuj okna)' },
    { code: 'screenshot', label: 'Zrób zrzut ekranu' },
    { code: 'mute',       label: 'Wycisz / włącz dźwięk (MEDIA MUTE)' },
    { code: 'vol_up',     label: 'Podgłośnij o 5 kroków' },
    { code: 'vol_down',   label: 'Ścisz o 5 kroków' },
    { code: 'taskmgr',    label: 'Otwórz Menedżer zadań / Monitor aktywności' },
    { code: 'sleep',      label: 'Uśpij komputer (POWER)' }
  ]);

  const SMART_WINDOW_ACTIONS = Object.freeze([
    { code: 'close',      label: 'Zamknij aktywne okno (Alt+F4 / Cmd+Q)' },
    { code: 'maximize',   label: 'Maksymalizuj okno' },
    { code: 'minimize',   label: 'Minimalizuj okno' },
    { code: 'snap_left',  label: 'Przypnij okno do lewej krawędzi' },
    { code: 'snap_right', label: 'Przypnij okno do prawej krawędzi' },
    { code: 'switch',     label: 'Przełącz na poprzednie okno (Alt+Tab / Cmd+Tab)' },
    { code: 'new_tab',    label: 'Nowa karta w przeglądarce (Ctrl/Cmd+T)' },
    { code: 'close_tab',  label: 'Zamknij kartę (Ctrl/Cmd+W)' },
    { code: 'fullscreen', label: 'Pełny ekran (F11 / Ctrl+Cmd+F)' }
  ]);

  const SMART_DIAG_MODES = Object.freeze([
    { code: 'basic',     label: 'Podstawowy: host, użytkownik, system i CPU' },
    { code: 'network',   label: 'Sieć: adresy IP, brama, DNS i ping' },
    { code: 'storage',   label: 'Dyski: wolne miejsce i partycje' },
    { code: 'processes', label: 'Procesy: TOP 10 użycia CPU / RAM' }
  ]);

  const PL_TO_ASCII = Object.freeze({
    'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z',
    'Ą': 'A', 'Ć': 'C', 'Ę': 'E', 'Ł': 'L', 'Ń': 'N', 'Ó': 'O', 'Ś': 'S', 'Ź': 'Z', 'Ż': 'Z'
  });

  // =========================================================================
  // 4. KATALOG 30 TYPÓW BLOKÓW (4 KATEGORIE: smart, basic, hid, flow)
  // =========================================================================
  const COMMAND_DEFS = Object.freeze([
    // --- KATEGORIA 1: INTELIGENTNE NARZĘDZIA (12 SMART BLOCKS) ---
    { type: 'SMART_RUN_APP',     cat: 'smart', smart: true,  label: 'Uruchom program',  sub: 'Nazwa / ścieżka .exe',  code: 'RUN APP',      badge: 'b-smart', icon: 'app',       badkb: false },
    { type: 'SMART_OPEN_FOLDER', cat: 'smart', smart: true,  label: 'Otwórz folder',    sub: 'Eksplorator / Finder',  code: 'FOLDER',       badge: 'b-smart', icon: 'folder',    badkb: false },
    { type: 'SMART_OPEN_URL',    cat: 'smart', smart: true,  label: 'Otwórz stronę',    sub: 'Adres URL / Incognito', code: 'OPEN URL',     badge: 'b-smart', icon: 'globe',     badkb: false },
    { type: 'SMART_SHELL_CMD',   cat: 'smart', smart: true,  label: 'Polecenie konsoli',sub: 'PS / CMD / Terminal',   code: 'CONSOLE',      badge: 'b-smart', icon: 'terminal',  badkb: false },
    { type: 'SMART_CREATE_FILE', cat: 'smart', smart: true,  label: 'Utwórz plik',      sub: 'Zapis tekstu na dysk',  code: 'WRITE FILE',   badge: 'b-smart', icon: 'filePlus',  badkb: false },
    { type: 'SMART_CLIPBOARD',   cat: 'smart', smart: true,  label: 'Schowek + Wklej',  sub: 'Szybkie wklejanie',     code: 'CLIPBOARD',    badge: 'b-smart', icon: 'clipboard', badkb: false },
    { type: 'SMART_POPUP',       cat: 'smart', smart: true,  label: 'Okno komunikatu',  sub: 'Popup z tytułem',       code: 'POPUP',        badge: 'b-smart', icon: 'popup',     badkb: false },
    { type: 'SMART_DOWNLOAD',    cat: 'smart', smart: true,  label: 'Pobierz plik',     sub: 'Zapis z adresu URL',    code: 'DOWNLOAD',     badge: 'b-smart', icon: 'cloudDown', badkb: false },
    { type: 'SMART_SYSTEM',      cat: 'smart', smart: true,  label: 'Akcja systemu',    sub: 'Blokada, zrzut, audio', code: 'SYSTEM',       badge: 'b-smart', icon: 'power',     badkb: false },
    { type: 'SMART_WINDOW',      cat: 'smart', smart: true,  label: 'Steruj oknem',     sub: 'Zamknij, przypnij, tab',code: 'WINDOW',       badge: 'b-smart', icon: 'window',    badkb: false },
    { type: 'SMART_AUTO_LOGIN',  cat: 'smart', smart: true,  label: 'Auto-formularz',   sub: 'Pole 1 + TAB + Pole 2', code: 'AUTO-FILL',    badge: 'b-smart', icon: 'keyLogin',  badkb: false },
    { type: 'SMART_NET_DIAG',    cat: 'smart', smart: true,  label: 'Diagnostyka PC',   sub: 'Sieć, dyski, raport',   code: 'DIAGNOSTICS',  badge: 'b-smart', icon: 'activity',  badkb: false },

    // --- KATEGORIA 2: TEKST I KLAWIATURA (9 PODSTAWOWYCH) ---
    { type: 'STRINGLN',          cat: 'basic', smart: false, label: 'Tekst + Enter',    sub: 'STRINGLN',              code: 'STRINGLN',     badge: 'b-text',  icon: 'textEnter', badkb: false },
    { type: 'STRING',            cat: 'basic', smart: false, label: 'Wpisz tekst',      sub: 'STRING (bez Enter)',    code: 'STRING',       badge: 'b-text',  icon: 'text',      badkb: false },
    { type: 'STRING_DELAY',      cat: 'basic', smart: false, label: 'Wolny tekst',      sub: 'STRING_DELAY ms',       code: 'STRING_DELAY', badge: 'b-text',  icon: 'slowText',  badkb: false },
    { type: 'HOTKEY',            cat: 'basic', smart: false, label: 'Skrót klaw.',      sub: 'CTRL / ALT / GUI',      code: 'HOTKEY',       badge: 'b-key',   icon: 'keyboard',  badkb: false },
    { type: 'ENTER',             cat: 'basic', smart: false, label: 'Klawisz Enter',    sub: 'Pojedynczy ENTER',      code: 'ENTER',        badge: 'b-key',   icon: 'enter',     badkb: false },
    { type: 'HOLD_RELEASE',      cat: 'basic', smart: false, label: 'Przytrzymaj',      sub: 'HOLD / RELEASE',        code: 'HOLD/RELEASE', badge: 'b-key',   icon: 'hold',      badkb: false },
    { type: 'ALTCHAR',           cat: 'basic', smart: false, label: 'Kod Alt+Num',      sub: 'Znak specjalny Win',    code: 'ALTCHAR',      badge: 'b-text',  icon: 'altcode',   badkb: false },
    { type: 'GLOBE',             cat: 'basic', smart: false, label: 'Mac Globe / Fn',   sub: 'Skróty macOS/iPadOS',   code: 'GLOBE',        badge: 'b-key',   icon: 'macos',     badkb: false },
    { type: 'SYSRQ',             cat: 'basic', smart: false, label: 'Linux SysRq',      sub: 'Magic SysRq',           code: 'SYSRQ',        badge: 'b-key',   icon: 'linux',     badkb: false },

    // --- KATEGORIA 3: MYSZ I MULTIMEDIA (3 HID) ---
    { type: 'MOUSEMOVE',         cat: 'hid',   smart: false, label: 'Ruch myszy',       sub: 'Pad kierunkowy X/Y',    code: 'MOUSEMOVE',    badge: 'b-mouse', icon: 'mouse',     badkb: true  },
    { type: 'MOUSEACTION',       cat: 'hid',   smart: false, label: 'Klik / Scroll',    sub: 'Lewy, prawy, kółko',    code: 'MOUSE',        badge: 'b-mouse', icon: 'click',     badkb: true  },
    { type: 'MEDIA',             cat: 'hid',   smart: false, label: 'Multimedia',       sub: 'Głośność, pauza, ekran',code: 'MEDIA',        badge: 'b-key',   icon: 'media',     badkb: false },

    // --- KATEGORIA 4: CZAS I STEROWANIE (6 FLOW) ---
    { type: 'DELAY',             cat: 'flow',  smart: false, label: 'Opóźnienie',       sub: 'Pauza w milisekundach', code: 'DELAY',        badge: 'b-time',  icon: 'delay',     badkb: false },
    { type: 'DEFAULT_DELAY',     cat: 'flow',  smart: false, label: 'Stałe opóźn.',     sub: 'Po każdej komendzie',   code: 'DEFAULT_DELAY',badge: 'b-time',  icon: 'clock',     badkb: false },
    { type: 'DEFAULT_STRING_DELAY', cat: 'flow', smart: false, label: 'Tempo pisania',  sub: 'Pauza między znakami',  code: 'DEF_STR_DELAY',badge: 'b-time',  icon: 'slowText',  badkb: false },
    { type: 'REPEAT',            cat: 'flow',  smart: false, label: 'Powtórz krok',     sub: 'REPEAT poprzedni',      code: 'REPEAT',       badge: 'b-flow',  icon: 'repeat',    badkb: false },
    { type: 'WAIT_FOR_BUTTON_PRESS', cat: 'flow', smart: false, label: 'Czekaj na OK',  sub: 'Pauza na przycisk',     code: 'WAIT_BUTTON',  badge: 'b-flow',  icon: 'pause',     badkb: false },
    { type: 'REM',               cat: 'flow',  smart: false, label: 'Komentarz',        sub: 'Notatka w kodzie',      code: 'REM',          badge: 'b-rem',   icon: 'comment',   badkb: false }
  ]);

  const COMMAND_MAP = new Map(COMMAND_DEFS.map((c) => [c.type, c]));

  // Domyślne ustawienia indywidualne (dla każdego kafelka)
  const DEFAULT_STEP_OPTS = Object.freeze({
    repeat: 1,          // 1..99 (powtórzenie tego jednego kroku)
    delayBefore: 0,     // dodatkowe DELAY przed tym krokiem (ms)
    delayAfter: 0,      // dodatkowe DELAY po tym kroku (ms)
    charDelay: 0,       // indywidualne STRING_DELAY (ms, 0 = domyślne)
    plMode: 'inherit',  // 'inherit' | 'ascii' | 'altstring' | 'raw'
    note: ''            // własny komentarz REM dodawany nad tym krokiem
  });

  const STEP_DEFAULTS = Object.freeze({
    // Smart Blocks
    SMART_RUN_APP:     { app: 'notepad', args: '', asAdmin: false, waitMs: 800 },
    SMART_OPEN_FOLDER: { path: '%USERPROFILE%\\Desktop', waitMs: 700 },
    SMART_OPEN_URL:    { url: 'https://mecepy.github.io/', browser: 'default', incognito: false, waitMs: 700 },
    SMART_SHELL_CMD:   { shell: 'powershell', command: 'hostname; Get-Date', asAdmin: false, keepOpen: true, minimized: false, waitMs: 900 },
    SMART_CREATE_FILE: { path: '%USERPROFILE%\\Desktop\\notatka.txt', content: 'Utworzono przez Flipper Zero\nMECEPY BadUSB Studio', openAfter: true, waitMs: 600 },
    SMART_CLIPBOARD:   { text: 'Tekst wklejony ze schowka przez Flipper Zero', pasteNow: true, pressEnter: false },
    SMART_POPUP:       { title: 'MECEPY BadUSB', message: 'Test zakonczenia skryptu Flipper Zero!', iconType: 'info' },
    SMART_DOWNLOAD:    { url: 'https://example.com/plik.txt', dest: '%USERPROFILE%\\Downloads\\plik.txt', openAfter: false, waitMs: 1200 },
    SMART_SYSTEM:      { action: 'lock' },
    SMART_WINDOW:      { action: 'minimize' },
    SMART_AUTO_LOGIN:  { field1: 'uzytkownik@example.com', field2: 'MojeHaslo123', tabCount: 1, pressEnter: true, stepDelay: 150 },
    SMART_NET_DIAG:    { mode: 'network', saveToFile: false },

    // Podstawowe
    DELAY:                { ms: 500 },
    DEFAULT_DELAY:        { ms: 50 },
    DEFAULT_STRING_DELAY: { ms: 25 },
    STRING:               { text: 'Hello Flipper Zero' },
    STRINGLN:             { text: 'echo Hello Flipper Zero' },
    STRING_DELAY:         { delay: 40, text: 'Wolne, bezpieczne wpisywanie', pressEnter: true },
    HOTKEY:               { mods: ['GUI'], key: 'r' },
    ENTER:                {},
    MEDIA:                { mediaKey: 'PLAY_PAUSE' },
    REPEAT:               { count: 3 },
    MOUSEMOVE:            { x: 40, y: 0 },
    MOUSEACTION:          { action: 'LEFTCLICK', scroll: -3 },
    HOLD_RELEASE:         { mode: 'HOLD', key: 'SHIFT' },
    WAIT_FOR_BUTTON_PRESS:{},
    ALTCHAR:              { code: '0169' },
    GLOBE:                { key: 'SPACE' },
    SYSRQ:                { key: 's' },
    REM:                  { text: 'Notatka / opis sekcji' }
  });

  function normalizeStepOpts(rawOpts) {
    const src = rawOpts && typeof rawOpts === 'object' ? rawOpts : {};
    const pl = ['inherit', 'ascii', 'altstring', 'raw'].includes(src.plMode) ? src.plMode : 'inherit';
    return {
      repeat: Math.max(1, Math.min(99, parseInt(src.repeat, 10) || 1)),
      delayBefore: Math.max(0, Math.min(60000, parseInt(src.delayBefore, 10) || 0)),
      delayAfter: Math.max(0, Math.min(60000, parseInt(src.delayAfter, 10) || 0)),
      charDelay: Math.max(0, Math.min(5000, parseInt(src.charDelay, 10) || 0)),
      plMode: pl,
      note: String(src.note || '')
    };
  }

  function createStepData(type, overrides = {}) {
    const base = STEP_DEFAULTS[type] || {};
    const cloned = JSON.parse(JSON.stringify(base));
    const merged = Object.assign({ type, enabled: true }, cloned, overrides);
    merged.opts = normalizeStepOpts(overrides.opts);
    return merged;
  }

  // =========================================================================
  // 5. GOTOWE MAKRA (DOPASOWANE DO WINDOWS / MACOS / LINUX)
  // =========================================================================
  const OS_MACROS = Object.freeze({
    windows: [
      {
        id: 'win_run',
        title: 'Otwórz okno Uruchom (Win + R)',
        desc: 'Wywołuje okno Uruchom z bezpieczną pauzą 600 ms.',
        steps: [
          { type: 'REM', text: 'Otwarcie okna Uruchom (Windows)' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
          { type: 'DELAY', ms: 600 }
        ]
      },
      {
        id: 'win_ps',
        title: 'Otwórz Windows PowerShell',
        desc: 'Win+R -> powershell -> Enter + 1000 ms na start powłoki.',
        steps: [
          { type: 'SMART_RUN_APP', app: 'powershell', args: '', asAdmin: false, waitMs: 1000 }
        ]
      },
      {
        id: 'win_ps_admin',
        title: 'PowerShell jako Administrator (UAC)',
        desc: 'Uruchamia PowerShell z podniesionymi uprawnieniami i potwierdza UAC.',
        steps: [
          { type: 'SMART_RUN_APP', app: 'powershell', args: '', asAdmin: true, waitMs: 1100 }
        ]
      },
      {
        id: 'win_notepad_test',
        title: 'Szybki test w Notatniku',
        desc: 'Uruchamia Notatnik i wpisuje testową wiadomość.',
        steps: [
          { type: 'SMART_RUN_APP', app: 'notepad', args: '', asAdmin: false, waitMs: 900 },
          { type: 'STRINGLN', text: 'Czesc! Test Flipper Zero BadUSB / BadKB dziala poprawnie.' }
        ]
      },
      {
        id: 'win_open_downloads',
        title: 'Otwórz folder Pobrane',
        desc: 'Otwiera Eksplorator bezpośrednio w folderze Pobrane.',
        steps: [
          { type: 'SMART_OPEN_FOLDER', path: '%USERPROFILE%\\Downloads', waitMs: 700 }
        ]
      },
      {
        id: 'win_popup_ok',
        title: 'Wyświetl komunikat (Popup)',
        desc: 'Pokazuje okno informacyjne Windows z własną treścią.',
        steps: [
          { type: 'SMART_POPUP', title: 'Flipper Zero', message: 'Skrypt wykonany pomyslnie!', iconType: 'info' }
        ]
      },
      {
        id: 'win_diag_net',
        title: 'Diagnostyka sieci (IP, brama, DNS)',
        desc: 'Otwiera konsolę i wyświetla kompletny podgląd sieci.',
        steps: [
          { type: 'SMART_NET_DIAG', mode: 'network', saveToFile: false }
        ]
      },
      {
        id: 'win_lock',
        title: 'Zablokuj komputer (Win + L)',
        desc: 'Natychmiastowe zablokowanie sesji Windows.',
        steps: [
          { type: 'SMART_SYSTEM', action: 'lock' }
        ]
      }
    ],

    macos: [
      {
        id: 'mac_spotlight',
        title: 'Otwórz Spotlight (Cmd + Space)',
        desc: 'Wywołuje wyszukiwarkę Spotlight + DELAY 500 ms.',
        steps: [
          { type: 'HOTKEY', mods: ['GUI'], key: 'SPACE' },
          { type: 'DELAY', ms: 500 }
        ]
      },
      {
        id: 'mac_terminal',
        title: 'Otwórz Terminal (macOS)',
        desc: 'Uruchamia Terminal przez Spotlight z bezpieczną pauzą.',
        steps: [
          { type: 'SMART_RUN_APP', app: 'Terminal', args: '', asAdmin: false, waitMs: 1000 }
        ]
      },
      {
        id: 'mac_downloads',
        title: 'Otwórz folder Pobrane w Finderze',
        desc: 'Otwiera ~/Downloads przez Terminal/open.',
        steps: [
          { type: 'SMART_OPEN_FOLDER', path: '~/Downloads', waitMs: 700 }
        ]
      },
      {
        id: 'mac_popup',
        title: 'Okno komunikatu macOS (osascript)',
        desc: 'Wyświetla natywne okno dialogowe macOS.',
        steps: [
          { type: 'SMART_POPUP', title: 'Flipper Zero', message: 'Test macOS zakonczony!', iconType: 'info' }
        ]
      },
      {
        id: 'mac_diag',
        title: 'Raport systemu macOS',
        desc: 'Wypisuje wersję systemu, architekturę i IP.',
        steps: [
          { type: 'SMART_NET_DIAG', mode: 'basic', saveToFile: false }
        ]
      },
      {
        id: 'mac_lock',
        title: 'Zablokuj ekran (Ctrl + Cmd + Q)',
        desc: 'Blokuje bieżącą sesję macOS.',
        steps: [
          { type: 'SMART_SYSTEM', action: 'lock' }
        ]
      }
    ],

    linux: [
      {
        id: 'lin_terminal',
        title: 'Otwórz Terminal (Ctrl + Alt + T)',
        desc: 'Standardowy skrót Ubuntu/GNOME/Mint + DELAY 800 ms.',
        steps: [
          { type: 'HOTKEY', mods: ['CTRL', 'ALT'], key: 't' },
          { type: 'DELAY', ms: 800 }
        ]
      },
      {
        id: 'lin_downloads',
        title: 'Otwórz folder Pobrane (xdg-open)',
        desc: 'Otwiera ~/Downloads w domyślnym menedżerze plików.',
        steps: [
          { type: 'SMART_OPEN_FOLDER', path: '~/Downloads', waitMs: 700 }
        ]
      },
      {
        id: 'lin_diag',
        title: 'Diagnostyka systemu i sieci',
        desc: 'Wypisuje kernel, hosta, IP i zajętość dysku.',
        steps: [
          { type: 'SMART_NET_DIAG', mode: 'network', saveToFile: false }
        ]
      },
      {
        id: 'lin_lock',
        title: 'Zablokuj ekran (Super + L)',
        desc: 'Blokada sesji graficznej Linux.',
        steps: [
          { type: 'SMART_SYSTEM', action: 'lock' }
        ]
      }
    ]
  });

  // =========================================================================
  // 6. PEŁNE SZABLONY SKRYPTÓW (V2.0 — Z INTELIGENTNYMI BLOKAMI)
  // =========================================================================
  const TEMPLATES = Object.freeze([
    {
      id: 'tpl_first_test',
      os: 'windows',
      filename: 'test_notatnik',
      title: 'Pierwszy test Flippera (Smart + Notatnik)',
      desc: 'Uruchamia Notatnik inteligentnym blokiem, wpisuje tekst i pokazuje komunikat OK.',
      header: { mode: 'usb', vidPid: '046D:C31C', usbDesc: 'Logitech:USB Keyboard', initDelay: '1000', defaultDelay: '' },
      steps: [
        { type: 'SMART_RUN_APP', app: 'notepad', args: '', asAdmin: false, waitMs: 900 },
        { type: 'STRING_DELAY', delay: 30, text: 'Flipper Zero polaczyl sie jako klawiatura HID!', pressEnter: true },
        { type: 'STRINGLN', text: 'Wygenerowano w MECEPY BadUSB Studio v2.0.' }
      ]
    },
    {
      id: 'tpl_workspace_boot',
      os: 'windows',
      filename: 'start_pracy',
      title: 'Szybki start stanowiska (Folder + Strona + App)',
      desc: 'Jednym kliknięciem otwiera folder Projektów, stronę WWW i aplikację roboczą.',
      header: { mode: 'usb', vidPid: '413C:2113', usbDesc: 'Dell:Dell KB216 Wired Keyboard', initDelay: '1000', defaultDelay: '' },
      steps: [
        { type: 'SMART_OPEN_FOLDER', path: '%USERPROFILE%\\Desktop', waitMs: 600 },
        { type: 'SMART_OPEN_URL', url: 'https://mecepy.github.io/', browser: 'default', incognito: false, waitMs: 800 },
        { type: 'SMART_POPUP', title: 'Stanowisko gotowe', message: 'Wszystkie narzedzia zostaly uruchomione.', iconType: 'info' }
      ]
    },
    {
      id: 'tpl_win_report',
      os: 'windows',
      filename: 'raport_pc',
      title: 'Raport diagnostyczny PC na Pulpit',
      desc: 'Zbiera informacje o sieci i systemie i zapisuje czytelny plik raport_pc.txt na Pulpicie.',
      header: { mode: 'usb', vidPid: '046D:C31C', usbDesc: 'Logitech:USB Keyboard', initDelay: '1000', defaultDelay: '' },
      steps: [
        { type: 'SMART_NET_DIAG', mode: 'basic', saveToFile: true },
        { type: 'SMART_POPUP', title: 'Diagnostyka PC', message: 'Raport zostal zapisany na Pulpicie (raport_pc.txt).', iconType: 'info' }
      ]
    },
    {
      id: 'tpl_mouse_jiggler',
      os: 'windows',
      filename: 'mouse_jiggler',
      title: 'Mouse Jiggler (Anty-wygaszacz z powtórzeniem)',
      desc: 'Porusza myszą co 10 sekund z wykorzystaniem ustawień powtórzenia kafelka.',
      header: { mode: 'default', initDelay: '500', defaultDelay: '' },
      steps: [
        { type: 'REM', text: 'Mouse Jiggler - porusza kursorem, aby ekran nie zgasl' },
        { type: 'MOUSEMOVE', x: 24, y: 0, opts: { delayAfter: 300 } },
        { type: 'MOUSEMOVE', x: -24, y: 0, opts: { delayAfter: 10000 } },
        { type: 'MOUSEMOVE', x: 24, y: 0, opts: { delayAfter: 300 } },
        { type: 'MOUSEMOVE', x: -24, y: 0, opts: { delayAfter: 10000 } },
        { type: 'WAIT_FOR_BUTTON_PRESS' }
      ]
    },
    {
      id: 'tpl_bt_media',
      os: 'windows',
      filename: 'bt_pilot_media',
      title: 'Pilot multimedialny Bluetooth (BadKB)',
      desc: 'Łączy się po Bluetooth, steruje odtwarzaniem i głośnością po wciśnięciu OK na Flipperze.',
      header: { mode: 'bt', btCmd: 'BT_ID', mac: 'D4:6A:6A:12:34:56', btName: 'Flipper Media Remote', initDelay: '800', defaultDelay: '' },
      steps: [
        { type: 'MEDIA', mediaKey: 'PLAY_PAUSE' },
        { type: 'WAIT_FOR_BUTTON_PRESS' },
        { type: 'MEDIA', mediaKey: 'VOLUME_UP', opts: { repeat: 5, delayAfter: 100 } },
        { type: 'WAIT_FOR_BUTTON_PRESS' },
        { type: 'MEDIA', mediaKey: 'NEXT_TRACK' }
      ]
    },
    {
      id: 'tpl_create_note',
      os: 'windows',
      filename: 'utworz_notatke',
      title: 'Utwórz i otwórz notatkę na Pulpicie',
      desc: 'Tworzy plik tekstowy z własną treścią i od razu go wyświetla.',
      header: { mode: 'default', initDelay: '800', defaultDelay: '' },
      steps: [
        {
          type: 'SMART_CREATE_FILE',
          path: '%USERPROFILE%\\Desktop\\flipper_notatka.txt',
          content: 'Czesc!\nTen plik powstal automatycznie z Flipper Zero.\nAutor narzedzia: Mecepy.',
          openAfter: true,
          waitMs: 700
        }
      ]
    },
    {
      id: 'tpl_mac_quick',
      os: 'macos',
      filename: 'macos_diagnostyka',
      title: 'macOS — Diagnostyka i komunikat',
      desc: 'Emuluje klawiaturę Apple, uruchamia raport systemu i wyświetla okno komunikatu.',
      header: { mode: 'usb', vidPid: '05AC:024F', usbDesc: 'Apple Inc.:Apple Keyboard', initDelay: '1000', defaultDelay: '' },
      steps: [
        { type: 'SMART_NET_DIAG', mode: 'basic', saveToFile: false },
        { type: 'SMART_POPUP', title: 'MECEPY BadUSB', message: 'Raport macOS gotowy w Terminalu!', iconType: 'info' }
      ]
    },
    {
      id: 'tpl_linux_dev',
      os: 'linux',
      filename: 'linux_diagnostyka',
      title: 'Linux — Status systemu i dysków',
      desc: 'Otwiera Terminal, wyświetla kernel, IP oraz wolne miejsce na dysku.',
      header: { mode: 'default', initDelay: '800', defaultDelay: '' },
      steps: [
        { type: 'SMART_NET_DIAG', mode: 'network', saveToFile: false },
        { type: 'SMART_OPEN_FOLDER', path: '~/Downloads', waitMs: 600 }
      ]
    }
  ]);

  window.BadUSBDane = Object.freeze({
    FIRMWARES,
    USB_PRESETS,
    BT_PRESETS,
    DUCKY_LANGS,
    SPECIAL_KEYS,
    HOLDABLE_KEYS,
    MEDIA_KEYS,
    GLOBE_SHORTCUTS,
    ALTCHAR_PRESETS,
    SYSRQ_KEYS,
    SMART_APP_PRESETS,
    SMART_FOLDER_PRESETS,
    SMART_SYSTEM_ACTIONS,
    SMART_WINDOW_ACTIONS,
    SMART_DIAG_MODES,
    PL_TO_ASCII,
    COMMAND_DEFS,
    COMMAND_MAP,
    DEFAULT_STEP_OPTS,
    STEP_DEFAULTS,
    OS_MACROS,
    TEMPLATES,
    normalizeStepOpts,
    createStepData
  });
})();
