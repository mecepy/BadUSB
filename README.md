<div align="center">

<br />

```text
 ██████╗  █████╗ ██████╗ ██╗   ██╗███████╗██████╗     ██╗   ██╗██╗  ██╗    ██████╗ 
 ██╔══██╗██╔══██╗██╔══██╗██║   ██║██╔════╝██╔══██╗    ██║   ██║██║  ██║   ██╔═████╗
 ██████╔╝███████║██║  ██║██║   ██║███████╗██████╔╝    ██║   ██║███████║   ██║██╔██║
 ██╔══██╗██╔══██║██║  ██║██║   ██║╚════██║██╔══██╗    ╚██╗ ██╔╝╚════██║   ████╔╝██║
 ██████╔╝██║  ██║██████╔╝╚██████╔╝███████║██████╔╝     ╚████╔╝      ██║██╗╚██████╔╝
 ╚═════╝ ╚═╝  ╚═╝╚═════╝  ╚═════╝ ╚══════╝╚═════╝       ╚═══╝       ╚═╝╚═╝ ╚═════╝ 
```

### MECEPY BADUSB / BADKB ENGINEERING CONSOLE
**Tactical DuckyScript 1.0 Studio &bull; Virtual Flipper OS v4.1 (Desk Mode) &bull; Smart Assist &bull; Web Serial USB**

<br />

<p>
  <a href="https://mecepy.github.io/BadUSB/">
    <img src="https://img.shields.io/badge/URUCHOM_STUDIO_ONLINE-v4.0_TACTICAL-ff8200?style=for-the-badge&logo=githubpages&logoColor=050608" alt="Uruchom MECEPY BadUSB Studio v4.0" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/FLIPPER_ZERO-OFW_%7C_Momentum_%7C_Unleashed-0c0f15?style=flat-square&labelColor=ff8200" alt="Wspierane firmware" />
  <img src="https://img.shields.io/badge/VIRTUAL_OS-v4.1_Ultimate_(13_Apps)-0c0f15?style=flat-square&labelColor=38bdf8" alt="Virtual Flipper OS v4.1" />
  <img src="https://img.shields.io/badge/USB_FLASH-Web_Serial_API_+_Quick_Flash-0c0f15?style=flat-square&labelColor=22c55e" alt="Web Serial API" />
  <img src="https://img.shields.io/badge/AUDIO-Web_Audio_DSP_+_FFT-0c0f15?style=flat-square&labelColor=a855f7" alt="Web Audio DSP" />
  <img src="https://img.shields.io/badge/RUNTIME-100%25_OFFLINE_·_0_DEPS-0c0f15?style=flat-square&labelColor=14b8a6" alt="100% Offline" />
</p>

<p>
  <a href="#przegląd-systemu-v40">Przegląd v4.0</a>
  &nbsp;&bull;&nbsp;
  <a href="#virtual-flipper-os-v41-desk-mode">Virtual Flipper OS</a>
  &nbsp;&bull;&nbsp;
  <a href="#smart-assist-i-narzędzia-pro">Smart Assist</a>
  &nbsp;&bull;&nbsp;
  <a href="#kinowe-intro-5-ujęć-i-silnik-audio">Intro &amp; Audio</a>
  &nbsp;&bull;&nbsp;
  <a href="#architektura-systemu">Architektura</a>
  &nbsp;&bull;&nbsp;
  <a href="#wgrywanie-skryptów-na-flipper-zero">Wgrywanie USB</a>
  &nbsp;&bull;&nbsp;
  <a href="#znak-wodny-i-integralność-crc">CRC</a>
</p>

</div>

---

> [!IMPORTANT]
> **Zero backendu, zero frameworków, zero reklam.** Kompilator DuckyScript 1.0, silnik automatyzacji **Smart Assist**, pełnoekranowy **Virtual Flipper OS v4.1**, klient **Web Serial API**, lokalny koder **QR (ISO/IEC 18004)**, weryfikator **FNV-1a CRC** oraz syntezator **Web Audio API** działają w **100% lokalnie** w Twojej przeglądarce — na komputerze i smartfonie.

---

## Przegląd systemu v4.0

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>01 // Virtual Flipper OS v4.1 (Desk Mode)</h3>
      <p>
        W pełni interaktywny model sprzętowy Flipper Zero (<code>880×390</code> SVG + ekran LCD <code>512×256 × DPR</code>). Kliknięcie obudowy lub ekranu powiększa urządzenie na <strong>pełny ekran</strong> bez utraty stanu aplikacji, z obsługą fizycznej klawiatury (<kbd>WASD</kbd> / <kbd>Strzałki</kbd>, <kbd>Enter</kbd>, <kbd>Backspace</kbd>), <strong>5 paletami podświetlenia LCD</strong>, zrzutem ekranu do <code>.png</code>, wirtualną kartą <code>/ext</code> i <strong>13 działającymi aplikacjami</strong> (m.in. BadKB, Sub-GHz, WiFi Marauder, NFC, IR, GPIO I2C/UART, <strong>Tetris</strong>, <strong>Snake</strong> i <strong>Piezo Music</strong>).
      </p>
    </td>
    <td width="50%" valign="top">
      <h3>02 // Smart Assist &amp; Automatyzacja</h3>
      <p>
        Zestaw narzędzi zdejmujących z użytkownika ręczne pilnowanie składni i czasów: <strong>1-Click Auto-Fix</strong> (przyciski <em>Napraw</em> przy każdym ostrzeżeniu audytora), jednoliniowy parser <strong>Smart Paste</strong>, <strong>Kreator Celu</strong> (6 scenariuszy w 10 sekund), kontekstowe <strong>podpowiedzi kolejnego kroku</strong>, <strong>Profile czasowe</strong> (USB / 40 ms+ / Bluetooth 1.5×), globalne zmienne <code>{{NAZWA}}</code> oraz <strong>Własne Makra</strong>.
      </p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>03 // Tryb PRO, Ctrl+K i Telemetria</h3>
      <p>
        Błyskawiczna <strong>Paleta Komend</strong> (<kbd>Ctrl</kbd>+<kbd>K</kbd>) wzorowana na VS Code, dwukierunkowy <strong>Tryb PRO</strong> (ręczna edycja kodu DuckyScript i konwersja z powrotem na klocki), klikalna <strong>Wizualna Oś Czasu (Timeline Bar)</strong>, <strong>Inspektor układu klawiatury</strong> (<code>en-US/pl-PL</code>, <code>de-DE</code>, <code>fr-FR</code>, <code>en-GB</code>), <strong>Tryb Skupienia (Zen Mode)</strong> oraz wyskakujące karty opisowe <strong>Rich Tooltips</strong> dla każdego narzędzia.
      </p>
    </td>
    <td width="50%" valign="top">
      <h3>04 // Web Serial USB, QR, Multi-OS &amp; CRC</h3>
      <p>
        Bezpośrednie wgrywanie po kablu <strong>USB-C</strong> do <code>/ext/badusb/</code> (zapis binarny <code>storage write_chunk</code>), przycisk <strong>Quick Flash</strong>, podgląd <strong>baterii i karty microSD</strong> fizycznego Flippera, lokalny generator kodów <strong>QR</strong> + link projektu <code>#p=...</code> (<code>deflate-raw</code>), jednoczesny eksport <strong>3× Multi-OS</strong> oraz ukryty znak wodny z <strong>Weryfikatorem FNV-1a CRC</strong>.
      </p>
    </td>
  </tr>
</table>

---

## Virtual Flipper OS v4.1 (Desk Mode)

Kliknij w dowolne miejsce obudowy lub wyświetlacza LCD (poza przyciskami), aby przejść do **trybu pełnoekranowego (Desk Mode)** bez resetowania otwartej aplikacji ani gry. W górnym pasku przełączysz kolor LCD (`Amber Classic`, `Matrix Green`, `Cyber Ice`, `Stealth Red`, `Dark Inverted`) i zapiszesz ostry **zrzut ekranu LCD (`.png`)**.

### Sterowanie (Mysz / Dotyk / Klawiatura w Desk Mode)

| Przycisk obudowy | Klawiatura (Desk Mode) | Akcja na Pulpicie | Akcja w aplikacjach / grach |
| :---: | :---: | :--- | :--- |
| **D-Pad Góra** | <kbd>↑</kbd> / <kbd>W</kbd> | Blokada ekranu (3× BACK lub PIN) | Nawigacja w górę / Obrót w Tetrisie / Ruch w Snake |
| **D-Pad Dół** | <kbd>↓</kbd> / <kbd>S</kbd> | Przeglądarka `/ext/badusb/` | Nawigacja w dół / Przyspieszenie w Tetrisie |
| **D-Pad Lewo** | <kbd>←</kbd> / <kbd>A</kbd> | Szybkie akcje (`Quick Actions`) | Zmiana trybu / Ruch w lewo |
| **D-Pad Prawo** | <kbd>→</kbd> / <kbd>D</kbd> | Paszport `Mecepy_FZ` (Poziom i XP) | Zmiana trybu / Ruch w prawo |
| **Środkowy OK** | <kbd>Enter</kbd> / <kbd>Spacja</kbd> | **Menu Główne (13 aplikacji)** | Zatwierdź / `Hard Drop` (Tetris) / Wznów `WAIT_FOR_BUTTON` |
| **Dolny BACK** | <kbd>Backspace</kbd> | Skrót prosto do **BadKB** | Wstecz (<kbd>Shift</kbd>+<kbd>Backspace</kbd> = natychmiastowy Pulpit) |
| **Tło / Zamknij** | <kbd>Esc</kbd> | — | Zamyka powiększenie pełnoekranowe |

### Katalog 13 wbudowanych aplikacji i wirtualny system plików `/ext`

| Kategoria | Aplikacja | Zakres symulacji i integracji sprzętowej |
| :---: | :--- | :--- |
| **HID** | **BadKB / BadUSB** | Spięty na żywo z edytorem — uruchamia realną symulację Twojego skryptu przyciskiem `OK`, obsługuje `WAIT_FOR_BUTTON_PRESS`, przełącza USB/BT i wczytuje sloty/pliki SD. |
| **RF** | **Sub-GHz** | 4 tryby: `Frequency Analyzer` (24-słupkowe RSSI), `Read` (Came / Princeton / Nice FLO / KeeLoq + zapis do `/ext/subghz/`), `Read RAW` (oscyloskop) oraz `Saved` z symulacją nadawania `TX`. |
| **WiFi** | **WiFi Marauder (ESP32)** | Skaner sieci 2.4 GHz (SSID, kanał, dBm, szyfrowanie), wykres obciążenia kanałów `CH 1–13`, monitor ramek `Beacon / Probe / EAPOL` oraz laboratoryjna symulacja listy Beacon. |
| **HF / LF** | **NFC (13.56 MHz) & RFID (125 kHz)** | Skanowanie UID / ATQA / SAK (MIFARE Classic, NTAG215, DESFire, EM4100, HID Prox), zapisywanie kart do `/ext`, tryb `Emulate` oraz `Detect Reader` (zbieranie próbek MfKey32). |
| **IR** | **Infrared** | 5 uniwersalnych pilotów (`TV`, `Audio`, `Projektor`, `Klima AC` z regulacją °C, `Taśma LED`), tryb `Learn New Remote` (NEC/Samsung/Sony/RC5) i **fizyczny czerwony błysk okienka IR** na obudowie. |
| **HW** | **GPIO & Hardware Tools** | Ręczne sterowanie pinami (`3V3 / 5V / PA7 / PA6 / PA4 / PB3`), kontroler diody **RGB LED + tryb Strobe**, **Skaner magistrali I2C (`0x00–0x7F`)** oraz konsola **USB-UART Bridge**. |
| **Key** | **iButton & U2F Token** | Odczyt, zapis i emulacja kluczy Dallas DS1990A (1-Wire) oraz potwierdzanie tokena sprzętowego FIDO2 U2F. |
| **Apps** | **Tetris, Snake, Music, Stoper** | Pełny **Tetris (`10×15` + Ghost + NEXT + Best Score)**, **Snake Classic**, **Piezo Music Player** (5 utworów `.fmf`: *DOOM E1M1*, *Tetris*, *Dark Cyberpunk*, *Imperial March*, *Metal Thrash*) oraz **Stoper + Kostki (`D6/D12/D20/D100`)**. |
| **System** | **Archive `/ext`, Settings, About** | Pełna przeglądarka zapisanych plików VFS (trwałe w `localStorage`), 4 sceny pulpitu delfina, opcjonalny **PIN-Lock D-Pada** (`↑ ↑ ↓ →`) oraz podgląd realnej baterii i microSD po podłączeniu USB-C. |

---

## Smart Assist i Narzędzia PRO

### 1. Parser Smart Paste (Jedna linia → Gotowy blok)

Wpisz lub wklej dowolną wartość w górny pasek **Smart Paste** i wciśnij <kbd>Enter</kbd> — silnik sam rozpozna intencję:

| Co wkleisz w Smart Paste | Automatycznie utworzony blok |
| :--- | :--- |
| `https://mecepy.github.io/` | `SMART_OPEN_URL` (otwarcie strony w przeglądarce) |
| `https://example.com/narzedzie.zip` | `SMART_DOWNLOAD` (pobranie pliku do `Downloads`) |
| `C:\Users\Public` lub `~/Downloads` | `SMART_OPEN_FOLDER` (otwarcie katalogu) |
| `notepad` lub `C:\App\program.exe` | `SMART_RUN_APP` (uruchomienie aplikacji z pauzą) |
| `ipconfig /all` / `Get-Process` / `uname -a` | `SMART_SHELL_CMD` (PowerShell / Terminal) |
| `win+r`, `ctrl+shift+esc`, `alt+f4` | `HOTKEY` (poprawna składnia modyfikatorów) |
| `1.5s`, `600ms`, `delay 800` | `DELAY` (kalibrowane opóźnienie w ms) |
| `popup: Gotowe \| Skrypt wykonany!` | `SMART_POPUP` (natywne okno komunikatu OS) |
| Wieloliniowy kod `DuckyScript` | Automatyczne rozbicie na osobne klocki edytora |
| Długi tekst (`> 160` znaków) / zwykły tekst | `SMART_CLIPBOARD` lub bezpieczne `STRING_DELAY 40` |

### 2. Pozostałe automatyzacje v4.0

- **1-Click Auto-Fix:** przyciski **Napraw** przy każdym błędzie/ostrzeżeniu audytora (oraz **Napraw wszystko** przy 2+ problemach) — wstawiają brakujące `DELAY 600` po `Win+R`, podnoszą czasy `< 40 ms` do `40 ms`, domykają otwarte `HOLD`, tworzą brakujące zmienne `{{NAZWA}}` i naprawiają formaty `VID:PID` / `MAC`.
- **Profile czasowe (1-Click Timing):** szybkie skalowanie całego skryptu — **Szybki USB** (`700 ms` start, `40 ms` min.), **Bezpieczny (40 ms+)** oraz **Bluetooth / Starszy PC (`1.5×`)** z `DEFAULT_DELAY 50` i tempem pisania `≥ 55 ms`.
- **Kreator Celu (Wizard):** 6 gotowych scenariuszy generujących zweryfikowany skrypt w 10 sekund (z opcją zastąpienia projektu lub dopisania kroków na końcu).
- **Dwukierunkowy Tryb PRO & Oś Czasu:** edytuj kod ręcznie i przeliczaj z powrotem na bloki; klikaj segmenty kolorowej **Osi Czasu**, aby natychmiast skoczyć do konkretnego kroku.

---

## Katalog 30 bloków i skróty klawiszowe

<details>
<summary><strong>▸ Rozwiń katalog wszystkich 30 bloków (12 Smart Blocks + 18 DuckyScript / BadKB)</strong></summary>

<br />

#### Inteligentne narzędzia (12 Smart Blocks — automatyczna kompilacja pod Windows / macOS / Linux)
1. **`RUN APP`** — uruchamianie programu lub ścieżki `.exe` z argumentami i opcją Administratora (UAC / `sudo`).
2. **`FOLDER`** — otwieranie wskazanego katalogu w Eksploratorze / Finderze / `xdg-open`.
3. **`OPEN URL`** — otwieranie adresu WWW w domyślnej lub wskazanej przeglądarce (z trybem Incognito).
4. **`CONSOLE`** — wykonywanie poleceń PowerShell / CMD / Windows Terminal / Terminal (z automatyczną ochroną limitu 259 znaków okna `Win+R`).
5. **`WRITE FILE`** — zapis wieloliniowego pliku UTF-8 na dysk i opcjonalne jego otwarcie.
6. **`CLIPBOARD`** — ładowanie długiego tekstu do schowka systemowego i natychmiastowe wklejenie (`Ctrl+V` / `Cmd+V`).
7. **`POPUP`** — systemowe okno komunikatu z własnym tytułem, treścią i ikoną (`info` / `warn` / `error`).
8. **`DOWNLOAD`** — pobieranie pliku z adresu HTTP/HTTPS (`Invoke-WebRequest` / `curl`).
9. **`SYSTEM`** — blokada ekranu, pokazanie pulpitu, zrzut ekranu, regulacja głośności, Menedżer zadań, uśpienie.
10. **`WINDOW`** — zamykanie, maksymalizacja, minimalizacja, przypinanie do krawędzi, `Alt+Tab`, karty przeglądarki, pełny ekran.
11. **`AUTO-FILL`** — automatyczne wypełnianie dwóch pól rozdzielonych `TAB` i zatwierdzonych `ENTER`.
12. **`DIAGNOSTICS`** — szybki raport komputera (system, sieć, dyski, TOP 10 procesów) z opcją zapisu `raport_pc.txt` na Pulpit.

#### Bloki podstawowe, HID i sterowanie (18 bloków)
- **Tekst i klawiatura (9):** `STRINGLN`, `STRING`, `STRING_DELAY` (domyślnie `40 ms`), `HOTKEY`, `ENTER`, `HOLD / RELEASE`, `ALTCHAR`, `GLOBE`, `SYSRQ`.
- **Mysz i multimedia (3):** `MOUSEMOVE` (pad kierunkowy X/Y, <kbd>Shift</kbd>+klik = ±50), `MOUSEACTION` (`LEFTCLICK` / `RIGHTCLICK` / `MIDDLECLICK` / `MOUSESCROLL`), `MEDIA`.
- **Czas i sterowanie (6):** `DELAY`, `DEFAULT_DELAY`, `DEFAULT_STRING_DELAY` (`40 ms`), `REPEAT`, `WAIT_FOR_BUTTON_PRESS`, `REM`.

</details>

<details>
<summary><strong>▸ Rozwiń ściągawkę skrótów klawiszowych Studio v4.0</strong></summary>

<br />

| Skrót | Działanie |
| :---: | :--- |
| <kbd>Ctrl</kbd> + <kbd>K</kbd> | Otwiera / zamyka **Paletę Komend** (wyszukiwanie bloków, makr, gier i akcji) |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | Cofnij ostatnią zmianę w edytorze (historia 60 kroków) |
| <kbd>Ctrl</kbd> + <kbd>Y</kbd> | Ponów cofniętą zmianę (lub <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd>) |
| <kbd>Enter</kbd> *(w Smart Paste)* | Natychmiast parsuje wpis i dodaje gotowy blok na koniec sekwencji |
| <kbd>Esc</kbd> | Zamyka aktywny modal, Paletę `Ctrl+K`, tryb pełnoekranowy Flippera lub zatrzymuje symulator |
| <kbd>M</kbd> *(podczas intro)* | Wycisza / włącza ścieżkę dźwiękową intro |

</details>

---

## Kinowe Intro (5 ujęć) i Silnik Audio

<details>
<summary><strong>▸ Rozwiń scenorys kinowego intro v4.0 (Letterbox 2.35:1) oraz architekturę audio DSP</strong></summary>

<br />

| Ujęcie | Czas | Scena wizualna i synchronizacja z Web Audio API |
| :---: | :---: | :--- |
| **01/05** | `0% – 18%` | **Cold Boot // Makro USB-C:** zbliżenie na lewy bok obudowy Flippera, wsunięcie wtyku USB-C z zatrzaskiem (`playUsbPlug`), rozbłysk styków i zapalenie diody LED. |
| **02/05** | `18% – 40%` | **Hardware Scan // LCD & Laser:** pełny model Flippera z 3D tiltem, zapłon ekranu LCD linią CRT, wiązka lasera skanująca obudowę i pasek realnej telemetrii hosta (OS, GPU, CPU/RAM, bateria, Web Serial). |
| **03/05** | `40% – 66%` | **Bus Hijack // CLI & FFT:** szeroki terminal taktyczny z pisaniem komend znak po znaku, rosnącą sumą `CRC` oraz 48-słupkowym analizatorem widma **FFT 60 FPS** reagującym na bas. |
| **04/05** | `66% – 86%` | **Architecture // Blueprint:** wektorowe składanie 3 kolumn Tactical Studio v4.0 z kalibracją progu `40 ms` w rytm narastającego werbla i podwójnego risera. |
| **05/05** | `86% – 100%` | **System Online // BRAAAM:** uderzenie kinowego 7-oscylatorowego **BRAAAM** (`D1 + D2 + A2 + D3 + F3` przez overdrive i sub-bass drop `128→24 Hz`), fala uderzeniowa, rozkodowanie tytułu i rozsunięcie pasów letterbox. |

**Silnik Audio (`badusb-audio.js` v3.1):** 100% proceduralna synteza Web Audio API (0 plików `.mp3`), domyślnie włączona z automatycznym odblokowaniem przy pierwszym geście, mroczna skala D-frygijska, przesterowany Reese sub-bass, limiter wyjściowy i taktyczne mikro-dźwięki edytora.

</details>

---

## Architektura systemu

Aplikacja składa się z **11 bezserwerowych modułów** ładowanych w ścisłej kolejności z poziomu `index.html`, bez zewnętrznego bundlera ani kroków budowania:

```mermaid
flowchart LR
  HTML["index.html + style.css (Tactical UI)"] --> AUDIO["badusb-audio.js (Web Audio + FFT)"]
  HTML --> INTRO["badusb-intro.js (5-Scene Cinematic)"]
  AUDIO --> INTRO
  HTML --> UI["badusb-ui.js (Główny Kontroler v4.0)"]

  UI --> DANE["badusb-dane.js (30 Bloków, Help, Szablony)"]
  UI --> SILNIK["badusb-silnik.js (Kompilator, Auto-Fix, Smart Paste, CRC)"]
  UI --> NARZ["badusb-narzedzia.js (Rich Tooltips, QR ISO 18004, #p=...)"]
  UI --> SERIAL["badusb-serial.js (Web Serial USB CLI + Bateria/SD)"]
  UI --> GRAFIKA["badusb-grafika.js (74+ SVG, Obudowa, Desk Mode)"]
  GRAFIKA <--> FLIPOS["badusb-flipper-os.js (Virtual OS v4.1 · 13 Apps · VFS)"]
  DANE --> SILNIK
  AUDIO --> UI
  AUDIO --> FLIPOS
```

| Kolejność | Plik | Eksport globalny | Rola w ekosystemie v4.0 |
| :---: | :--- | :--- | :--- |
| 1 | `index.html` | — | Szkielet Tactical UI, SEO (`WebApplication`, `FAQPage`), Desk Mode overlay, 6 modali (Sloty, USB, QR, CRC, `Ctrl+K`, Wizard). |
| 2 | `style.css` | — | Styl Tactical Hardware & Cyberpunk, narożniki kadrujące, Desk Mode, Auto-Fix, Timeline Bar, Zen Mode, Mobile UI, motywy jasne/ciemne. |
| 3 | `badusb-audio.js` | `window.BadUSBAudio` | Proceduralny silnik audio v3.1 — mroczna ścieżka synthwave/industrial, kinowy finał BRAAAM, analizator FFT 60 FPS i SFX. |
| 4 | `badusb-intro.js` | `window.BadUSBIntro` | Kinowe intro v4.0 w 5 oddzielnych ujęciach z pasami letterbox 2.35:1, makro USB-C, laser scanem, FFT i blueprintem. |
| 5 | `badusb-grafika.js` | `window.BadUSBGrafika` | Biblioteka 74+ wektorowych ikon SVG (0 emoji), obudowa Flippera z bezstratnym powiększeniem na pełny ekran, błyskiem IR i zrzutem PNG. |
| 6 | `badusb-dane.js` | `window.BadUSBDane` | Profile firmware, presety USB/BT, 30 bloków z pełnymi kartami opisowymi (`help`), makra OS oraz 9 szablonów. |
| 7 | `badusb-silnik.js` | `window.BadUSBSilnik` | Kompilator DuckyScript 1.0, zmienne `{{NAZWA}}`, Auto-Fix, Smart Paste, podpowiedzi, Profile czasowe, Wizard, Oś czasu, Własne Makra, CRC i symulator. |
| 8 | `badusb-narzedzia.js` | `window.BadUSBNarzedzia` | Silnik wyskakujących kart Rich Tooltips (hover + przytrzymanie 450 ms), lokalny generator QR (v1–v20, GF(256)) oraz Share URL (`#p=...`). |
| 9 | `badusb-flipper-os.js` | `window.BadUSBFlipperOS` | Interaktywny Virtual Flipper OS v4.1 (13 aplikacji, Tetris, Snake, Piezo Music, WiFi Marauder, GPIO I2C/UART, VFS `/ext`, PIN-Lock, Desk Mode). |
| 10 | `badusb-serial.js` | `window.BadUSBSerial` | Klient Web Serial API (USB CDC CLI) — `storage write_chunk`, odczyt/usuwanie w `/ext/badusb/`, `power info` i `storage info /ext`. |
| 11 | `badusb-ui.js` | — | Główny kontroler spinający wszystkie podsystemy, Desk Mode, `Ctrl+K`, Tryb PRO, Drag & Drop, Undo/Redo, Quick Flash i most `../motywy.js`. |

---

## Wgrywanie skryptów na Flipper Zero

> [!TIP]
> Przed połączeniem przez **Web Serial API** zamknij aplikację **qFlipper** — system operacyjny pozwala tylko jednej aplikacji naraz na wyłączny dostęp do portu szeregowego USB CDC.

1. **Bezpośrednio po kablu USB-C (Chrome, Edge, Opera, Brave):**
   - Podłącz Flipper Zero kablem USB-C i kliknij **Wgraj po USB** → **Połącz z Flipperem**.
   - Po połączeniu zobaczysz poziom baterii i wolne miejsce na karcie microSD, a w górnym pasku pojawi się przycisk **Quick Flash** do błyskawicznego nadpisywania skryptu w `/ext/badusb/`.
2. **Przez smartfon i aplikację mobilną Flipper (kod QR):**
   - Kliknij **QR & Link**, zeskanuj kod telefonem (projekt otworzy się automatycznie przez `#p=...`), pobierz plik `.txt` i prześlij go na Flippera przez Bluetooth w oficjalnej aplikacji mobilnej.
3. **Ręcznie na kartę microSD:**
   - Kliknij **Pobierz `.txt`** (lub **3× Multi-OS**) i skopiuj plik (kodowanie **UTF-8 bez BOM**, końce linii **LF `\n`**) do katalogu `/ext/badusb/`.

---

## Znak wodny i integralność CRC

> [!NOTE]
> Wszystkie linie metadanych zapisywane są jako standardowe komentarze `REM`, dzięki czemu **Flipper Zero całkowicie je ignoruje** podczas wykonywania skryptu.

Każdy wyeksportowany plik `.txt` (pobieranie, schowek, USB, Multi-OS) zawiera:
- czytelną sygnaturę `REM by Mecepy Studio | https://mecepy.github.io/BadUSB/` umieszczaną bezpiecznie **po** dyrektywach linii 1 (`ID` / `BT_ID` / `BLE_ID` / `DUCKY_LANG`),
- ukryty rekord Base64 na końcu pliku (`REM #MC-META:...`) z autorem, datą, godziną, strefą czasową, adresem URL, profilem firmware/OS oraz 32-bitową sumą kontrolną **FNV-1a CRC**.

Autentyczność i nienaruszalność dowolnego pliku `.txt` zweryfikujesz w oknie **Sprawdź CRC**.

---

> [!CAUTION]
> **Przeznaczenie narzędzia:** MECEPY BadUSB / BadKB Studio v4.0 powstało wyłącznie do celów edukacyjnych, automatyzacji powtarzalnych zadań administracyjnych oraz autoryzowanych testów bezpieczeństwa na **własnych urządzeniach**. Uruchamianie skryptów HID na cudzym sprzęcie bez wyraźnej zgody właściciela jest niezgodne z prawem.

---

<div align="center">

### Autorstwo i licencja

Projekt stworzony przez **Mecepy** (**by Mecepy Studio**) jako część ekosystemu [mecepy.github.io](https://mecepy.github.io/).

© 2026 **Mecepy** — Wszelkie prawa zastrzeżone. Zakaz kopiowania oraz wykorzystywania plików, grafik, silnika audio i treści w celach komercyjnych oraz marketingowych (szczegóły w pliku `LICENSE`).

<p>
  <a href="https://mecepy.github.io/">
    <img src="https://img.shields.io/badge/PORTFOLIO-mecepy.github.io-ff8200?style=for-the-badge&logo=googlechrome&logoColor=050608" alt="mecepy.github.io" />
  </a>
  <a href="https://www.youtube.com/@mecepy">
    <img src="https://img.shields.io/badge/YouTube-@mecepy-ef4444?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube @mecepy" />
  </a>
  <a href="https://www.instagram.com/cepi_mecepi/">
    <img src="https://img.shields.io/badge/Instagram-@cepi__mecepi-e1306c?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram @cepi_mecepi" />
  </a>
</p>

</div>
