/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v3.0 — Baza Danych, Karty Pomocy, Makra i Szablony
   Plik: badusb-dane.js (Etap 8/12 v3.0 — 30 bloków z pełnymi kartami opisowymi
   dla Rich Tooltips, bezpieczne 40 ms dla Flipper Zero, profile OFW/Momentum/
   Unleashed, obsługa zmiennych {{NAZWA}} w szablonach, 0 emoji)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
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
      hint: 'Oficjalny firmware Flipper Zero (1.x+): obsługuje USB (ID), Bluetooth (BLE_ID / BT_ID), STRING_DELAY (min. 40 ms), DEFAULT_STRING_DELAY, MEDIA, GLOBE, SYSRQ, HOLD (maks. 5 klawiszy) oraz akcje myszy.'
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
      hint: 'Momentum Firmware (silnik BadKB): pełna obsługa USB (ID) oraz Bluetooth (BT_ID / BLE_ID), myszy z przytrzymaniem przycisku, MEDIA, GLOBE, STRING_DELAY (domyślnie 40 ms), HOLD/RELEASE oraz układu klawiatury w menu BadKB.'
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
      hint: 'Unleashed Firmware (silnik BadKB): obsługuje pełny zestaw komend USB/Bluetooth, akcje myszy, MEDIA, STRING_DELAY (domyślnie 40 ms) oraz opcjonalną dyrektywę DUCKY_LANG do wymuszenia układu klawiatury.'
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
  // 4. KATALOG 30 TYPÓW BLOKÓW Z PEŁNYMI KARTAMI OPISOWYMI (RICH TOOLTIPS)
  // =========================================================================
  const COMMAND_DEFS = Object.freeze([
    // --- KATEGORIA 1: INTELIGENTNE NARZĘDZIA (12 SMART BLOCKS) ---
    {
      type: 'SMART_RUN_APP', cat: 'smart', smart: true, label: 'Uruchom program', sub: 'Nazwa / ścieżka .exe', code: 'RUN APP', badge: 'b-smart', icon: 'app', badkb: false,
      help: {
        title: 'Uruchom program (Smart Block)',
        compat: 'Win · macOS · Linux',
        desc: 'Automatycznie otwiera okno uruchamiania (Win+R / Spotlight / Alt+F2), wpisuje nazwę lub ścieżkę aplikacji z opcjonalnymi argumentami i czeka zadany czas na start okna.',
        usage: 'Wpisz nazwę programu (np. notepad, code, calc), pełną ścieżkę do pliku .exe lub wybierz gotowy preset. Zaznacz „Jako Administrator”, aby dodać sekwencję potwierdzenia UAC / sudo.',
        example: 'GUI r\nDELAY 600\nSTRINGLN notepad\nDELAY 800',
        tip: 'Dla cięższych programów (VS Code, Photoshop, przeglądarka) ustaw „Czekaj po starcie” na 1500–2500 ms.'
      }
    },
    {
      type: 'SMART_OPEN_FOLDER', cat: 'smart', smart: true, label: 'Otwórz folder', sub: 'Eksplorator / Finder', code: 'FOLDER', badge: 'b-smart', icon: 'folder', badkb: false,
      help: {
        title: 'Otwórz konkretny folder',
        compat: 'Win · macOS · Linux',
        desc: 'Otwiera wybraną ścieżkę bezpośrednio w Eksploratorze plików Windows, Finderze na macOS albo domyślnym menedżerze plików w systemie Linux (xdg-open).',
        usage: 'Wybierz gotowy katalog (Pulpit, Pobrane, Dokumenty, AppData) lub wpisz własną ścieżkę — obsługuje zmienne środowiskowe (%USERPROFILE%, ~) oraz zmienne projektu {{FOLDER}}.',
        example: 'GUI r\nDELAY 600\nSTRINGLN explorer "%USERPROFILE%\\Downloads"\nDELAY 700',
        tip: 'Ścieżki zawierające spacje są automatycznie ujmowane w cudzysłów przez kompilator.'
      }
    },
    {
      type: 'SMART_OPEN_URL', cat: 'smart', smart: true, label: 'Otwórz stronę', sub: 'Adres URL / Incognito', code: 'OPEN URL', badge: 'b-smart', icon: 'globe', badkb: false,
      help: {
        title: 'Otwórz stronę WWW (URL)',
        compat: 'Win · macOS · Linux',
        desc: 'Uruchamia podany adres internetowy w domyślnej lub wskazanej przeglądarce (Chrome, Edge, Firefox, Brave), z opcjonalnym trybem prywatnym / Incognito.',
        usage: 'Wpisz adres strony (np. https://mecepy.github.io/ lub zmienną {{URL}}), wybierz przeglądarkę i w razie potrzeby włącz tryb Incognito.',
        example: 'GUI r\nDELAY 600\nSTRINGLN chrome --incognito "https://mecepy.github.io/"',
        tip: 'Jeśli pominiesz https://, kompilator dopisze bezpieczny protokół automatycznie.'
      }
    },
    {
      type: 'SMART_SHELL_CMD', cat: 'smart', smart: true, label: 'Polecenie konsoli', sub: 'PS / CMD / Terminal', code: 'CONSOLE', badge: 'b-smart', icon: 'terminal', badkb: false,
      help: {
        title: 'Polecenie w konsoli (PowerShell / CMD / Terminal)',
        compat: 'Win · macOS · Linux',
        desc: 'Uruchamia dowolne polecenie w PowerShell, CMD, Windows Terminal albo systemowym Terminalu macOS/Linux — z opcją okna zminimalizowanego, uprawnień administratora i automatycznego zamknięcia.',
        usage: 'Wpisz komendę (np. ipconfig /all, hostname, systeminfo). Odznacz „Zostaw okno otwarte”, jeśli konsola ma sama się zamknąć po zakończeniu pracy.',
        example: 'GUI r\nDELAY 600\nSTRINGLN powershell -NoProfile -NoExit -Command "hostname; Get-Date"',
        tip: 'Gdy polecenie przekracza limit 235 znaków okna Win+R, kompilator sam otwiera pełne okno PowerShella, by Windows nie uciął kodu.'
      }
    },
    {
      type: 'SMART_CREATE_FILE', cat: 'smart', smart: true, label: 'Utwórz plik', sub: 'Zapis tekstu na dysk', code: 'WRITE FILE', badge: 'b-smart', icon: 'filePlus', badkb: false,
      help: {
        title: 'Utwórz plik tekstowy na dysku',
        compat: 'Win · macOS · Linux',
        desc: 'Tworzy plik tekstowy w kodowaniu UTF-8 we wskazanej lokalizacji na dysku i wpisuje w niego dowolną wieloliniową treść, opcjonalnie od razu go otwierając.',
        usage: 'Podaj ścieżkę docelową (np. %USERPROFILE%\\Desktop\\notatka.txt) i zawartość. Działa bez ręcznego otwierania Notatnika czy ręcznego klikania Ctrl+S.',
        example: '[IO.File]::WriteAllText($p, "Czesc!", UTF8)\nStart-Process $p',
        tip: 'Obsługuje zmienne projektu {{NAZWA}} zarówno w ścieżce pliku, jak i w jego treści.'
      }
    },
    {
      type: 'SMART_CLIPBOARD', cat: 'smart', smart: true, label: 'Schowek + Wklej', sub: 'Szybkie wklejanie', code: 'CLIPBOARD', badge: 'b-smart', icon: 'clipboard', badkb: false,
      help: {
        title: 'Wpisz do schowka i wklej',
        compat: 'Win · macOS · Linux',
        desc: 'Ładuje nawet bardzo długi tekst prosto do schowka systemowego (Set-Clipboard / pbcopy / xclip), a następnie błyskawicznie wkleja go jednym skrótem Ctrl+V / Cmd+V.',
        usage: 'Świetne do wklejania długich wiadomości, kodu lub adresów, których wpisywanie znak po znaku trwałoby za długo lub gubiło znaki.',
        example: 'Set-Clipboard -Value \'Dlugi tekst...\'\nDELAY 650\nCTRL v',
        tip: 'Włącz „Wciśnij ENTER po wklejeniu”, jeśli wklejasz tekst np. w pole czatu lub wyszukiwarki.'
      }
    },
    {
      type: 'SMART_POPUP', cat: 'smart', smart: true, label: 'Okno komunikatu', sub: 'Popup z tytułem', code: 'POPUP', badge: 'b-smart', icon: 'popup', badkb: false,
      help: {
        title: 'Systemowe okno komunikatu (Popup)',
        compat: 'Win · macOS · Linux',
        desc: 'Wyświetla natywne okno dialogowe (Windows Forms MessageBox / macOS osascript / Linux zenity lub notify-send) z własnym tytułem, treścią i ikoną statusu.',
        usage: 'Idealne na sam koniec skryptu, aby od razu wiedzieć, że Flipper Zero zakończył wszystkie zaplanowane kroki.',
        example: '[MessageBox]::Show(\'Gotowe!\',\'MECEPY BadUSB\',\'OK\',\'Information\')',
        tip: 'Dostępne są 3 style ikon: Informacja, Ostrzeżenie oraz Błąd.'
      }
    },
    {
      type: 'SMART_DOWNLOAD', cat: 'smart', smart: true, label: 'Pobierz plik', sub: 'Zapis z adresu URL', code: 'DOWNLOAD', badge: 'b-smart', icon: 'cloudDown', badkb: false,
      help: {
        title: 'Pobierz plik z sieci (HTTP/HTTPS)',
        compat: 'Win · macOS · Linux',
        desc: 'Pobiera plik z podanego adresu URL do wybranego folderu za pomocą wbudowanych narzędzi systemowych (Invoke-WebRequest na Windows lub curl na macOS/Linux).',
        usage: 'Wpisz bezpośredni link do zasobu (np. własnego skryptu konfiguracyjnego lub pliku tekstowego) oraz ścieżkę zapisu na dysku.',
        example: 'Invoke-WebRequest -Uri \'https://example.com/plik.txt\' -OutFile $d',
        tip: 'Dla większych plików zwiększ „Czas na pobranie (ms)”, zanim uruchomisz kolejny krok lub opcję „Otwórz plik po pobraniu”.'
      }
    },
    {
      type: 'SMART_SYSTEM', cat: 'smart', smart: true, label: 'Akcja systemu', sub: 'Blokada, zrzut, audio', code: 'SYSTEM', badge: 'b-smart', icon: 'power', badkb: false,
      help: {
        title: 'Szybka akcja systemowa',
        compat: 'Win · macOS · Linux',
        desc: 'Wykonuje popularne operacje systemowe jednym blokiem: blokadę ekranu, pokazanie pulpitu, zrzut ekranu, wyciszenie, zmianę głośności, Menedżer zadań albo uśpienie PC.',
        usage: 'Wybierz akcję z listy — kompilator sam wygeneruje poprawny skrót klawiszowy lub kod MEDIA dla aktualnie wybranego systemu operacyjnego.',
        example: 'Windows: GUI l (Blokada)\nmacOS:   CTRL-GUI q\nAudio:   MEDIA MUTE',
        tip: 'Do sterowania głośnością nie wymaga otwierania żadnego okna ani uprawnień administratora.'
      }
    },
    {
      type: 'SMART_WINDOW', cat: 'smart', smart: true, label: 'Steruj oknem', sub: 'Zamknij, przypnij, tab', code: 'WINDOW', badge: 'b-smart', icon: 'window', badkb: false,
      help: {
        title: 'Sterowanie aktywnym oknem i kartami',
        compat: 'Win · macOS · Linux',
        desc: 'Pozwala zamknąć, zminimalizować, zmaksymalizować, przypiąć okno do lewej/prawej krawędzi, przełączyć na poprzednie okno (Alt+Tab) lub otworzyć/zamknąć kartę przeglądarki.',
        usage: 'Łącz z blokiem „Uruchom program” lub „Otwórz stronę”, aby automatycznie układać okna obok siebie na ekranie roboczym.',
        example: 'GUI LEFT   (przypnij w lewo)\nALT TAB    (zmien okno)\nCTRL t     (nowa karta)',
        tip: 'Po zmianie lub otwarciu okna dodaj w ustawieniach kafelka „Opóźnienie po kroku” 250–400 ms.'
      }
    },
    {
      type: 'SMART_AUTO_LOGIN', cat: 'smart', smart: true, label: 'Auto-formularz', sub: 'Pole 1 + TAB + Pole 2', code: 'AUTO-FILL', badge: 'b-smart', icon: 'keyLogin', badkb: false,
      help: {
        title: 'Automatyczne wypełnianie formularza',
        compat: 'Win · macOS · Linux',
        desc: 'Wpisuje zawartość pierwszego pola (np. login/e-mail), przechodzi zadaną liczbę razy klawiszem TAB, wpisuje drugie pole (np. hasło/kod) i opcjonalnie zatwierdza Enterem.',
        usage: 'Przydatne do szybkiego logowania na własnym stanowisku testowym lub wypełniania powtarzalnych formularzy lokalnych.',
        example: 'STRING uzytkownik@example.com\nDELAY 150\nTAB\nDELAY 150\nSTRINGLN MojeHaslo123',
        tip: 'W ustawieniach kafelka ustaw „Tempo pisania” na 40 ms, jeśli formularz WWW ma walidację na żywo w JS.'
      }
    },
    {
      type: 'SMART_NET_DIAG', cat: 'smart', smart: true, label: 'Diagnostyka PC', sub: 'Sieć, dyski, raport', code: 'DIAGNOSTICS', badge: 'b-smart', icon: 'activity', badkb: false,
      help: {
        title: 'Szybka diagnostyka komputera i sieci',
        compat: 'Win · macOS · Linux',
        desc: 'Zbiera informacje o systemie (CPU/RAM/OS), sieci (IPv4, brama, DNS), wolnym miejscu na dyskach lub 10 najbardziej obciążających procesach.',
        usage: 'Wybierz zakres raportu. Zaznacz „Zapisz wynik do pliku raport_pc.txt na Pulpicie”, jeśli chcesz zachować czytelny raport i otworzyć go od razu w edytorze.',
        example: 'ipconfig /all | Select-String "Host|IPv4|Gateway|DNS"',
        tip: 'Zapisuje raport w UTF-8 na Pulpicie użytkownika i działa zarówno na Windows, macOS, jak i Linux.'
      }
    },

    // --- KATEGORIA 2: TEKST I KLAWIATURA (9 PODSTAWOWYCH) ---
    {
      type: 'STRINGLN', cat: 'basic', smart: false, label: 'Tekst + Enter', sub: 'STRINGLN', code: 'STRINGLN', badge: 'b-text', icon: 'textEnter', badkb: false,
      help: {
        title: 'STRINGLN — Wpisz tekst i naciśnij Enter',
        compat: 'OFW · Momentum · Unleashed',
        desc: 'Wpisuje podany ciąg znaków jako klawiatura HID i automatycznie wysyła klawisz ENTER na końcu każdej linii.',
        usage: 'Podstawowy blok do wpisywania poleceń w terminalu, adresów w oknie Uruchom oraz kolejnych akapitów w edytorach tekstu.',
        example: 'STRINGLN echo Hello Flipper Zero',
        tip: 'Obsługuje wiele linii naraz — każda nowa linia w polu zamieni się w osobne STRINGLN. Działa ze zmiennymi {{VAR}}.'
      }
    },
    {
      type: 'STRING', cat: 'basic', smart: false, label: 'Wpisz tekst', sub: 'STRING (bez Enter)', code: 'STRING', badge: 'b-text', icon: 'text', badkb: false,
      help: {
        title: 'STRING — Wpisz tekst bez Entera',
        compat: 'OFW · Momentum · Unleashed',
        desc: 'Wpisuje ciąg znaków bez kończącego klawisza ENTER. Pozostawia kursor bezpośrednio za ostatnią wpisaną literą.',
        usage: 'Używaj przed kombinacją modyfikatorów (np. Ctrl+Shift+Enter dla UAC w oknie Uruchom) albo przy wpisywaniu pól przed klawiszem TAB.',
        example: 'STRING powershell\nCTRL-SHIFT ENTER',
        tip: 'Jeśli potrzebujesz spowolnić samo pisanie, włącz „Tempo pisania: 40 ms” w ustawieniach tego kafelka.'
      }
    },
    {
      type: 'STRING_DELAY', cat: 'basic', smart: false, label: 'Wolny tekst', sub: 'STRING_DELAY 40 ms', code: 'STRING_DELAY', badge: 'b-text', icon: 'slowText', badkb: false,
      help: {
        title: 'STRING_DELAY — Bezpieczne wpisywanie (min. 40 ms)',
        compat: 'OFW 1.x · Momentum · Unleashed',
        desc: 'Wprowadza kontrolowaną przerwę (w milisekundach) między każdym kolejnym wciskanym znakiem, zapobiegając gubieniu liter przez wolniejsze aplikacje i Bluetooth.',
        usage: 'Domyślna wartość to bezpieczne 40 ms (sprawdzone na fizycznym Flipper Zero). Zaznacz „Wciśnij ENTER”, aby wygenerować STRINGLN.',
        example: 'STRING_DELAY 40\nSTRINGLN Bezpieczne wpisywanie',
        tip: 'Audytor ostrzeże Cię automatycznie, jeśli ustawisz mniej niż 40 ms — niższe wartości często gubią znaki na prawdziwym sprzęcie.'
      }
    },
    {
      type: 'HOTKEY', cat: 'basic', smart: false, label: 'Skrót klaw.', sub: 'CTRL / ALT / GUI', code: 'HOTKEY', badge: 'b-key', icon: 'keyboard', badkb: false,
      help: {
        title: 'HOTKEY — Kombinacja klawiszy',
        compat: 'OFW · Momentum · Unleashed',
        desc: 'Wysyła dowolną kombinację modyfikatorów (CTRL, ALT, SHIFT, GUI/Windows/Command) wraz z klawiszem zwykłym lub funkcyjnym (F1–F12, TAB, ESC, SPACE).',
        usage: 'Zaznacz potrzebne modyfikatory i wybierz klawisz z listy albo wpisz własny znak. Kompilator sam łączy modyfikatory myślnikiem (np. CTRL-SHIFT ESC).',
        example: 'GUI r\nCTRL-ALT t\nALT F4',
        tip: 'Po skrótach otwierających nowe okno (np. Win+R) zawsze dodaj DELAY 500–800 ms przed wpisywaniem tekstu.'
      }
    },
    {
      type: 'ENTER', cat: 'basic', smart: false, label: 'Klawisz Enter', sub: 'Pojedynczy ENTER', code: 'ENTER', badge: 'b-key', icon: 'enter', badkb: false,
      help: {
        title: 'ENTER — Zatwierdzenie / nowa linia',
        compat: 'OFW · Momentum · Unleashed',
        desc: 'Wysyła pojedyncze naciśnięcie klawisza ENTER (Return).',
        usage: 'Używaj do zatwierdzania komunikatów, okien UAC, pustych linii albo po bloku STRING. Możesz powtórzyć go wielokrotnie w ustawieniach kafelka (×N).',
        example: 'LEFT\nDELAY 200\nENTER',
        tip: 'Aby wysłać Enter kilka razy z przerwą, otwórz suwaki ustawień kafelka i ustaw „Powtórz” oraz „Opóźnienie PO”.'
      }
    },
    {
      type: 'HOLD_RELEASE', cat: 'basic', smart: false, label: 'Przytrzymaj', sub: 'HOLD / RELEASE', code: 'HOLD/RELEASE', badge: 'b-key', icon: 'hold', badkb: false,
      help: {
        title: 'HOLD / RELEASE — Przytrzymanie i puszczenie klawisza',
        compat: 'OFW 1.x · Momentum · Unleashed',
        desc: 'Wciśnięcie (HOLD) utrzymuje wybrany klawisz lub przycisk myszy wciśnięty przez kolejne kroki, aż do momentu wywołania RELEASE dla tego samego klawisza.',
        usage: 'Przydatne do zaznaczania tekstu (HOLD SHIFT + strzałki), przeciągania myszą (HOLD LEFTCLICK + MOUSEMOVE) lub sterowania w grach.',
        example: 'HOLD LEFTCLICK\nMOUSEMOVE 80 0\nRELEASE LEFTCLICK',
        tip: 'Limit sprzętowy Flipper Zero to maksymalnie 5 klawiszy trzymanych naraz — audytor pilnuje tego limitu i przypomina o RELEASE.'
      }
    },
    {
      type: 'ALTCHAR', cat: 'basic', smart: false, label: 'Kod Alt+Num', sub: 'Znak specjalny Win', code: 'ALTCHAR', badge: 'b-text', icon: 'altcode', badkb: false,
      help: {
        title: 'ALTCHAR — Znak specjalny przez Alt + Numpad',
        compat: 'Tylko Windows',
        desc: 'Wpisuje pojedynczy symbol lub znak specjalny za pomocą kodu dziesiętnego Alt+Numpad (np. 0169 dla ©, 0128 dla €, 64 dla @) niezależnie od układu klawiatury.',
        usage: 'Wybierz gotowy symbol z listy albo wpisz własny kod liczbowy Windows-1250 / ANSI.',
        example: 'ALTCHAR 0169\nSTRINGLN  Mecepy Studio',
        tip: 'Funkcja działa wyłącznie na systemie Windows (wymaga obsługi Numpada przez system).'
      }
    },
    {
      type: 'GLOBE', cat: 'basic', smart: false, label: 'Mac Globe / Fn', sub: 'Skróty macOS/iPadOS', code: 'GLOBE', badge: 'b-key', icon: 'macos', badkb: false,
      help: {
        title: 'GLOBE — Klawisz Fn / Globe dla Apple',
        compat: 'macOS · iPadOS',
        desc: 'Wysyła kombinacje z klawiszem Globe (Fn) rozpoznawanym przez komputery Mac i iPady — m.in. ekran główny, Centrum sterowania, pełny ekran czy zmianę języka.',
        usage: 'Wybierz gotowy skrót z listy lub wpisz pojedynczy klawisz, który ma zostać naciśnięty razem z GLOBE.',
        example: 'GLOBE h     (Ekran glowny iPadOS)\nGLOBE SPACE (Zmiana jezyka)',
        tip: 'W trybie Bluetooth (BT_ID) pozwala wygodnie sterować także podłączonym iPadem lub iPhonem.'
      }
    },
    {
      type: 'SYSRQ', cat: 'basic', smart: false, label: 'Linux SysRq', sub: 'Magic SysRq', code: 'SYSRQ', badge: 'b-key', icon: 'linux', badkb: false,
      help: {
        title: 'SYSRQ — Komenda jądra Linux (Magic SysRq)',
        compat: 'Tylko Linux',
        desc: 'Wysyła niskopoziomową sekwencję Alt + SysRq + klawisz bezpośrednio do jądra Linux (np. synchronizacja dysków s, przemontowanie u, bezpieczny restart).',
        usage: 'Używaj wyłącznie w administracji systemem Linux, gdy obsługa /proc/sys/kernel/sysrq jest aktywna.',
        example: 'SYSRQ s\nDELAY 500\nSYSRQ u',
        tip: 'Nie ma efektu na Windows ani macOS — audytor ostrzeże Cię, jeśli dodasz ten blok przy innym profilu OS.'
      }
    },

    // --- KATEGORIA 3: MYSZ I MULTIMEDIA (3 HID) ---
    {
      type: 'MOUSEMOVE', cat: 'hid', smart: false, label: 'Ruch myszy', sub: 'Pad kierunkowy X/Y', code: 'MOUSEMOVE', badge: 'b-mouse', icon: 'mouse', badkb: true,
      help: {
        title: 'MOUSEMOVE — Relatywny ruch kursora myszy',
        compat: 'OFW 1.x · Momentum · Unleashed',
        desc: 'Przesuwa kursor myszy o podaną liczbę jednostek w poziomie (X: -127..127) i pionie (Y: -127..127) względem bieżącej pozycji.',
        usage: 'Wpisz wartości X/Y ręcznie albo klikaj wbudowany pad kierunkowy (klik = ±20, Shift+klik = ±50). W ustawieniach kafelka możesz powtórzyć ruch ×N razy.',
        example: 'MOUSEMOVE 40 0\nDELAY 300\nMOUSEMOVE -40 0',
        tip: 'Świetne do prostych „mouse jigglerów” zapobiegających wygaszaniu ekranu lub do klikania stałych elementów.'
      }
    },
    {
      type: 'MOUSEACTION', cat: 'hid', smart: false, label: 'Klik / Scroll', sub: 'Lewy, prawy, kółko', code: 'MOUSE', badge: 'b-mouse', icon: 'click', badkb: true,
      help: {
        title: 'MOUSE — Kliknięcia i przewijanie kółkiem',
        compat: 'OFW 1.x · Momentum · Unleashed',
        desc: 'Wysyła kliknięcie lewym (LEFTCLICK), prawym (RIGHTCLICK), środkowym przyciskiem myszy (MIDDLECLICK) albo ruch rolki przewijania (MOUSESCROLL).',
        usage: 'Wybierz akcję z listy. Dla MOUSESCROLL wartości ujemne (np. -3) przewijają stronę w dół, a dodatnie (np. +3) w górę.',
        example: 'LEFTCLICK\nDELAY 200\nMOUSESCROLL -5',
        tip: 'Aby zrobić podwójne kliknięcie, otwórz ustawienia kafelka (ikona suwaków) i ustaw „Powtórz krok” na 2.'
      }
    },
    {
      type: 'MEDIA', cat: 'hid', smart: false, label: 'Multimedia', sub: 'Głośność, pauza, ekran', code: 'MEDIA', badge: 'b-key', icon: 'media', badkb: false,
      help: {
        title: 'MEDIA — Klawisze multimedialne i systemowe HID',
        compat: 'Win · macOS · Linux · Android · iOS',
        desc: 'Wysyła sprzętowe kody Consumer Control (Play/Pauza, Głośność +/-, Wycisz, Następny utwór, Jasność ekranu, Migawka aparatu SNAPSHOT, Przycisk zasilania).',
        usage: 'Działa zarówno po kablu USB, jak i bezprzewodowo po Bluetooth — również ze smartfonami Android i iPhone (np. jako zdalny spust migawki aparatu).',
        example: 'MEDIA PLAY_PAUSE\nWAIT_FOR_BUTTON_PRESS\nMEDIA SNAPSHOT',
        tip: 'W trybie Bluetooth możesz zbudować bezprzewodowego pilota sterowanego przyciskiem OK na Flipperze.'
      }
    },

    // --- KATEGORIA 4: CZAS I STEROWANIE (6 FLOW) ---
    {
      type: 'DELAY', cat: 'flow', smart: false, label: 'Opóźnienie', sub: 'Pauza w milisekundach', code: 'DELAY', badge: 'b-time', icon: 'delay', badkb: false,
      help: {
        title: 'DELAY — Pauza czasowa (ms)',
        compat: 'OFW · Momentum · Unleashed',
        desc: 'Wstrzymuje wykonywanie kolejnych linii skryptu na zadaną liczbę milisekund (1000 ms = 1 sekunda).',
        usage: 'Wpisz czas ręcznie lub skorzystaj z szybkich przycisków (300 / 600 / 1s / 2s). Zawsze wstawiaj DELAY po otwarciu okna lub programu.',
        example: 'GUI r\nDELAY 600\nSTRINGLN notepad',
        tip: 'Minimalna zalecana pauza na Flipper Zero to 40 ms — krótsze opóźnienia mogą zostać pominięte przez system.'
      }
    },
    {
      type: 'DEFAULT_DELAY', cat: 'flow', smart: false, label: 'Stałe opóźn.', sub: 'Po każdej komendzie', code: 'DEFAULT_DELAY', badge: 'b-time', icon: 'clock', badkb: false,
      help: {
        title: 'DEFAULT_DELAY — Automatyczna przerwa po każdej linii',
        compat: 'OFW · Momentum · Unleashed',
        desc: 'Ustawia globalną pauzę (ms), którą Flipper Zero sam dodaje po każdej kolejnej komendzie w skrypcie (aż do ewentualnej zmiany na inną wartość lub 0).',
        usage: 'Wstaw na początku wolniejszej sekcji (np. 50–100 ms), jeśli nie chcesz ręcznie dodawać bloku DELAY między każdym kolejnym skrótem.',
        example: 'DEFAULT_DELAY 60\nTAB\nTAB\nENTER',
        tip: 'Ustawienie DEFAULT_DELAY na wartość ≥ 40 ms znacznie zwiększa stabilność skryptów na starszych laptopach.'
      }
    },
    {
      type: 'DEFAULT_STRING_DELAY', cat: 'flow', smart: false, label: 'Tempo pisania', sub: 'Pauza 40 ms / znak', code: 'DEF_STR_DELAY', badge: 'b-time', icon: 'slowText', badkb: false,
      help: {
        title: 'DEFAULT_STRING_DELAY — Globalne tempo wpisywania',
        compat: 'OFW 1.x · Momentum · Unleashed',
        desc: 'Ustawia domyślną przerwę (w ms) między kolejnymi znakami dla wszystkich następujących bloków STRING oraz STRINGLN.',
        usage: 'Zalecana, przetestowana wartość dla Flipper Zero to 40 ms. Ustaw 0, aby wrócić do maksymalnej prędkości sprzętowej.',
        example: 'DEFAULT_STRING_DELAY 40\nSTRINGLN Ten tekst wpisze sie pewnie',
        tip: 'Jeśli chcesz spowolnić tylko jeden konkretny blok zamiast całego skryptu, użyj ustawień na tym kafelku.'
      }
    },
    {
      type: 'REPEAT', cat: 'flow', smart: false, label: 'Powtórz krok', sub: 'REPEAT poprzedni', code: 'REPEAT', badge: 'b-flow', icon: 'repeat', badkb: false,
      help: {
        title: 'REPEAT — Powtórz poprzednią linię DuckyScript',
        compat: 'OFW · Momentum · Unleashed',
        desc: 'Powtarza dokładnie jedną ostatnią linię kodu określoną liczbę razy (np. 5-krotne wciśnięcie TAB lub VOLUME_UP).',
        usage: 'Stosuj wyłącznie po pojedynczej komendzie (ENTER, TAB, MEDIA, MOUSEMOVE). Nie powtarza całych bloków wieloliniowych!',
        example: 'MEDIA VOLUME_UP\nREPEAT 4',
        tip: 'Chcesz powtórzyć cały inteligentny blok albo krok wraz z opóźnieniem? Użyj suwaka ustawień bezpośrednio na tym kafelku (×1–99).'
      }
    },
    {
      type: 'WAIT_FOR_BUTTON_PRESS', cat: 'flow', smart: false, label: 'Czekaj na OK', sub: 'Pauza na przycisk', code: 'WAIT_BUTTON', badge: 'b-flow', icon: 'pause', badkb: false,
      help: {
        title: 'WAIT_FOR_BUTTON_PRESS — Czekaj na przycisk OK',
        compat: 'OFW 1.x · Momentum · Unleashed',
        desc: 'Zatrzymuje wykonywanie skryptu aż do momentu, gdy fizycznie naciśniesz środkowy przycisk OK na obudowie Flipper Zero.',
        usage: 'Idealne do skryptów wieloetapowych (np. etap 1 otwiera okno, sprawdzasz coś na ekranie, klikasz OK na Flipperze i rusza etap 2).',
        example: 'STRINGLN Etap 1 gotowy\nWAIT_FOR_BUTTON_PRESS\nSTRINGLN Etap 2 uruchomiony!',
        tip: 'Działa również w naszym symulatorze i Virtual Flipper OS — symulacja zatrzyma się, dopóki nie klikniesz przycisku OK na ekranie!'
      }
    },
    {
      type: 'REM', cat: 'flow', smart: false, label: 'Komentarz', sub: 'Notatka w kodzie', code: 'REM', badge: 'b-rem', icon: 'comment', badkb: false,
      help: {
        title: 'REM — Komentarz / opis sekcji',
        compat: 'OFW · Momentum · Unleashed',
        desc: 'Dodaje czytelną notatkę w wygenerowanym pliku .txt. Flipper Zero całkowicie ignoruje linie zaczynające się od REM podczas uruchamiania.',
        usage: 'Rozdzielaj długie skrypty komentarzami, aby po tygodniu od razu wiedzieć, za co odpowiada dana grupa bloków.',
        example: 'REM === Krok 2: Konfiguracja sieci ===',
        tip: 'Zamiast osobnego bloku REM możesz też dopisać notatkę nad dowolnym kafelkiem w jego panelu ustawień.'
      }
    }
  ]);

  const COMMAND_MAP = new Map(COMMAND_DEFS.map((c) => [c.type, c]));

  const DEFAULT_STEP_OPTS = Object.freeze({
    repeat: 1,
    delayBefore: 0,
    delayAfter: 0,
    charDelay: 0,
    plMode: 'inherit',
    note: ''
  });

  // Bezpieczne domyślne wartości czasowe (min. 40 ms dla STRING_DELAY / DEFAULT_STRING_DELAY)
  const STEP_DEFAULTS = Object.freeze({
    SMART_RUN_APP:     { app: 'notepad', args: '', asAdmin: false, waitMs: 800 },
    SMART_OPEN_FOLDER: { path: '%USERPROFILE%\\Desktop', waitMs: 700 },
    SMART_OPEN_URL:    { url: 'https://mecepy.github.io/', browser: 'default', incognito: false, waitMs: 700 },
    SMART_SHELL_CMD:   { shell: 'powershell', command: 'hostname; Get-Date', asAdmin: false, keepOpen: true, minimized: false, waitMs: 900 },
    SMART_CREATE_FILE: { path: '%USERPROFILE%\\Desktop\\notatka.txt', content: 'Utworzono przez Flipper Zero\nby Mecepy Studio', openAfter: true, waitMs: 600 },
    SMART_CLIPBOARD:   { text: 'Tekst wklejony ze schowka przez Flipper Zero', pasteNow: true, pressEnter: false },
    SMART_POPUP:       { title: 'MECEPY BadUSB', message: 'Skrypt zakonczony! (by Mecepy Studio)', iconType: 'info' },
    SMART_DOWNLOAD:    { url: 'https://example.com/plik.txt', dest: '%USERPROFILE%\\Downloads\\plik.txt', openAfter: false, waitMs: 1200 },
    SMART_SYSTEM:      { action: 'lock' },
    SMART_WINDOW:      { action: 'minimize' },
    SMART_AUTO_LOGIN:  { field1: 'uzytkownik@example.com', field2: 'MojeHaslo123', tabCount: 1, pressEnter: true, stepDelay: 150 },
    SMART_NET_DIAG:    { mode: 'network', saveToFile: false },

    DELAY:                { ms: 500 },
    DEFAULT_DELAY:        { ms: 50 },
    DEFAULT_STRING_DELAY: { ms: 40 },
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
        title: 'Szybki test w Notatniku (40 ms)',
        desc: 'Uruchamia Notatnik i wpisuje testową wiadomość z bezpiecznym tempem 40 ms.',
        steps: [
          { type: 'SMART_RUN_APP', app: 'notepad', args: '', asAdmin: false, waitMs: 900 },
          { type: 'STRING_DELAY', delay: 40, text: 'Czesc! Test Flipper Zero BadUSB / BadKB dziala poprawnie.', pressEnter: true }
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
          { type: 'SMART_POPUP', title: 'Flipper Zero', message: 'Skrypt wykonany pomyslnie! (by Mecepy Studio)', iconType: 'info' }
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
          { type: 'SMART_POPUP', title: 'Flipper Zero', message: 'Test macOS zakonczony! (by Mecepy Studio)', iconType: 'info' }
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
  // 6. PEŁNE SZABLONY SKRYPTÓW (BEZPIECZNE 40 ms + ZMIENNE {{VAR}})
  // =========================================================================
  const TEMPLATES = Object.freeze([
    {
      id: 'tpl_first_test',
      os: 'windows',
      filename: 'test_notatnik',
      title: 'Pierwszy test Flippera (Smart + Notatnik 40 ms)',
      desc: 'Uruchamia Notatnik inteligentnym blokiem i bezpiecznie wpisuje tekst (40 ms/znak).',
      header: { mode: 'usb', vidPid: '046D:C31C', usbDesc: 'Logitech:USB Keyboard', initDelay: '1000', defaultDelay: '' },
      variables: [],
      steps: [
        { type: 'SMART_RUN_APP', app: 'notepad', args: '', asAdmin: false, waitMs: 900 },
        { type: 'STRING_DELAY', delay: 40, text: 'Flipper Zero polaczyl sie jako klawiatura HID!', pressEnter: true },
        { type: 'STRINGLN', text: 'Wygenerowano w MECEPY BadUSB Studio v3.0 (by Mecepy Studio).' }
      ]
    },
    {
      id: 'tpl_vars_demo',
      os: 'windows',
      filename: 'projekt_zmienne',
      title: 'Szablon ze zmiennymi {{URL}} i {{PLIK}}',
      desc: 'Pokazuje działanie zmiennych globalnych — zmieniasz jedną wartość i cały skrypt się aktualizuje.',
      header: { mode: 'usb', vidPid: '046D:C31C', usbDesc: 'Logitech:USB Keyboard', initDelay: '1000', defaultDelay: '' },
      variables: [
        { name: 'URL', value: 'https://mecepy.github.io/' },
        { name: 'PLIK', value: 'podsumowanie.txt' },
        { name: 'AUTOR', value: 'Mecepy Studio' }
      ],
      steps: [
        { type: 'SMART_OPEN_URL', url: '{{URL}}', browser: 'default', incognito: false, waitMs: 800 },
        {
          type: 'SMART_CREATE_FILE',
          path: '%USERPROFILE%\\Desktop\\{{PLIK}}',
          content: 'Otwarto adres: {{URL}}\nWygenerowano przez: {{AUTOR}}',
          openAfter: true,
          waitMs: 700
        }
      ]
    },
    {
      id: 'tpl_workspace_boot',
      os: 'windows',
      filename: 'start_pracy',
      title: 'Szybki start stanowiska (Folder + Strona + Popup)',
      desc: 'Jednym kliknięciem otwiera folder roboczy, stronę WWW i wyświetla potwierdzenie.',
      header: { mode: 'usb', vidPid: '413C:2113', usbDesc: 'Dell:Dell KB216 Wired Keyboard', initDelay: '1000', defaultDelay: '' },
      variables: [],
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
      variables: [],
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
      variables: [],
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
      variables: [],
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
      variables: [],
      steps: [
        {
          type: 'SMART_CREATE_FILE',
          path: '%USERPROFILE%\\Desktop\\flipper_notatka.txt',
          content: 'Czesc!\nTen plik powstal automatycznie z Flipper Zero.\nWygenerowano: by Mecepy Studio (mecepy.github.io).',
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
      variables: [],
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
      variables: [],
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
