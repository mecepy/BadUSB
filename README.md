<div align="center">

# MECEPY BadUSB / BadKB Studio v3.0

**Wizualny generator skryptów DuckyScript 1.0 dla Flipper Zero z wbudowanym Virtual Flipper OS, Web Serial API i proceduralnym silnikiem audio.**

<p>
  <a href="https://mecepy.github.io/BadUSB/">
    <img src="https://img.shields.io/badge/LIVE_STUDIO-v3.0-ff8200?style=for-the-badge&logo=githubpages&logoColor=white" alt="Wersja online v3.0" />
  </a>
  <img src="https://img.shields.io/badge/FLIPPER_ZERO-OFW_%7C_Momentum_%7C_Unleashed-111319?style=for-the-badge&labelColor=ff8200" alt="Wspierane firmware" />
  <img src="https://img.shields.io/badge/100%25_OFFLINE-HTML5_%7C_CSS3_%7C_Vanilla_JS-38bdf8?style=for-the-badge&labelColor=111319" alt="100% Offline" />
  <img src="https://img.shields.io/badge/USB_FLASH-Web_Serial_API-22c55e?style=for-the-badge&labelColor=111319" alt="Web Serial API" />
  <img src="https://img.shields.io/badge/BY-MECEPY_STUDIO-a855f7?style=for-the-badge&labelColor=111319" alt="by Mecepy Studio" />
</p>

<p>
  <a href="https://mecepy.github.io/BadUSB/"><strong>Uruchom Studio Online</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="#kluczowe-możliwości-v30">Możliwości v3.0</a>
  &nbsp;&bull;&nbsp;
  <a href="#virtual-flipper-os">Virtual Flipper OS</a>
  &nbsp;&bull;&nbsp;
  <a href="#architektura-projektu">Architektura</a>
  &nbsp;&bull;&nbsp;
  <a href="#jak-wgrać-skrypt-na-flipper-zero">Wgrywanie USB</a>
  &nbsp;&bull;&nbsp;
  <a href="#licencja-i-autorstwo">Licencja</a>
</p>

</div>

---

> **Zero backendu, zero frameworków, zero reklam.** Cały kompilator, symulator, lokalny generator kodów QR, weryfikator integralności CRC, silnik audio Web Audio API oraz klient USB działają w 100% lokalnie w Twojej przeglądarce — na komputerze i telefonie.

---

## Kluczowe możliwości (v3.0)

| Obszar | Co oferuje MECEPY BadUSB / BadKB Studio v3.0 |
| :--- | :--- |
| **3 profile firmware** | Pełne wsparcie dla **Oficjalnego Firmware (OFW)**, **Momentum (BadKB)** oraz **Unleashed (BadKB)** (wraz z dyrektywą `DUCKY_LANG`) oraz skalibrowanym na fizycznym sprzęcie bezpiecznym progiem **`40 ms`**. |
| **Tożsamość HID (Linia 1)** | Tryb domyślny, spoofing USB (`ID VID:PID Producent:Produkt`) oraz Bluetooth (`BT_ID` / `BLE_ID`) z walidacją HEX/MAC, losowaniem i presetami popularnych klawiatur (Logitech, Dell, Microsoft, Apple, Keychron, Cherry). |
| **30 bloków + Rich Tooltips** | **12 inteligentnych bloków (Smart Blocks)** automatycznie kompilowanych pod **Windows**, **macOS** i **Linux** oraz **18 bloków DuckyScript/BadKB**. Najechanie myszką na PC lub przytrzymanie palcem na telefonie (450 ms) otwiera pełną kartę pomocniczą z ikoną, zastosowaniem, przykładem kodu i wskazówkami. |
| **Zmienne `{{NAZWA}}` i tryb kompaktowy** | Globalne zmienne projektu podstawiane we wszystkich blokach naraz, zwijanie kafelków do jednowierszowych podsumowań, indywidualne opcje każdego kroku (`×1–99`, pauza przed/po, tempo pisania, tryb znaków PL, `REM`), Drag & Drop oraz historia **Undo / Redo (`Ctrl+Z` / `Ctrl+Y`)**. |
| **Inspektor klawiatury i audytor** | Wykrywanie konfliktów układów (**`en-US` / `pl-PL`**, **`de-DE` QWERTZ**, **`fr-FR` AZERTY**, **`en-GB`**), kontrola limitu 5 klawiszy `HOLD`, ochrona przed limitem 259 znaków okna `Win+R` oraz ostrzeżenia dla opóźnień poniżej `40 ms`. |
| **Zaawansowany symulator** | Prędkość **`0.5×` / `1×` / `2×`**, **Pauza**, tryb **Krok +1**, podgląd wciskanych klawiszy HID na żywo, wirtualny mini-pad kursora myszy oraz pełna obsługa **`WAIT_FOR_BUTTON_PRESS`** wznawianego przyciskiem `OK`. |
| **Web Serial API + Quick Flash** | Bezpośrednie wgrywanie po kablu USB-C do `/ext/badusb/` (binarnie przez `storage write_chunk`), **Quick Flash** jednym kliknięciem z górnego paska, zarządzanie plikami na SD oraz **telemetria baterii (`power info`) i karty microSD (`storage info /ext`)**. |
| **QR, Share URL i Multi-OS** | Lokalny koder **QR (ISO/IEC 18004, v1–v20, 100% offline)** z eksportem `.png`, pakowanie całego projektu do jednego linku **`#p=...`** (`deflate-raw` + Base64URL) oraz jednoczesny eksport **3 wariantów Multi-OS** (`_windows.txt`, `_macos.txt`, `_linux.txt`). |
| **Znak wodny i Weryfikator CRC** | Eksportowane skrypty zawierają czytelną sygnaturę `REM by Mecepy Studio` oraz ukryty rekord Base64 (`REM #MC-META:...`) z datą, godziną, strefą czasową, URL i 32-bitową sumą **FNV-1a CRC** (weryfikowalną wbudowanym dekoderem **Sprawdź CRC**). |
| **Dark Cyberpunk Audio & Intro** | Proceduralny silnik **Web Audio API** (domyślnie włączony, 0 plików `.mp3`) z mroczną ścieżką synthwave/industrial w skali D-frygijskiej, kinowym finałem **BRAAAM**, analizatorem widma **FFT 60 FPS**, efektem 3D tilt obudowy oraz dyskretnymi mikro-dźwiękami UI. |
| **Mobile App UI + 208 Motywów** | Dedykowana dolna nawigacja mobilna (`Narzędzia` / `Edytor` / `Flipper & Kod`) oraz pełna synchronizacja z ponad 208 motywami sezonowymi ze strony głównej (`../motywy.js`). |

---

## Virtual Flipper OS

Model **Flipper Zero** na stronie (`880×390` SVG HiDPI + ekran LCD `512×256 × DPR`) jest w pełni interaktywny — możesz klikać myszką lub dotykać palcem wszystkie 6 fizycznych przycisków obudowy (**`UP`**, **`DOWN`**, **`LEFT`**, **`RIGHT`**, **`OK`**, **`BACK`**).

### Sterowanie na Pulpicie

| Przycisk | Akcja w Virtual Flipper OS |
| :---: | :--- |
| **`OK`** | Otwiera **Menu Główne** (12 aplikacji) / zatwierdza wybór / wznawia `WAIT_FOR_BUTTON_PRESS` |
| **`PRAWO`** | Otwiera **Paszport (`Mecepy_FZ`)** z poziomami i paskiem **XP** (rośnie za budowanie i testowanie skryptów) |
| **`DÓŁ`** | Otwiera przeglądarkę **`/ext/badusb/`** (bieżący projekt, zapisane sloty oraz pliki z fizycznej karty SD po USB) |
| **`LEWO`** | Otwiera **Szybkie akcje** (start symulacji, przełącznik USB/BT, wyciszenie audio, blokada) |
| **`GÓRA`** | Włącza **Blokadę ekranu** (odblokowanie: 3× `BACK` lub przytrzymanie `BACK`) |
| **`BACK`** | Powrót do poprzedniego ekranu / **przytrzymanie `BACK`** — natychmiastowy powrót na Pulpit |

### Dostępne aplikacje na ekranie LCD

- **BadKB / BadUSB (spięte z edytorem):** podgląd bieżącego skryptu i uruchamianie realnej symulacji przyciskiem `OK`.
- **Sub-GHz:** żywy analizator częstotliwości RSSI, nasłuch i podgląd RAW na pasmach `315 / 433.92 / 868.35 MHz`.
- **NFC (13.56 MHz) & RFID (125 kHz):** animacja skanowania, generowanie odczytów `MIFARE / EM4100` oraz tryb `Emulate`.
- **Infrared Remote:** uniwersalny pilot (`TV / Audio / Projektor`) uruchamiający **fizyczny czerwony błysk** w okienku IR po lewej stronie obudowy.
- **GPIO & LED:** sterowanie stanami logicznymi pinów `3V3 / 5V / PA7 / PA6 / PA4 / PB3` oraz zmianą koloru diody RGB na obudowie.
- **iButton & U2F:** symulator kluczy Dallas 1-Wire oraz potwierdzania sprzętowego tokena FIDO U2F.
- **Apps: Snake:** w pełni grywalny pikselowy Wąż sterowany D-Padem z zapisem rekordu i zdobywaniem punktów XP.
- **Settings & About:** zmiana podświetlenia LCD (`Amber Classic`, `Matrix Green`, `Cyber Ice`, `Dark Inverted`), przełącznik siatki STN, zmiana firmware i audio.

---

## Katalog 30 bloków akcji

<details>
<summary><strong>Rozwiń pełną listę 12 Smart Blocks i 18 bloków DuckyScript / BadKB</strong></summary>

### Inteligentne narzędzia (12 Smart Blocks — Windows / macOS / Linux)
1. **`RUN APP`** — uruchamianie programu lub ścieżki `.exe` z argumentami i opcją Administratora (UAC / `sudo`).
2. **`FOLDER`** — otwieranie wskazanego katalogu w Eksploratorze / Finderze / `xdg-open`.
3. **`OPEN URL`** — otwieranie adresu WWW w domyślnej lub wskazanej przeglądarce (z trybem Incognito).
4. **`CONSOLE`** — wykonywanie poleceń PowerShell / CMD / Windows Terminal / Terminal (z ochroną limitu 259 znaków `Win+R`).
5. **`WRITE FILE`** — zapis wieloliniowego pliku UTF-8 na dysk i opcjonalne jego otwarcie.
6. **`CLIPBOARD`** — ładowanie długiego tekstu do schowka systemowego i natychmiastowe wklejenie (`Ctrl+V` / `Cmd+V`).
7. **`POPUP`** — systemowe okno komunikatu z własnym tytułem, treścią i ikoną (`info` / `warn` / `error`).
8. **`DOWNLOAD`** — pobieranie pliku z adresu HTTP/HTTPS (`Invoke-WebRequest` / `curl`).
9. **`SYSTEM`** — blokada ekranu, pokazanie pulpitu, zrzut ekranu, regulacja głośności, Menedżer zadań, uśpienie.
10. **`WINDOW`** — zamykanie, maksymalizacja, minimalizacja, przypinanie do krawędzi, `Alt+Tab`, karty przeglądarki, pełny ekran.
11. **`AUTO-FILL`** — automatyczne wypełnianie dwóch pól rozdzielonych `TAB` i zatwierdzonych `ENTER`.
12. **`DIAGNOSTICS`** — szybki raport komputera (system, sieć, dyski, TOP 10 procesów) z opcją zapisu `raport_pc.txt` na Pulpit.

### Bloki podstawowe, HID i sterowanie (18 bloków)
- **Tekst i klawiatura (9):** `STRINGLN`, `STRING`, `STRING_DELAY` (domyślnie `40 ms`), `HOTKEY`, `ENTER`, `HOLD / RELEASE`, `ALTCHAR`, `GLOBE`, `SYSRQ`.
- **Mysz i multimedia (3):** `MOUSEMOVE` (z padem kierunkowym X/Y), `MOUSEACTION` (`LEFTCLICK` / `RIGHTCLICK` / `MIDDLECLICK` / `MOUSESCROLL`), `MEDIA`.
- **Czas i sterowanie (6):** `DELAY`, `DEFAULT_DELAY`, `DEFAULT_STRING_DELAY` (`40 ms`), `REPEAT`, `WAIT_FOR_BUTTON_PRESS`, `REM`.

</details>

---

## Architektura projektu

Moduły ładowane są w ścisłej kolejności z poziomu `index.html`, bez zewnętrznego bundlera:

| Kolejność | Plik | Rola w ekosystemie v3.0 |
| :---: | :--- | :--- |
| 1 | `index.html` | Szkielet aplikacji, dane strukturalne SEO (`WebApplication`, `FAQPage`, `Person`), 3 kolumny robocze, nawigacja mobilna i 4 modale (Sloty, USB, QR, CRC). |
| 2 | `style.css` | Kompletne style interfejsu v3.0, wyskakujących kart Rich Tooltips, trybu kompaktowego, zmiennych, Virtual Flipper OS, trybu mobilnego i motywów jasnych/ciemnych. |
| 3 | `badusb-audio.js` | Proceduralny silnik audio Web Audio API (v3.1) — ciemna muzyka cyberpunk, kinowy finał BRAAAM, analizator FFT 60 FPS i taktyczne mikro-dźwięki UI. |
| 4 | `badusb-intro.js` | Kinowa animacja startowa v3.0 (`8.4–13.8 s`), żywe widmo FFT, 3D tilt obudowy, laser skanujący, typewriter CLI, Live FPS i telemetria hosta. |
| 5 | `badusb-grafika.js` | Biblioteka 68+ wektorowych ikon SVG (0 emoji) oraz interaktywna obudowa Flipper Zero (klikalny D-Pad, `OK`, `BACK`, błysk IR, dioda LED). |
| 6 | `badusb-dane.js` | Profile firmware, presety USB/BT, 30 bloków z pełnymi kartami opisowymi (`help`), makra OS oraz 9 szablonów (w tym szablon ze zmiennymi `{{VAR}}`). |
| 7 | `badusb-silnik.js` | Kompilator DuckyScript 1.0, zmienne `{{NAZWA}}`, inspektor układu klawiatury, audytor `40 ms`, weryfikator CRC, eksport Multi-OS i zaawansowany symulator. |
| 8 | `badusb-narzedzia.js` | Silnik kart opisowych Rich Tooltips (hover + long-press), lokalny generator kodów QR (ISO 18004, GF(256)) oraz koder/dekoder Share URL (`#p=...`). |
| 9 | `badusb-flipper-os.js` | Interaktywny Virtual Flipper OS (12 aplikacji, Pulpit z delfinem, Paszport XP, spięty BadKB, Sub-GHz, NFC/RFID, IR, GPIO, Snake). |
| 10 | `badusb-serial.js` | Klient Web Serial API (USB CDC CLI) — `storage write_chunk`, odczyt/usuwanie plików w `/ext/badusb/`, `power info` (bateria) i `storage info /ext` (microSD). |
| 11 | `badusb-ui.js` | Główny kontroler interfejsu spinający wszystkie moduły, Drag & Drop, Undo/Redo, Quick Flash, QR, CRC, tryb mobilny i most motywów MECEPY. |

---

## Jak wgrać skrypt na Flipper Zero

1. **Bezpośrednio po kablu USB-C (Chrome, Edge, Opera, Brave):**
   - Zamknij aplikację **qFlipper** (aby zwolnić port szeregowy COM/CDC).
   - Podłącz Flipper Zero kablem USB-C i kliknij **Wgraj po USB** → **Połącz z Flipperem**.
   - Po połączeniu zobaczysz stan baterii i karty microSD oraz zyskasz przycisk **Quick Flash** na górnym pasku do wgrywania kolejnych wersji jednym kliknięciem.
2. **Przez telefon i aplikację mobilną Flipper (kod QR):**
   - Kliknij **QR & Link**, zeskanuj kod telefonem i pobierz gotowy plik `.txt` bezpośrednio na smartfon, a następnie prześlij go na Flippera przez Bluetooth w oficjalnej aplikacji mobilnej.
3. **Ręcznie na kartę microSD:**
   - Kliknij **Pobierz `.txt`** (lub **3× Multi-OS**) i skopiuj plik (kodowanie **UTF-8 bez BOM**, końce linii **LF `\n`**) do katalogu `/ext/badusb/`.

---

## Znak wodny i weryfikacja integralności (CRC)

Każdy wyeksportowany plik `.txt` (pobieranie, schowek, wgrywanie po USB, Multi-OS) otrzymuje:
- czytelną sygnaturę `REM by Mecepy Studio | https://mecepy.github.io/BadUSB/` wstawianą **po** obowiązkowych dyrektywach linii 1 (`ID` / `BT_ID` / `BLE_ID` / `DUCKY_LANG`),
- ukryty rekord Base64 na końcu pliku (`REM #MC-META:...`) zawierający autora, datę, godzinę, strefę czasową, adres URL, profil firmware/OS oraz 32-bitową sumę kontrolną **FNV-1a CRC**.

Obie linie są standardowymi komentarzami `REM` całkowicie ignorowanymi przez Flipper Zero. Integralność dowolnego pliku sprawdzisz w oknie **Sprawdź CRC** (w panelu eksportu lub w menu ustawień).

---

## Licencja i autorstwo

<div align="center">

Projekt stworzony przez **Mecepy** (**by Mecepy Studio**) jako część ekosystemu [mecepy.github.io](https://mecepy.github.io/).

Narzędzie przeznaczone wyłącznie do celów edukacyjnych, automatyzacji pracy oraz autoryzowanych testów na własnych urządzeniach.

© 2026 **Mecepy** — Wszelkie prawa zastrzeżone (szczegóły w pliku `LICENSE`).

<p>
  <a href="https://mecepy.github.io/">
    <img src="https://img.shields.io/badge/PORTFOLIO-mecepy.github.io-ff8200?style=flat-square" alt="mecepy.github.io" />
  </a>
  <a href="https://www.youtube.com/@mecepy">
    <img src="https://img.shields.io/badge/YouTube-@mecepy-ef4444?style=flat-square&logo=youtube&logoColor=white" alt="YouTube @mecepy" />
  </a>
  <a href="https://www.instagram.com/cepi_mecepi/">
    <img src="https://img.shields.io/badge/Instagram-@cepi__mecepi-e1306c?style=flat-square&logo=instagram&logoColor=white" alt="Instagram" />
  </a>
</p>

</div>
