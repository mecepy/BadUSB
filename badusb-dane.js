/* ==========================================================================
   MECEPY BadUSB / BadKB Studio — Baza Danych, Komend, Makr i Szablonów
   Plik: badusb-dane.js (Etap 3/5 — Zgodny ze specyfikacją Flipper Zero OFW,
   Momentum BadKB oraz Unleashed BadKB; 0 emoji)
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
      hint: 'Oficjalny firmware Flipper Zero (1.x+): obsługuje USB (ID), Bluetooth (BLE_ID / BT_ID), STRING_DELAY, DEFAULT_STRING_DELAY, MEDIA, GLOBE, SYSRQ, HOLD (maks. 5 klawiszy) oraz akcje myszy. Uwaga: starsze wersje OFW (<1.0) wspierają wyłącznie USB.'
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
      hint: 'Momentum Firmware (silnik BadKB): pełna obsługa USB (ID) oraz Bluetooth (BT_ID / BLE_ID), myszy z przytrzymaniem przycisku, MEDIA, GLOBE, STRING_DELAY, HOLD/RELEASE i układu klawiatury wybieranego w menu BadKB.',
      maxHoldKeys: 5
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
      hint: 'Unleashed Firmware (silnik BadKB): obsługuje pełen zestaw komend USB/Bluetooth, akcje myszy, MEDIA, STRING_DELAY oraz opcjonalną dyrektywę DUCKY_LANG do wymuszenia układu klawiatury.'
    }
  });

  // =========================================================================
  // 2. PRESETY URZĄDZEŃ USB (VID:PID) ORAZ BLUETOOTH (MAC + NAZWA)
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
  // 3. KLAWISZE SPECJALNE, MULTIMEDIA I SYSRQ (ZGODNE Z FLIPPER DEVELOPER DOCS)
  // =========================================================================
  const SPECIAL_KEYS = Object.freeze([
    // Najpopularniejsze litery do skrótów
    'r', 't', 'c', 'v', 'x', 'a', 's', 'z', 'y', 'l', 'd', 'e', 'f', 'w', 'q', 'n', 'p', 'k',
    // Klawisze sterujące
    'ENTER', 'SPACE', 'TAB', 'ESC', 'BACKSPACE', 'DELETE', 'INSERT',
    'UP', 'DOWN', 'LEFT', 'RIGHT', 'HOME', 'END', 'PAGEUP', 'PAGEDOWN',
    'PRINTSCREEN', 'SCROLLLOCK', 'PAUSE', 'CAPSLOCK', 'NUMLOCK', 'MENU',
    // Funkcyjne F1–F12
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
    { key: 'e',     label: 'GLOBE e — Selektor znaków / Emoji' },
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

  const PL_TO_ASCII = Object.freeze({
    'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z',
    'Ą': 'A', 'Ć': 'C', 'Ę': 'E', 'Ł': 'L', 'Ń': 'N', 'Ó': 'O', 'Ś': 'S', 'Ź': 'Z', 'Ż': 'Z'
  });

  // =========================================================================
  // 4. KATALOG WSZYSTKICH BLOKÓW AKCJI (17 TYPÓW)
  // =========================================================================
  const COMMAND_DEFS = Object.freeze([
    { type: 'DELAY',                label: 'Opóźnienie',     code: 'DELAY',         badge: 'b-time',  icon: 'delay',     badkb: false },
    { type: 'STRINGLN',             label: 'Tekst + Enter',  code: 'STRINGLN',      badge: 'b-text',  icon: 'textEnter', badkb: false },
    { type: 'STRING',               label: 'Wpisz tekst',    code: 'STRING',        badge: 'b-text',  icon: 'text',      badkb: false },
    { type: 'STRING_DELAY',         label: 'Wolny tekst',    code: 'STRING_DELAY',  badge: 'b-text',  icon: 'slowText',  badkb: false },
    { type: 'HOTKEY',               label: 'Skrót klaw.',    code: 'HOTKEY',        badge: 'b-key',   icon: 'keyboard',  badkb: false },
    { type: 'ENTER',                label: 'Klawisz Enter',  code: 'ENTER',         badge: 'b-key',   icon: 'enter',     badkb: false },
    { type: 'DEFAULT_DELAY',        label: 'Stałe opóźn.',   code: 'DEFAULT_DELAY', badge: 'b-time',  icon: 'clock',     badkb: false },
    { type: 'DEFAULT_STRING_DELAY', label: 'Tempo pisania',  code: 'DEF_STR_DELAY', badge: 'b-time',  icon: 'slowText',  badkb: false },
    { type: 'MEDIA',                label: 'Multimedia',     code: 'MEDIA',         badge: 'b-key',   icon: 'media',     badkb: false },
    { type: 'MOUSEMOVE',            label: 'Ruch myszy',     code: 'MOUSEMOVE',     badge: 'b-mouse', icon: 'mouse',     badkb: true  },
    { type: 'MOUSEACTION',          label: 'Klik / Scroll',  code: 'MOUSE',         badge: 'b-mouse', icon: 'click',     badkb: true  },
    { type: 'HOLD_RELEASE',         label: 'Przytrzymaj',    code: 'HOLD/RELEASE',  badge: 'b-key',   icon: 'hold',      badkb: false },
    { type: 'REPEAT',               label: 'Powtórz krok',   code: 'REPEAT',        badge: 'b-flow',  icon: 'repeat',    badkb: false },
    { type: 'WAIT_FOR_BUTTON_PRESS',label: 'Czekaj na OK',   code: 'WAIT_BUTTON',   badge: 'b-flow',  icon: 'pause',     badkb: false },
    { type: 'ALTCHAR',              label: 'Kod Alt+Num',    code: 'ALTCHAR',       badge: 'b-text',  icon: 'altcode',   badkb: false },
    { type: 'GLOBE',                label: 'Mac Globe/Fn',   code: 'GLOBE',         badge: 'b-key',   icon: 'macos',     badkb: false },
    { type: 'SYSRQ',                label: 'Linux SysRq',    code: 'SYSRQ',         badge: 'b-key',   icon: 'linux',     badkb: false },
    { type: 'REM',                  label: 'Komentarz',      code: 'REM',           badge: 'b-rem',   icon: 'comment',   badkb: false }
  ]);

  const COMMAND_MAP = new Map(COMMAND_DEFS.map((c) => [c.type, c]));

  const STEP_DEFAULTS = Object.freeze({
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

  function createStepData(type, overrides = {}) {
    const base = STEP_DEFAULTS[type] || {};
    const cloned = JSON.parse(JSON.stringify(base));
    return Object.assign({ type, enabled: true }, cloned, overrides);
  }

  // =========================================================================
  // 5. GOTOWE WIELOLINIOWE MAKRA (DOPASOWANE DO WINDOWS / MACOS / LINUX)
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
        desc: 'Win+R -> powershell -> Enter + 1000 ms na inicjalizację okna.',
        steps: [
          { type: 'REM', text: 'Uruchomienie Windows PowerShell' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
          { type: 'DELAY', ms: 600 },
          { type: 'STRINGLN', text: 'powershell' },
          { type: 'DELAY', ms: 1000 }
        ]
      },
      {
        id: 'win_ps_admin',
        title: 'Otwórz PowerShell (Administrator + UAC)',
        desc: 'Win+R -> powershell -> Ctrl+Shift+Enter + potwierdzenie okna UAC.',
        steps: [
          { type: 'REM', text: 'PowerShell jako Administrator (z potwierdzeniem UAC)' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
          { type: 'DELAY', ms: 600 },
          { type: 'STRING', text: 'powershell' },
          { type: 'DELAY', ms: 200 },
          { type: 'HOTKEY', mods: ['CTRL', 'SHIFT'], key: 'ENTER' },
          { type: 'DELAY', ms: 1300 },
          { type: 'HOTKEY', mods: [], key: 'LEFT' },
          { type: 'DELAY', ms: 250 },
          { type: 'ENTER' },
          { type: 'DELAY', ms: 1100 }
        ]
      },
      {
        id: 'win_cmd',
        title: 'Otwórz Wiersz polecenia (CMD)',
        desc: 'Win+R -> cmd -> Enter + DELAY 800 ms.',
        steps: [
          { type: 'REM', text: 'Uruchomienie Wiersza polecen (CMD)' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
          { type: 'DELAY', ms: 600 },
          { type: 'STRINGLN', text: 'cmd' },
          { type: 'DELAY', ms: 800 }
        ]
      },
      {
        id: 'win_notepad_test',
        title: 'Szybki test w Notatniku',
        desc: 'Bezpieczny test działania Flippera bez modyfikowania systemu.',
        steps: [
          { type: 'REM', text: 'Test wpisywania w Notatniku' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
          { type: 'DELAY', ms: 600 },
          { type: 'STRINGLN', text: 'notepad' },
          { type: 'DELAY', ms: 900 },
          { type: 'STRINGLN', text: 'Czesc! Test Flipper Zero BadUSB / BadKB dziala poprawnie.' }
        ]
      },
      {
        id: 'win_open_url',
        title: 'Otwórz stronę WWW w przeglądarce',
        desc: 'Otwiera wybrany adres URL w domyślnej przeglądarce Windows.',
        steps: [
          { type: 'REM', text: 'Otwarcie strony internetowej' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
          { type: 'DELAY', ms: 600 },
          { type: 'STRINGLN', text: 'https://mecepy.github.io/' },
          { type: 'DELAY', ms: 500 }
        ]
      },
      {
        id: 'win_sysinfo',
        title: 'Diagnostyka sieci i systemu (CMD)',
        desc: 'Otwiera CMD i wyświetla ipconfig oraz podstawowe dane komputera.',
        steps: [
          { type: 'REM', text: 'Szybki podglad diagnostyki systemu i sieci' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
          { type: 'DELAY', ms: 600 },
          { type: 'STRINGLN', text: 'cmd' },
          { type: 'DELAY', ms: 800 },
          { type: 'STRINGLN', text: 'hostname && whoami && ipconfig /all | findstr /i "IPv4 Brama Gateway"' }
        ]
      },
      {
        id: 'win_lock',
        title: 'Zablokuj komputer (Win + L)',
        desc: 'Natychmiastowe zablokowanie ekranu sesji Windows.',
        steps: [
          { type: 'REM', text: 'Blokada ekranu Windows' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'l' }
        ]
      },
      {
        id: 'win_minimize_all',
        title: 'Pokaż pulpit (Win + D)',
        desc: 'Minimalizuje wszystkie otwarte okna.',
        steps: [
          { type: 'HOTKEY', mods: ['GUI'], key: 'd' }
        ]
      },
      {
        id: 'win_mute',
        title: 'Wycisz dźwięk (MEDIA MUTE)',
        desc: 'Wysyła sprzętowy kod multimedialny wyciszenia głośników.',
        steps: [
          { type: 'MEDIA', mediaKey: 'MUTE' }
        ]
      }
    ],

    macos: [
      {
        id: 'mac_spotlight',
        title: 'Otwórz Spotlight (Cmd + Space)',
        desc: 'Wywołuje wyszukiwarkę Spotlight + DELAY 500 ms.',
        steps: [
          { type: 'REM', text: 'Otwarcie Spotlight (macOS)' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'SPACE' },
          { type: 'DELAY', ms: 500 }
        ]
      },
      {
        id: 'mac_terminal',
        title: 'Otwórz Terminal (macOS)',
        desc: 'Spotlight -> Terminal -> Enter + 1000 ms na uruchomienie.',
        steps: [
          { type: 'REM', text: 'Uruchomienie Terminala na macOS' },
          { type: 'HOTKEY', mods: ['GUI'], key: 'SPACE' },
          { type: 'DELAY', ms: 500 },
          { type: 'STRINGLN', text: 'Terminal' },
          { type: 'DELAY', ms: 1000 }
        ]
      },
      {
        id: 'mac_sysinfo',
        title: 'Raport systemu (sw_vers + uname)',
        desc: 'Otwiera Terminal i wypisuje wersję macOS, architekturę i IP.',
        steps: [
          { type: 'HOTKEY', mods: ['GUI'], key: 'SPACE' },
          { type: 'DELAY', ms: 500 },
          { type: 'STRINGLN', text: 'Terminal' },
          { type: 'DELAY', ms: 1000 },
          { type: 'STRINGLN', text: 'sw_vers && uname -m && ipconfig getifaddr en0' }
        ]
      },
      {
        id: 'mac_url',
        title: 'Otwórz stronę WWW (open URL)',
        desc: 'Uruchamia domyślną przeglądarkę z podanym adresem.',
        steps: [
          { type: 'HOTKEY', mods: ['GUI'], key: 'SPACE' },
          { type: 'DELAY', ms: 500 },
          { type: 'STRINGLN', text: 'Terminal' },
          { type: 'DELAY', ms: 1000 },
          { type: 'STRINGLN', text: 'open https://mecepy.github.io/' }
        ]
      },
      {
        id: 'mac_lock',
        title: 'Zablokuj ekran (Ctrl + Cmd + Q)',
        desc: 'Blokuje bieżącą sesję macOS.',
        steps: [
          { type: 'HOTKEY', mods: ['CTRL', 'GUI'], key: 'q' }
        ]
      },
      {
        id: 'mac_screenshot',
        title: 'Zrzut całego ekranu (Cmd + Shift + 3)',
        desc: 'Zapisuje zrzut ekranu na Biurku macOS.',
        steps: [
          { type: 'HOTKEY', mods: ['GUI', 'SHIFT'], key: '3' }
        ]
      }
    ],

    linux: [
      {
        id: 'lin_terminal',
        title: 'Otwórz Terminal (Ctrl + Alt + T)',
        desc: 'Standardowy skrót Ubuntu/GNOME/Mint + DELAY 800 ms.',
        steps: [
          { type: 'REM', text: 'Otwarcie Terminala (Linux)' },
          { type: 'HOTKEY', mods: ['CTRL', 'ALT'], key: 't' },
          { type: 'DELAY', ms: 800 }
        ]
      },
      {
        id: 'lin_run',
        title: 'Okno Uruchom (Alt + F2)',
        desc: 'Wywołuje szybkie uruchamianie komend w środowiskach GNOME/KDE.',
        steps: [
          { type: 'HOTKEY', mods: ['ALT'], key: 'F2' },
          { type: 'DELAY', ms: 600 }
        ]
      },
      {
        id: 'lin_sysinfo',
        title: 'Diagnostyka systemu i IP',
        desc: 'Wypisuje wersję kernela, hosta oraz adresy interfejsów.',
        steps: [
          { type: 'HOTKEY', mods: ['CTRL', 'ALT'], key: 't' },
          { type: 'DELAY', ms: 800 },
          { type: 'STRINGLN', text: 'uname -a && hostnamectl && ip -br a' }
        ]
      },
      {
        id: 'lin_url',
        title: 'Otwórz stronę WWW (xdg-open)',
        desc: 'Otwiera stronę w domyślnej przeglądarce w tle.',
        steps: [
          { type: 'HOTKEY', mods: ['CTRL', 'ALT'], key: 't' },
          { type: 'DELAY', ms: 800 },
          { type: 'STRINGLN', text: 'xdg-open https://mecepy.github.io/ >/dev/null 2>&1 &' }
        ]
      },
      {
        id: 'lin_lock',
        title: 'Zablokuj ekran (Super + L)',
        desc: 'Blokada ekranu w większości środowisk graficznych Linuksa.',
        steps: [
          { type: 'HOTKEY', mods: ['GUI'], key: 'l' }
        ]
      }
    ]
  });

  // =========================================================================
  // 6. PEŁNE SZABLONY SKRYPTÓW (PODMIENIAJĄ CAŁY PROJEKT PO POTWIERDZENIU)
  // =========================================================================
  const TEMPLATES = Object.freeze([
    {
      id: 'tpl_first_test',
      os: 'windows',
      filename: 'test_notatnik',
      title: 'Pierwszy test Flippera (Notatnik)',
      desc: 'Najbezpieczniejszy skrypt na start: opóźnienie podłączenia, Notatnik i testowy tekst.',
      header: { mode: 'usb', vidPid: '046D:C31C', usbDesc: 'Logitech:USB Keyboard', initDelay: '1000', defaultDelay: '' },
      steps: [
        { type: 'REM', text: 'Bezpieczny skrypt testowy dla Flipper Zero' },
        { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
        { type: 'DELAY', ms: 600 },
        { type: 'STRINGLN', text: 'notepad' },
        { type: 'DELAY', ms: 900 },
        { type: 'STRING_DELAY', delay: 30, text: 'Flipper Zero polaczyl sie jako klawiatura HID!', pressEnter: true },
        { type: 'STRINGLN', text: 'Wygenerowano w MECEPY BadUSB Studio.' }
      ]
    },
    {
      id: 'tpl_mouse_jiggler',
      os: 'windows',
      filename: 'mouse_jiggler',
      title: 'Mouse Jiggler (Anty-wygaszacz ekranu)',
      desc: 'Delikatnie porusza kursorem myszy w pętli, aby komputer nie przeszedł w stan uśpienia.',
      header: { mode: 'default', initDelay: '500', defaultDelay: '' },
      steps: [
        { type: 'REM', text: 'Mouse Jiggler - wymaga BadKB / OFW 1.x+ z obsluga myszy' },
        { type: 'MOUSEMOVE', x: 24, y: 0 },
        { type: 'DELAY', ms: 300 },
        { type: 'MOUSEMOVE', x: -24, y: 0 },
        { type: 'DELAY', ms: 15000 },
        { type: 'MOUSEMOVE', x: 24, y: 0 },
        { type: 'DELAY', ms: 300 },
        { type: 'MOUSEMOVE', x: -24, y: 0 },
        { type: 'DELAY', ms: 15000 },
        { type: 'REM', text: 'Zwieksz liczbe krokow lub nacisnij OK na Flipperze, aby wznowic' },
        { type: 'WAIT_FOR_BUTTON_PRESS' }
      ]
    },
    {
      id: 'tpl_win_audit',
      os: 'windows',
      filename: 'diagnostyka_pc',
      title: 'Szybka diagnostyka własnego PC (PowerShell)',
      desc: 'Otwiera PowerShell i wyświetla czytelne podsumowanie CPU, RAM, dysku oraz sieci.',
      header: { mode: 'usb', vidPid: '413C:2113', usbDesc: 'Dell:Dell KB216 Wired Keyboard', initDelay: '1000', defaultDelay: '' },
      steps: [
        { type: 'REM', text: 'Diagnostyka lokalnej stacji roboczej Windows' },
        { type: 'HOTKEY', mods: ['GUI'], key: 'r' },
        { type: 'DELAY', ms: 600 },
        { type: 'STRINGLN', text: 'powershell' },
        { type: 'DELAY', ms: 1100 },
        { type: 'STRINGLN', text: 'Get-ComputerInfo | Select-Object CsName, OsName, OsVersion, CsTotalPhysicalMemory | Format-List' },
        { type: 'DELAY', ms: 400 },
        { type: 'STRINGLN', text: 'Get-PSDrive -PSProvider FileSystem | Format-Table Name, Used, Free -AutoSize' }
      ]
    },
    {
      id: 'tpl_bt_media',
      os: 'windows',
      filename: 'bt_pilot_media',
      title: 'Pilot multimedialny Bluetooth (BadKB)',
      desc: 'Łączy się po Bluetooth, wstrzymuje media, czeka na przycisk OK na Flipperze i wznawia.',
      header: { mode: 'bt', btCmd: 'BT_ID', mac: 'D4:6A:6A:12:34:56', btName: 'Flipper Media Remote', initDelay: '800', defaultDelay: '' },
      steps: [
        { type: 'REM', text: 'Bezprzewodowy pilot multimedialny przez Bluetooth' },
        { type: 'MEDIA', mediaKey: 'PLAY_PAUSE' },
        { type: 'WAIT_FOR_BUTTON_PRESS' },
        { type: 'MEDIA', mediaKey: 'VOLUME_UP' },
        { type: 'REPEAT', count: 4 },
        { type: 'WAIT_FOR_BUTTON_PRESS' },
        { type: 'MEDIA', mediaKey: 'NEXT_TRACK' }
      ]
    },
    {
      id: 'tpl_mac_quick',
      os: 'macos',
      filename: 'macos_diagnostyka',
      title: 'macOS — Terminal i informacje o sprzęcie',
      desc: 'Emuluje klawiaturę Apple, otwiera Terminal przez Spotlight i wypisuje dane systemu.',
      header: { mode: 'usb', vidPid: '05AC:024F', usbDesc: 'Apple Inc.:Apple Keyboard', initDelay: '1000', defaultDelay: '' },
      steps: [
        { type: 'REM', text: 'Szybki raport sprzetowy na macOS' },
        { type: 'HOTKEY', mods: ['GUI'], key: 'SPACE' },
        { type: 'DELAY', ms: 500 },
        { type: 'STRINGLN', text: 'Terminal' },
        { type: 'DELAY', ms: 1100 },
        { type: 'STRINGLN', text: 'sw_vers && sysctl -n machdep.cpu.brand_string && df -h /' }
      ]
    },
    {
      id: 'tpl_linux_dev',
      os: 'linux',
      filename: 'linux_diagnostyka',
      title: 'Linux — Terminal i status systemu',
      desc: 'Otwiera Terminal skrótem Ctrl+Alt+T i wyświetla kernel, uptime, pamięć i adresy IP.',
      header: { mode: 'default', initDelay: '800', defaultDelay: '' },
      steps: [
        { type: 'REM', text: 'Podglad statusu systemu Linux' },
        { type: 'HOTKEY', mods: ['CTRL', 'ALT'], key: 't' },
        { type: 'DELAY', ms: 900 },
        { type: 'STRINGLN', text: 'uname -a && uptime && free -h && ip -br a' }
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
    PL_TO_ASCII,
    COMMAND_DEFS,
    COMMAND_MAP,
    STEP_DEFAULTS,
    OS_MACROS,
    TEMPLATES,
    createStepData
  });
})();
