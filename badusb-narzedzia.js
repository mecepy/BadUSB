/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v3.0 — Narzędzia: Rich Tooltips, QR & Share URL
   Plik: badusb-narzedzia.js (Etap 3/12 — 100% offline, 0 zewnętrznych API,
   wyskakujące karty opisowe na hover/przytrzymanie, pełny koder QR ISO 18004
   v1–v20 z Reed-Solomon GF(256) oraz udostępnianie projektów w linku #p=...)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBNarzedzia
   ========================================================================== */
(function () {
  'use strict';

  function G() { return window.BadUSBGrafika || null; }
  function D() { return window.BadUSBDane || null; }
  function A() { return window.BadUSBAudio || null; }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function renderIco(name, size = 18) {
    const graf = G();
    if (graf && typeof graf.iconSvg === 'function') {
      return graf.iconSvg(name, size);
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
  }

  // =========================================================================
  // 1. BAZA OPISÓW ELEMENTÓW INTERFEJSU (RICH TOOLTIPS / INSPECTOR CARDS)
  // =========================================================================
  const UI_HELP_REGISTRY = Object.create(null);

  const DEFAULT_UI_HELP = {
    fw_ofw: {
      icon: 'cpu',
      badge: 'FIRMWARE · OFW',
      title: 'Oficjalny Firmware (OFW)',
      desc: 'Standardowe oprogramowanie Flipper Zero (1.x+). Obsługuje klasyczne skrypty BadUSB po kablu USB-C oraz nowsze rozszerzenia HID (BLE_ID, MEDIA, STRING_DELAY, HOLD do 5 klawiszy i mysz).',
      usage: 'Wybierz ten tryb, jeśli Twój Flipper Zero ma fabryczny system z qFlippera i nie instalowałeś zmodyfikowanego firmware.',
      example: 'ID 046D:C31C Logitech:USB Keyboard\nDELAY 1000\nSTRINGLN Hello OFW',
      tip: 'W OFW układ klawiatury ustawiasz bezpośrednio w menu aplikacji BadUSB na urządzeniu.'
    },
    fw_momentum: {
      icon: 'zap',
      badge: 'FIRMWARE · BADKB',
      title: 'Momentum Firmware (BadKB)',
      desc: 'Najpopularniejszy zmodyfikowany firmware dla Flipper Zero z rozbudowanym silnikiem BadKB. Zapewnia pełną obsługę USB, Bluetooth HID (BT_ID / BLE_ID), myszy i szybkiego przełączania układów.',
      usage: 'Wybierz jako domyślny profil, jeśli korzystasz z Momentum. Odblokowuje pełne możliwości Bluetooth oraz zaawansowanych makr.',
      example: 'BT_ID D4:6A:6A:12:34:56 Logitech MX Keys\nDELAY 800\nMEDIA PLAY_PAUSE',
      tip: 'W Momentum aplikacja nazywa się BadKB i obsługuje pliki z folderu /ext/badusb/.'
    },
    fw_unleashed: {
      icon: 'shield',
      badge: 'FIRMWARE · BADKB',
      title: 'Unleashed Firmware (BadKB)',
      desc: 'Rozszerzony firmware BadKB z dodatkową obsługą dyrektywy DUCKY_LANG, pozwalającej wymusić układ klawiatury (np. pl, us, de) bezpośrednio z wnętrza skryptu .txt.',
      usage: 'Wybierz ten profil, gdy używasz Unleashed i chcesz zapisywać układ klawiatury w nagłówku pliku.',
      example: 'ID 046D:C31C Logitech:USB Keyboard\nDUCKY_LANG pl\nDELAY 1000',
      tip: 'Dyrektywa DUCKY_LANG jest ignorowana lub zgłaszana jako błąd w systemach, które jej nie wspierają.'
    },
    os_windows: {
      icon: 'windows',
      badge: 'SYSTEM DOCELOWY',
      title: 'Profil docelowy: Windows',
      desc: 'Dostosowuje wszystkie 12 inteligentnych bloków (Smart Blocks) oraz bibliotekę makr do systemu Windows 10/11 (Win+R, PowerShell, CMD, UAC, ALTSTRING).',
      usage: 'Przełącz na Windows przed dodawaniem bloków typu „Uruchom program”, „Polecenie konsoli” czy „Okno komunikatu”.',
      example: 'GUI r\nDELAY 600\nSTRINGLN powershell',
      tip: 'Dla długich poleceń powyżej 235 znaków kompilator sam przełącza się z Win+R na pełne okno PowerShella.'
    },
    os_macos: {
      icon: 'macos',
      badge: 'SYSTEM DOCELOWY',
      title: 'Profil docelowy: macOS',
      desc: 'Kompiluje inteligentne bloki pod komputery Mac — używa Spotlight (GUI SPACE), Terminala, poleceń open, pbcopy, osascript i skrótów z klawiszem Command (GUI).',
      usage: 'Wybierz dla MacBooków i iMaców. Sprawdź w nagłówku preset klawiatury Apple (05AC:024F), aby uniknąć kreatora identyfikacji klawiatury macOS.',
      example: 'GUI SPACE\nDELAY 500\nSTRINGLN Terminal',
      tip: 'Na macOS nie używaj trybu polskich znaków ALTSTRING — wybierz ASCII lub UTF-8 (pl-PL).'
    },
    os_linux: {
      icon: 'linux',
      badge: 'SYSTEM DOCELOWY',
      title: 'Profil docelowy: Linux',
      desc: 'Dopasowuje Smart Blocks pod dystrybucje Linux (Ubuntu, Mint, Debian, Fedora) — korzysta z Ctrl+Alt+T, Alt+F2, xdg-open, xclip/wl-copy, zenity oraz Magic SysRq.',
      usage: 'Wybierz dla środowisk GNOME, KDE i XFCE. Automatycznie dobiera też właściwe skróty okien i blokady ekranu.',
      example: 'CTRL-ALT t\nDELAY 800\nSTRINGLN ip -br a',
      tip: 'Część skrótów (np. Ctrl+Alt+T) zależy od środowiska graficznego — w razie potrzeby dostosuj opóźnienie startowe.'
    },
    pl_ascii: {
      icon: 'text',
      badge: 'POLSKIE ZNAKI · ZALECANE',
      title: 'Tryb znaków PL: ASCII (bez ogonków)',
      desc: 'Automatycznie zamienia polskie litery (ą ć ę ł ń ó ś ź ż) na bezpieczne odpowiedniki ASCII (a c e l n o s z z).',
      usage: 'Najbardziej niezawodny tryb — działa na każdym komputerze niezależnie od ustawień klawiatury w Windows, macOS i Linux.',
      example: 'Wejście: "Cześć, żółć!"\nWynik:   STRINGLN Czesc, zolc!',
      tip: 'Idealny do ścieżek plików, poleceń PowerShell/CMD i szybkich testów bez zmiany układu na Flipperze.'
    },
    pl_altstring: {
      icon: 'altcode',
      badge: 'POLSKIE ZNAKI · WINDOWS',
      title: 'Tryb znaków PL: ALTSTRING',
      desc: 'Zamienia komendy pisania na dyrektywę ALTSTRING, która wysyła znaki za pomocą kombinacji Alt + klawiatura numeryczna Windows.',
      usage: 'Używaj wyłącznie na komputerach Windows, gdy musisz zachować dokładne polskie znaki mimo domyślnego układu en-US na Flipperze.',
      example: 'ALTSTRING Cześć z Flippera!\nENTER',
      tip: 'Działa wolniej niż zwykły STRING (kompilator dolicza bezpieczne 40 ms na znak) i nie działa na macOS/Linux.'
    },
    pl_raw: {
      icon: 'globe',
      badge: 'POLSKIE ZNAKI · UTF-8',
      title: 'Tryb znaków PL: Oryginał UTF-8',
      desc: 'Pozostawia polskie znaki w pliku bez zmian. Wymaga włączenia polskiego układu klawiatury (pl-PL) w ustawieniach BadUSB/BadKB na Flipperze.',
      usage: 'Wybierz, gdy masz już załadowany plik layoutu pl-PL na karcie microSD Flipper Zero.',
      example: 'STRINGLN Zażółć gęślą jaźń',
      tip: 'Bez wybranego układu pl-PL na Flipperze znaki diakrytyczne zostaną pominięte lub błędnie wpisane.'
    },
    hid_identity: {
      icon: 'usb',
      badge: 'NAGŁÓWEK · LINIA 1',
      title: 'Tożsamość HID (USB ID / Bluetooth BT_ID)',
      desc: 'Pozwala podszyć się Flipperowi pod konkretną klawiaturę USB (VID:PID + nazwa producenta) lub klawiaturę Bluetooth (adres MAC + nazwa urządzenia).',
      usage: 'Parser Flipper Zero czyta tę dyrektywę wyłącznie w 1. linii pliku. Generator zawsze pilnuje jej pozycji i poprawności formatu HEX/MAC.',
      example: 'ID 046D:C31C Logitech:USB Keyboard\nBT_ID D4:6A:6A:12:34:56 MX Keys',
      tip: 'Na macOS wybór presetu Apple (05AC:024F) zapobiega wyskakiwaniu okna konfiguracji nowej klawiatury.'
    },
    init_delay: {
      icon: 'delay',
      badge: 'CZAS STARTOWY',
      title: 'Startowy DELAY i DEFAULT_DELAY',
      desc: 'Startowy DELAY daje systemowi czas na rozpoznanie podłączonego urządzenia HID przed pierwszą komendą. DEFAULT_DELAY dodaje stałą pauzę po każdej linii skryptu.',
      usage: 'Zalecany startowy DELAY to 800–1500 ms. Jeśli wpisujesz DEFAULT_DELAY, trzymaj się wartości co najmniej 40 ms (przetestowane na Flipper Zero).',
      example: 'DEFAULT_DELAY 50\nDELAY 1000',
      tip: 'Zbyt krótkie opóźnienie (< 40 ms) powoduje gubienie pierwszych liter na wolniejszych portach USB lub po Bluetooth.'
    },
    variables_panel: {
      icon: 'braces',
      badge: 'ZMIENNE GLOBALNE',
      title: 'Zmienne projektu {{NAZWA}}',
      desc: 'Pozwalają zdefiniować powtarzalne wartości w jednym miejscu (np. {{URL}}, {{FOLDER}}, {{PLIK}}) i wstawiać je do dowolnej liczby bloków.',
      usage: 'Dodaj zmienną (np. URL = https://mecepy.github.io/), a potem wpisz {{URL}} w polu adresu, polecenia lub pliku. Kompilator podmieni wszystkie wystąpienia automatycznie.',
      example: 'Zmienna: PLIK = raport.txt\nW bloku: %USERPROFILE%\\Desktop\\{{PLIK}}',
      tip: 'Świetne do gotowych szablonów — zmieniasz jedną wartość i cały skrypt aktualizuje się w locie.'
    },
    compact_mode: {
      icon: 'minimize',
      badge: 'EDYTOR KROKÓW',
      title: 'Tryb kompaktowy (Zwiń / Rozwiń kafelki)',
      desc: 'Zwija wszystkie bloki w edytorze do pojedynczych, czytelnych wierszy z podsumowaniem parametrów i aktywnych opcji (×N, +ms).',
      usage: 'Niezastąpione przy rozbudowanych skryptach (10–30 kroków) oraz na ekranie telefonu — kliknij dowolny zwinięty pasek, aby rozwinąć tylko ten jeden krok.',
      example: '#1 [RUN APP] notepad · +900ms\n#2 [STRING_DELAY] 40ms · "Czesc!"',
      tip: 'Przeciąganie Drag & Drop oraz przyciski kolejności działają również w trybie zwiniętym.'
    },
    kbd_inspector: {
      icon: 'keyboard',
      badge: 'AUDYT UKŁADU',
      title: 'Inspektor układu klawiatury (en-US / pl-PL / de-DE)',
      desc: 'Analizuje wszystkie teksty w Twoim skrypcie pod kątem znaków, które zmieniają położenie na innych układach klawiatury (np. Z/Y na QWERTZ, \\, |, @, znaki specjalne).',
      usage: 'Wybierz układ klawiatury komputera docelowego, aby od razu wykryć ryzykowne znaki zanim wgrasz plik na kartę SD.',
      example: 'Układ de-DE: znak "z" wpisze się jako "y",\na "\\" może wymagać layoutu de-DE na Flipperze.',
      tip: 'W Polsce standardem jest układ „Polski (Programisty)”, który w znakach ASCII jest w 100% zgodny z en-US.'
    },
    flipper_os: {
      icon: 'cpu',
      badge: 'VIRTUAL FLIPPER OS',
      title: 'Interaktywny Flipper Zero — Klikaj guziki!',
      desc: 'Pełna symulacja menu i aplikacji Flipper Zero bezpośrednio na ekranie LCD: Pulpit z animowanym delfinem, Paszport z XP, BadKB spięty z edytorem, Sub-GHz (analizator RSSI), NFC/RFID, Infrared (z błyskiem IR), GPIO, iButton, U2F, Settings i grywalny Snake.',
      usage: 'Klikaj myszką lub dotykaj palcem przycisków D-Pad (góra/dół/lewo/prawo), środkowego OK oraz dolnego BACK. W aplikacji BadKB wciśnięcie OK uruchamia realną symulację Twojego skryptu!',
      example: 'Pulpit: OK = Menu · Prawo = Paszport\nDół = /ext/badusb/ · Lewo = Szybkie akcje',
      tip: 'Jeśli w skrypcie masz WAIT_FOR_BUTTON_PRESS, symulator zatrzyma się aż klikniesz fizycznie przycisk OK na obudowie!'
    },
    sim_controls: {
      icon: 'play',
      badge: 'SYMULATOR KROKOWY',
      title: 'Zaawansowany symulator wykonania',
      desc: 'Odtwarza skrypt krok po kroku z regulacją prędkości (0.5×, 1×, 2×), pauzą, trybem pojedynczego kroku, podglądem wciskanych klawiszy skrótów oraz mini-padem ruchu myszy.',
      usage: 'Uruchom przed wgraniem na Flippera, aby upewnić się, że kolejność okien, opóźnień i kliknięć myszy jest dokładnie taka, jakiej oczekujesz.',
      example: '[GUI + R] -> DELAY 600ms -> [TYPE: notepad]',
      tip: 'Długie pauzy (> 2 s) są automatycznie przyspieszane, aby testowanie trwało kilka sekund.'
    },
    usb_serial: {
      icon: 'usb',
      badge: 'WEB SERIAL API',
      title: 'Wgrywanie po USB i diagnostyka Flippera',
      desc: 'Łączy przeglądarkę (Chrome, Edge, Opera, Brave) bezpośrednio z Flipper Zero kablem USB-C. Wgrywa skrypty do /ext/badusb/, odczytuje poziom baterii, wolne miejsce na microSD oraz listę plików.',
      usage: 'Zamknij wcześniej qFlipper (zwalnia port szeregowy), podłącz Flippera i kliknij „Połącz”. Po połączeniu możesz używać przycisku Quick Flash bez otwierania okna.',
      example: 'storage write_chunk /ext/badusb/payload.txt\npower info · storage info /ext',
      tip: 'Plik jest zapisywany binarnie porcjami po 1024 B (UTF-8 bez BOM, końce linii LF) wraz ze znakiem wodnym.'
    },
    usb_quick_flash: {
      icon: 'zap',
      badge: 'QUICK FLASH USB',
      title: 'Szybkie wgranie jednym kliknięciem',
      desc: 'Gdy Flipper Zero jest już podłączony po Web Serial API, ten przycisk od razu kompiluje obecny skrypt i zapisuje go na karcie SD bez otwierania modalu USB.',
      usage: 'Idealne do szybkich poprawek — zmieniasz krok w edytorze, klikasz Quick Flash i po ułamku sekundy masz nową wersję na Flipperze.',
      example: '1 klik -> /ext/badusb/<nazwa>.txt [OK]',
      tip: 'Jeśli Flipper nie jest jeszcze podłączony, kliknięcie otworzy okno wyboru portu USB.'
    },
    qr_share: {
      icon: 'qr',
      badge: 'QR & SHARE URL',
      title: 'Kod QR i udostępnianie projektu linkiem',
      desc: 'Generuje lokalnie (100% offline) kod QR oraz kompaktowy link #p=... zawierający cały projekt, albo sam kod QR z gotowym tekstem skryptu.',
      usage: 'Zeskanuj kod telefonem, aby przenieść projekt z PC na smartfon lub wyślij link znajomemu — projekt odtworzy się automatycznie bez przesyłania plików.',
      example: 'https://mecepy.github.io/BadUSB/#p=z:...',
      tip: 'Możesz też pobrać wygenerowany kod QR jako ostry obraz PNG jednym kliknięciem.'
    },
    crc_verifier: {
      icon: 'shield',
      badge: 'WERYFIKATOR CRC',
      title: 'Dekoder znaku wodnego i weryfikacja integralności',
      desc: 'Odczytuje ukryty rekord Base64 (REM #MC-META:...) z dowolnego pliku .txt wygenerowanego w MECEPY BadUSB Studio i sprawdza 32-bitową sumę kontrolną CRC.',
      usage: 'Wklej zawartość pliku .txt lub wczytaj plik z dysku, aby zobaczyć autora, datę, godzinę, adres URL generacji oraz czy plik nie został ręcznie zmodyfikowany.',
      example: 'Status: CRC OK · by Mecepy Studio\nData: 2026-12-27 17:45:12',
      tip: 'Znak wodny jest zapisany jako standardowy komentarz REM, więc Flipper Zero całkowicie go ignoruje podczas wykonywania.'
    },
    export_multi_os: {
      icon: 'layers',
      badge: 'MULTI-OS EXPORT',
      title: 'Eksport 3 wariantów naraz (Win + macOS + Linux)',
      desc: 'Kompiluje obecny projekt zawierający Smart Blocks jednocześnie dla Windows, macOS i Linux i pobiera trzy gotowe pliki .txt z czytelnymi przyrostkami.',
      usage: 'Użyj, gdy budujesz uniwersalny skrypt (np. otwarcie folderu, diagnostyka, Popup) i chcesz mieć na karcie SD wersję na każdy system.',
      example: 'payload_windows.txt\npayload_macos.txt\npayload_linux.txt',
      tip: 'Każdy z trzech plików otrzymuje własną kompilację komend OS i swój unikalny rekord CRC.'
    },
    audio_toggle: {
      icon: 'media',
      badge: 'SILNIK AUDIO',
      title: 'Muzyka intro i mikro-dźwięki interfejsu',
      desc: 'Steruje wbudowanym syntezatorem Web Audio API: ścieżką dźwiękową animacji startowej, klikami przycisków wirtualnego Flippera oraz dyskretnymi dźwiękami akcji w edytorze.',
      usage: 'Możesz osobno wyciszyć cały dźwięk albo wyłączyć wyłącznie mikro-dźwięki kliknięć w edytorze.',
      example: '100% Web Audio API · 0 plików MP3',
      tip: 'Ustawienia dźwięku zapisują się automatycznie w pamięci przeglądarki.'
    }
  };

  Object.assign(UI_HELP_REGISTRY, DEFAULT_UI_HELP);

  function registerHelp(key, entry) {
    if (key && entry) UI_HELP_REGISTRY[key] = entry;
  }

  function registerHelpMap(mapObj) {
    if (!mapObj || typeof mapObj !== 'object') return;
    Object.keys(mapObj).forEach((k) => { UI_HELP_REGISTRY[k] = mapObj[k]; });
  }

  function resolveHelpData(key) {
    if (!key) return null;
    if (UI_HELP_REGISTRY[key]) return UI_HELP_REGISTRY[key];

    // Automatyczne odpytywanie bazy komend (BadUSBDane.COMMAND_MAP)
    const dane = D();
    if (dane && dane.COMMAND_MAP && dane.COMMAND_MAP.has(key)) {
      const def = dane.COMMAND_MAP.get(key);
      if (def.help) {
        return {
          icon: def.icon || 'blocks',
          badge: def.smart ? 'INTELIGENTNY BLOK (SMART)' : (def.badkb ? 'BLOK HID / BADKB' : 'KOMENDA DUCKYSCRIPT'),
          title: def.help.title || def.label,
          desc: def.help.desc || def.sub || '',
          usage: def.help.usage || '',
          example: def.help.example || '',
          tip: def.help.tip || '',
          compat: def.help.compat || ''
        };
      }
      return {
        icon: def.icon || 'blocks',
        badge: def.smart ? 'SMART BLOCK' : (def.badkb ? 'HID / BADKB' : 'DUCKYSCRIPT'),
        title: def.label,
        desc: `Blok ${def.code} (${def.sub || def.type}) — kliknij, aby dodać do listy kroków edytora.`,
        usage: 'Po dodaniu możesz rozwinąć jego opcje ikoną suwaków w nagłówku kafelka (powtórzenia ×N, opóźnienia przed/po, tempo pisania).',
        example: def.code,
        tip: def.smart ? 'Automatycznie dostosowuje wygenerowany kod do wybranego systemu (Windows / macOS / Linux).' : ''
      };
    }

    return null;
  }

  // =========================================================================
  // 2. SILNIK WYSKAKUJĄCYCH KART OPISOWYCH (HOVER + LONG-PRESS + KLIK ?)
  // =========================================================================
  let tooltipEl = null;
  let tooltipBackdrop = null;
  let tooltipInitialized = false;
  let hoverShowTimer = null;
  let hoverHideTimer = null;
  let longPressTimer = null;
  let activeTriggerEl = null;
  let activeHelpKey = null;
  let isPinnedMobile = false;
  let suppressNextClick = false;
  let pressStartX = 0;
  let pressStartY = 0;

  function ensureTooltipDom() {
    if (!tooltipBackdrop) {
      tooltipBackdrop = document.createElement('div');
      tooltipBackdrop.className = 'bu-tip-backdrop';
      tooltipBackdrop.setAttribute('aria-hidden', 'true');
      tooltipBackdrop.addEventListener('click', () => hideTooltip(true));
      document.body.appendChild(tooltipBackdrop);
    }
    if (!tooltipEl) {
      tooltipEl = document.createElement('div');
      tooltipEl.className = 'bu-rich-tip';
      tooltipEl.setAttribute('role', 'tooltip');
      tooltipEl.setAttribute('aria-hidden', 'true');
      tooltipEl.addEventListener('pointerenter', () => {
        if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
      });
      tooltipEl.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse' && !isPinnedMobile) scheduleHideTooltip(170);
      });
      tooltipEl.addEventListener('click', (e) => {
        if (e.target.closest('[data-tip-close]')) {
          e.stopPropagation();
          hideTooltip(true);
        }
      });
      document.body.appendChild(tooltipEl);
    }
  }

  function renderTooltipContent(data, mobileSheet) {
    const compatHtml = data.compat
      ? `<span class="bu-tip-compat">${escHtml(data.compat)}</span>`
      : '';

    return `
      <div class="bu-tip-head">
        <div class="bu-tip-ico">${renderIco(data.icon || 'blocks', 18)}</div>
        <div class="bu-tip-titles">
          <div class="bu-tip-badge-row">
            <span class="bu-tip-badge">${escHtml(data.badge || 'INFORMACJA')}</span>
            ${compatHtml}
          </div>
          <strong class="bu-tip-title">${escHtml(data.title || '')}</strong>
        </div>
        ${mobileSheet ? '<button type="button" class="bu-tip-close" data-tip-close aria-label="Zamknij opis">×</button>' : ''}
      </div>
      <div class="bu-tip-body">
        ${data.desc ? `<p class="bu-tip-desc">${escHtml(data.desc)}</p>` : ''}
        ${data.usage ? `
          <div class="bu-tip-sec">
            <span class="bu-tip-sec-lbl">${renderIco('spark', 12)} Jak zastosować</span>
            <p>${escHtml(data.usage)}</p>
          </div>
        ` : ''}
        ${data.example ? `
          <div class="bu-tip-sec">
            <span class="bu-tip-sec-lbl">${renderIco('code', 12)} Przykład</span>
            <pre class="bu-tip-code">${escHtml(data.example)}</pre>
          </div>
        ` : ''}
        ${data.tip ? `
          <div class="bu-tip-callout">
            ${renderIco('zap', 13)}
            <span>${escHtml(data.tip)}</span>
          </div>
        ` : ''}
      </div>
    `;
  }

  function positionTooltip(anchorEl, mobileSheet) {
    if (!tooltipEl) return;
    tooltipEl.classList.toggle('is-sheet', mobileSheet);
    if (tooltipBackdrop) tooltipBackdrop.classList.toggle('is-open', mobileSheet);

    if (mobileSheet) {
      tooltipEl.style.left = '';
      tooltipEl.style.top = '';
      return;
    }

    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const aRect = anchorEl.getBoundingClientRect();

    // Najpierw ustaw offscreen, aby dokładnie zmierzyć wysokość karty
    tooltipEl.style.left = '0px';
    tooltipEl.style.top = '0px';
    const tRect = tooltipEl.getBoundingClientRect();
    const tw = tRect.width || 330;
    const th = tRect.height || 200;

    // Preferuj prawą stronę elementu (świetnie wygląda dla lewej palety narzędzi)
    let left = aRect.right + 12;
    let top = aRect.top - 8;

    if (left + tw > vw - pad) {
      // Jeśli nie mieści się po prawej, spróbuj po lewej
      if (aRect.left - 12 - tw >= pad) {
        left = aRect.left - 12 - tw;
      } else {
        // W przeciwnym razie wyśrodkuj poziomo nad lub pod elementem
        left = Math.max(pad, Math.min(vw - tw - pad, aRect.left + (aRect.width - tw) / 2));
        if (aRect.bottom + 10 + th <= vh - pad) {
          top = aRect.bottom + 10;
        } else {
          top = Math.max(pad, aRect.top - th - 10);
        }
      }
    }

    // Pilnuj granic pionowych
    if (top + th > vh - pad) top = vh - th - pad;
    if (top < pad) top = pad;

    tooltipEl.style.left = `${Math.round(left)}px`;
    tooltipEl.style.top = `${Math.round(top)}px`;
  }

  function showTooltipFor(anchorEl, key, forceSheet = false) {
    const data = resolveHelpData(key);
    if (!data || !anchorEl) return false;

    ensureTooltipDom();
    if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }

    const mobileSheet = forceSheet || window.innerWidth <= 760;
    activeTriggerEl = anchorEl;
    activeHelpKey = key;
    isPinnedMobile = mobileSheet;

    tooltipEl.innerHTML = renderTooltipContent(data, mobileSheet);
    tooltipEl.setAttribute('aria-hidden', 'false');
    tooltipEl.classList.add('is-open');
    positionTooltip(anchorEl, mobileSheet);

    const aud = A();
    if (aud && mobileSheet) aud.playUi('hover');
    return true;
  }

  function scheduleHideTooltip(delayMs = 150) {
    if (hoverHideTimer) clearTimeout(hoverHideTimer);
    hoverHideTimer = setTimeout(() => hideTooltip(false), delayMs);
  }

  function hideTooltip(force = false) {
    if (hoverShowTimer) { clearTimeout(hoverShowTimer); hoverShowTimer = null; }
    if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
    if (!force && isPinnedMobile) return;

    activeTriggerEl = null;
    activeHelpKey = null;
    isPinnedMobile = false;

    if (tooltipEl) {
      tooltipEl.classList.remove('is-open', 'is-sheet');
      tooltipEl.setAttribute('aria-hidden', 'true');
    }
    if (tooltipBackdrop) {
      tooltipBackdrop.classList.remove('is-open');
    }
  }

  function findHelpTarget(node) {
    if (!node || !node.closest) return null;
    const explicit = node.closest('[data-help-key], [data-help-trigger]');
    if (explicit) {
      return {
        el: explicit,
        key: explicit.dataset.helpKey || explicit.dataset.helpTrigger,
        isTriggerBtn: Boolean(explicit.dataset.helpTrigger)
      };
    }
    const cmdBtn = node.closest('[data-add-cmd]');
    if (cmdBtn) {
      return {
        el: cmdBtn,
        key: cmdBtn.dataset.addCmd,
        isTriggerBtn: false
      };
    }
    return null;
  }

  function initTooltips() {
    if (tooltipInitialized) return;
    tooltipInitialized = true;
    ensureTooltipDom();

    // 1. Najechanie myszką (Desktop)
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse' || isPinnedMobile) return;
      const found = findHelpTarget(e.target);
      if (!found) return;
      if (found.el === activeTriggerEl && tooltipEl && tooltipEl.classList.contains('is-open')) {
        if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
        return;
      }
      if (hoverShowTimer) clearTimeout(hoverShowTimer);
      hoverShowTimer = setTimeout(() => {
        showTooltipFor(found.el, found.key, false);
      }, 290);
    });

    document.addEventListener('pointerout', (e) => {
      if (e.pointerType !== 'mouse' || isPinnedMobile) return;
      const found = findHelpTarget(e.target);
      if (!found) return;
      // Jeśli kursor przeszedł do dziecka tego samego elementu, nie zamykaj
      if (e.relatedTarget && (found.el.contains(e.relatedTarget) || (tooltipEl && tooltipEl.contains(e.relatedTarget)))) {
        return;
      }
      if (hoverShowTimer) { clearTimeout(hoverShowTimer); hoverShowTimer = null; }
      scheduleHideTooltip(170);
    });

    // 2. Przytrzymanie palcem (Mobile / Touch — 450 ms)
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      const found = findHelpTarget(e.target);
      if (!found || found.isTriggerBtn) return;

      pressStartX = e.clientX;
      pressStartY = e.clientY;
      if (longPressTimer) clearTimeout(longPressTimer);

      longPressTimer = setTimeout(() => {
        longPressTimer = null;
        if (showTooltipFor(found.el, found.key, true)) {
          suppressNextClick = true;
          if (navigator.vibrate) {
            try { navigator.vibrate(14); } catch (_e) {}
          }
          setTimeout(() => { suppressNextClick = false; }, 450);
        }
      }, 450);
    }, { passive: true });

    document.addEventListener('pointermove', (e) => {
      if (!longPressTimer) return;
      if (Math.hypot(e.clientX - pressStartX, e.clientY - pressStartY) > 10) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    }, { passive: true });

    const cancelLongPress = () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    };
    document.addEventListener('pointerup', cancelLongPress, { passive: true });
    document.addEventListener('pointercancel', cancelLongPress, { passive: true });

    // Zablokowanie przypadkowego kliknięcia zaraz po długim przytrzymaniu na telefonie
    document.addEventListener('click', (e) => {
      if (suppressNextClick) {
        suppressNextClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Kliknięcie dedykowanego przycisku pomocy (?)
      const trig = e.target.closest('[data-help-trigger]');
      if (trig) {
        e.preventDefault();
        e.stopPropagation();
        const key = trig.dataset.helpTrigger;
        if (activeHelpKey === key && tooltipEl && tooltipEl.classList.contains('is-open')) {
          hideTooltip(true);
        } else {
          showTooltipFor(trig, key, window.innerWidth <= 900);
        }
        return;
      }

      // Kliknięcie poza otwartą kartą zamyka ją
      if (tooltipEl && tooltipEl.classList.contains('is-open') && !tooltipEl.contains(e.target)) {
        hideTooltip(true);
      }
    }, true);

    // Zamknięcie przy scrollu / Escape / zmianie rozmiaru okna
    window.addEventListener('scroll', () => {
      if (!isPinnedMobile) hideTooltip(true);
    }, { passive: true });

    window.addEventListener('resize', () => hideTooltip(true));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && tooltipEl && tooltipEl.classList.contains('is-open')) {
        hideTooltip(true);
      }
    });
  }

  // =========================================================================
  // 3. LOKALNY GENERATOR KODÓW QR (ISO/IEC 18004, WERSJE 1–20, EC-L, OFFLINE)
  // =========================================================================
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGaloisField() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(dataBytes, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const rem = new Uint8Array(ecLen);
    for (let i = 0; i < dataBytes.length; i++) {
      const factor = dataBytes[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // Współrzędne wzorców wyrównania (Alignment Patterns) dla wersji 1..20
  const QR_ALIGN = [
    null,
    [],
    [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
    [6, 30, 54], [6, 32, 58], [6, 34, 62],
    [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74],
    [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90]
  ];

  // Tabela ISO/IEC 18004 dla poziomu korekcji L: [ecCodewordsPerBlock, numBlocks]
  const QR_EC_L = [
    null,
    [7, 1], [10, 1], [15, 1], [20, 1], [26, 1],
    [18, 2], [20, 2], [24, 2], [30, 2], [18, 4],
    [20, 4], [24, 4], [26, 4], [30, 4], [22, 6],
    [24, 6], [28, 6], [30, 6], [28, 7], [28, 8]
  ];

  function qrCreateBaseMatrix(version) {
    const size = 17 + 4 * version;
    const mod = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setF = (r, c, v) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mod[r][c] = v ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    // 3 wzorce pozycji (Finder Patterns + separatory)
    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setF(r, c, inOuter && (onBorder || inCore));
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Wzorce wyrównania (Alignment Patterns)
    const centers = QR_ALIGN[version] || [];
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        const cr = centers[i];
        const cc = centers[j];
        if (isFunc[cr][cc]) continue; // Pomijamy nakładające się z Finder Patterns
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const d = Math.max(Math.abs(dr), Math.abs(dc));
            setF(cr + dr, cc + dc, d !== 1);
          }
        }
      }
    }

    // Linie taktowania (Timing Patterns)
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6][i]) setF(6, i, i % 2 === 0);
      if (!isFunc[i][6]) setF(i, 6, i % 2 === 0);
    }

    // Rezerwacja obszarów informacji formatu + stały ciemny moduł
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = size - 8; i < size; i++) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
    setF(size - 8, 8, 1);

    // Informacja o wersji (dla version >= 7, BCH 18,6)
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const vBits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >>> i) & 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setF(a, b, bit);
        setF(b, a, bit);
      }
    }

    let freeCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c]) freeCount += 1;
      }
    }

    return { size, mod, isFunc, totalCodewords: Math.floor(freeCount / 8) };
  }

  function qrWriteFormatInfo(mod, size, mask) {
    // EC Level L = 01
    const data = (0b01 << 3) | (mask & 7);
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;

    const getBit = (idx) => (bits >>> idx) & 1;

    // Kopia 1 (wokół lewego górnego Findera)
    const row8Cols = [0, 1, 2, 3, 4, 5, 7, 8];
    for (let i = 0; i < 8; i++) mod[8][row8Cols[i]] = getBit(14 - i);
    const col8Rows = [7, 5, 4, 3, 2, 1, 0];
    for (let i = 0; i < 7; i++) mod[col8Rows[i]][8] = getBit(6 - i);

    // Kopia 2 (dół-lewo i góra-prawo)
    for (let i = 0; i < 7; i++) mod[size - 1 - i][8] = getBit(14 - i);
    for (let i = 0; i < 8; i++) mod[8][size - 8 + i] = getBit(7 - i);
  }

  function qrMaskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function qrEvaluatePenalty(mod, size) {
    let penalty = 0;

    // Reguła 1: ciągi >= 5 jednakowych modułów w wierszach i kolumnach
    for (let r = 0; r < size; r++) {
      let runCol = 1;
      let runRow = 1;
      for (let c = 1; c < size; c++) {
        if (mod[r][c] === mod[r][c - 1]) {
          runRow += 1;
          if (runRow === 5) penalty += 3;
          else if (runRow > 5) penalty += 1;
        } else runRow = 1;

        if (mod[c][r] === mod[c - 1][r]) {
          runCol += 1;
          if (runCol === 5) penalty += 3;
          else if (runCol > 5) penalty += 1;
        } else runCol = 1;
      }
    }

    // Reguła 2: bloki 2×2 tego samego koloru
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = mod[r][c];
        if (v === mod[r][c + 1] && v === mod[r + 1][c] && v === mod[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }

    // Reguła 4: bilans ciemnych modułów
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) dark += mod[r][c];
    }
    const k = Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size));
    penalty += k * 10;

    return penalty;
  }

  function encodeQrMatrix(text) {
    const rawBytes = new TextEncoder().encode(String(text || ''));
    if (rawBytes.length === 0) {
      return { ok: false, reason: 'Brak danych do zakodowania w kodzie QR.' };
    }

    // Dobierz najmniejszą pasującą wersję 1..20 (poziom korekcji L)
    let chosen = null;
    for (let v = 1; v <= 20; v++) {
      const base = qrCreateBaseMatrix(v);
      const [ecPerBlock, numBlocks] = QR_EC_L[v];
      const dataCapacityCW = base.totalCodewords - ecPerBlock * numBlocks;
      const countBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + countBits + rawBytes.length * 8;
      if (neededBits <= dataCapacityCW * 8) {
        chosen = { v, base, ecPerBlock, numBlocks, dataCapacityCW, countBits };
        break;
      }
    }

    if (!chosen) {
      return {
        ok: false,
        reason: `Dane są za długie dla kodu QR (${rawBytes.length} B, limit ~855 B). Użyj linku Share URL lub skróć skrypt.`
      };
    }

    const { v, base, ecPerBlock, numBlocks, dataCapacityCW, countBits } = chosen;

    // Budowa strumienia bitów (Tryb bajtowy 0100 + długość + bajty + terminator + padding)
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    pushBits(0b0100, 4);
    pushBits(rawBytes.length, countBits);
    for (let i = 0; i < rawBytes.length; i++) pushBits(rawBytes[i], 8);

    const maxDataBits = dataCapacityCW * 8;
    const termLen = Math.min(4, maxDataBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCW = new Uint8Array(dataCapacityCW);
    let idx = 0;
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCW[idx++] = b;
    }

    const padBytes = [0xec, 0x11];
    let padToggle = 0;
    while (idx < dataCapacityCW) {
      dataCW[idx++] = padBytes[padToggle];
      padToggle ^= 1;
    }

    // Podział na bloki i generowanie korekcji Reed-Solomon
    const shortBlockTotal = Math.floor(base.totalCodewords / numBlocks);
    const numLongBlocks = base.totalCodewords % numBlocks;
    const numShortBlocks = numBlocks - numLongBlocks;
    const shortDataLen = shortBlockTotal - ecPerBlock;

    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < numBlocks; b++) {
      const len = b < numShortBlocks ? shortDataLen : shortDataLen + 1;
      const slice = dataCW.subarray(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeRemainder(slice, ecPerBlock));
    }

    // Przeplatanie bajtów danych i bajtów korekcji błędów
    const finalCW = [];
    const maxDataBlockLen = shortDataLen + (numLongBlocks > 0 ? 1 : 0);
    for (let i = 0; i < maxDataBlockLen; i++) {
      for (let b = 0; b < numBlocks; b++) {
        if (i < dataBlocks[b].length) finalCW.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) {
        finalCW.push(ecBlocks[b][i]);
      }
    }

    // Układanie bitów zygzakiem w macierzy
    const { size, mod, isFunc } = base;
    let bitIdx = 0;
    const totalBits = finalCW.length * 8;
    let upward = true;

    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col -= 1; // Pomijamy pionową linię taktowania
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (isFunc[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (finalCW[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx += 1;
          }
          mod[r][c] = bit;
        }
      }
      upward = !upward;
    }

    // Wybór maski 0..7 o najniższej karze
    let bestMask = 0;
    let bestScore = Infinity;
    let bestMod = null;

    for (let mask = 0; mask < 8; mask++) {
      const copy = mod.map((row) => new Uint8Array(row));
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && qrMaskBit(mask, r, c)) {
            copy[r][c] ^= 1;
          }
        }
      }
      qrWriteFormatInfo(copy, size, mask);
      const score = qrEvaluatePenalty(copy, size);
      if (score < bestScore) {
        bestScore = score;
        bestMask = mask;
        bestMod = copy;
      }
    }

    return {
      ok: true,
      version: v,
      mask: bestMask,
      size,
      bytes: rawBytes.length,
      modules: bestMod
    };
  }

  function renderQrToCanvas(canvas, text, opts = {}) {
    if (!canvas) return { ok: false, reason: 'Brak elementu Canvas.' };
    const encoded = encodeQrMatrix(text);
    const pxSize = Math.max(160, Math.min(512, Number(opts.size) || 260));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(pxSize * dpr);
    canvas.height = Math.round(pxSize * dpr);
    canvas.style.width = `${pxSize}px`;
    canvas.style.height = `${pxSize}px`;

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    if (!encoded.ok) {
      ctx.fillStyle = '#0d1017';
      ctx.fillRect(0, 0, pxSize, pxSize);
      ctx.strokeStyle = 'rgba(239,68,68,0.5)';
      ctx.strokeRect(4, 4, pxSize - 8, pxSize - 8);
      ctx.fillStyle = '#fca5a5';
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Za dużo danych dla QR', pxSize / 2, pxSize / 2 - 6);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 11px JetBrains Mono, monospace';
      ctx.fillText('Skopiuj link tekstowy poniżej', pxSize / 2, pxSize / 2 + 14);
      ctx.restore();
      return encoded;
    }

    const quiet = 4;
    const totalMods = encoded.size + quiet * 2;
    const cell = Math.floor(pxSize / totalMods);
    const drawSpan = cell * totalMods;
    const offset = Math.floor((pxSize - drawSpan) / 2);

    ctx.fillStyle = opts.bg || '#ffffff';
    ctx.fillRect(0, 0, pxSize, pxSize);

    ctx.fillStyle = opts.fg || '#090b10';
    for (let r = 0; r < encoded.size; r++) {
      for (let c = 0; c < encoded.size; c++) {
        if (encoded.modules[r][c]) {
          ctx.fillRect(offset + (c + quiet) * cell, offset + (r + quiet) * cell, cell, cell);
        }
      }
    }

    ctx.restore();
    return encoded;
  }

  function downloadQrPng(canvas, filename = 'mecepy_badusb_qr') {
    if (!canvas) return '';
    const clean = String(filename || 'mecepy_badusb_qr').replace(/[^a-zA-Z0-9_\-.]/g, '_');
    const link = document.createElement('a');
    link.download = `${clean}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    return `${clean}.png`;
  }

  // =========================================================================
  // 4. UDOSTĘPNIANIE PROJEKTU JEDNYM LINKIEM (SHARE URL #p=...)
  // =========================================================================
  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(b64url) {
    let s = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function deflateRawBytes(uint8) {
    if (typeof CompressionStream !== 'function') return null;
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(uint8);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return new Uint8Array(buf);
    } catch (_e) {
      return null;
    }
  }

  async function inflateRawBytes(uint8) {
    if (typeof DecompressionStream !== 'function') return null;
    try {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(uint8);
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(buf);
    } catch (_e) {
      return null;
    }
  }

  function compactStateForShare(state) {
    const compactSteps = (Array.isArray(state.steps) ? state.steps : []).map((st) => {
      const copy = {};
      Object.keys(st).forEach((k) => {
        if (k === 'id') return;
        if (k === 'enabled' && st[k] !== false) return;
        if (k === 'opts' && st.opts) {
          const o = st.opts;
          const co = {};
          if (o.repeat > 1) co.repeat = o.repeat;
          if (o.delayBefore > 0) co.delayBefore = o.delayBefore;
          if (o.delayAfter > 0) co.delayAfter = o.delayAfter;
          if (o.charDelay > 0) co.charDelay = o.charDelay;
          if (o.plMode && o.plMode !== 'inherit') co.plMode = o.plMode;
          if (o.note && String(o.note).trim()) co.note = o.note;
          if (Object.keys(co).length > 0) copy.opts = co;
          return;
        }
        copy[k] = st[k];
      });
      return copy;
    });

    const compactVars = Array.isArray(state.variables)
      ? state.variables.filter((v) => v && String(v.name || '').trim()).map((v) => ({ n: v.name, v: v.value || '' }))
      : [];

    return {
      v: 3,
      f: state.firmware || 'momentum',
      o: state.os || 'windows',
      p: state.plMode || 'ascii',
      n: state.filename || 'payload',
      h: state.header || {},
      vars: compactVars,
      s: compactSteps
    };
  }

  function expandSharedState(compact) {
    if (!compact || !Array.isArray(compact.s)) return null;
    const vars = Array.isArray(compact.vars)
      ? compact.vars.map((item) => ({ name: String(item.n || item.name || ''), value: String(item.v != null ? item.v : (item.value || '')) }))
      : [];

    return {
      firmware: compact.f || 'momentum',
      os: compact.o || 'windows',
      plMode: compact.p || 'ascii',
      filename: compact.n || 'payload',
      header: compact.h || {},
      variables: vars,
      steps: compact.s
    };
  }

  async function buildShareUrl(state) {
    const json = JSON.stringify(compactStateForShare(state));
    const rawBytes = new TextEncoder().encode(json);
    const compressed = await deflateRawBytes(rawBytes);

    let token;
    if (compressed && compressed.length < rawBytes.length) {
      token = `z.${bytesToBase64Url(compressed)}`;
    } else {
      token = `j.${bytesToBase64Url(rawBytes)}`;
    }

    let base = 'https://mecepy.github.io/BadUSB/';
    try {
      if (window.location && /^https?:/i.test(window.location.href)) {
        base = window.location.href.split('#')[0];
      }
    } catch (_e) {}

    return `${base}#p=${token}`;
  }

  async function readShareStateFromHash(hashStr = null) {
    const rawHash = String(hashStr != null ? hashStr : (window.location ? window.location.hash : ''));
    const m = rawHash.match(/#p=([zj])\.([A-Za-z0-9\-_]+)/);
    if (!m) return null;

    const mode = m[1];
    const payload = m[2];
    try {
      const bytes = base64UrlToBytes(payload);
      let jsonBytes = bytes;
      if (mode === 'z') {
        jsonBytes = await inflateRawBytes(bytes);
        if (!jsonBytes) return null;
      }
      const parsed = JSON.parse(new TextDecoder('utf-8').decode(jsonBytes));
      return expandSharedState(parsed);
    } catch (_e) {
      return null;
    }
  }

  window.BadUSBNarzedzia = Object.freeze({
    registerHelp,
    registerHelpMap,
    resolveHelpData,
    initTooltips,
    showTooltipFor,
    hideTooltip,
    encodeQrMatrix,
    renderQrToCanvas,
    downloadQrPng,
    buildShareUrl,
    readShareStateFromHash
  });
})();
