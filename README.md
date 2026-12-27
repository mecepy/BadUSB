# MECEPY BadUSB / BadKB Studio v2.1

Wizualny, w pełni lokalny generator skryptów **BadUSB / BadKB** (rozszerzony **DuckyScript 1.0**) dla urządzenia **Flipper Zero**, zbudowany w czystym HTML5, CSS3 i Vanilla JavaScript — bez backendu, bez frameworków i bez reklam.

**Wersja online:** [https://mecepy.github.io/BadUSB/](https://mecepy.github.io/BadUSB/)  
**Strona główna projektu:** [https://mecepy.github.io/](https://mecepy.github.io/)  
**Autor:** Mecepy

---

## Najważniejsze funkcje (v2.1)

- **Obsługa 3 systemów Flipper Zero:** Oficjalny (**OFW**), **Momentum (BadKB)** oraz **Unleashed (BadKB)** (z obsługą dyrektywy `DUCKY_LANG`).
- **Tożsamość HID zawsze w 1. linii pliku:** tryb domyślny, wymuszenie USB (`ID VID:PID Producent:Produkt`) oraz Bluetooth (`BT_ID` / `BLE_ID`) z walidacją formatów HEX/MAC, losowaniem oraz presetami popularnych klawiatur.
- **30 typów bloków w 4 kategoriach:**
  - **12 inteligentnych bloków (Smart Blocks):** *Uruchom program*, *Otwórz folder*, *Otwórz stronę WWW*, *Polecenie konsoli*, *Utwórz plik*, *Schowek + Wklej*, *Okno komunikatu (Popup)*, *Pobierz plik z sieci*, *Akcja systemu*, *Steruj oknem*, *Auto-formularz* oraz *Diagnostyka PC / Sieci* — automatycznie kompilowane pod **Windows**, **macOS** lub **Linux** (wraz z ochroną przed limitem 259 znaków okna `Win+R`).
  - **18 bloków podstawowych i HID:** `DELAY`, `DEFAULT_DELAY`, `DEFAULT_STRING_DELAY`, `STRING`, `STRINGLN`, `STRING_DELAY`, skróty `CTRL/ALT/SHIFT/GUI`, `ENTER`, `MEDIA`, `MOUSEMOVE` (z padem kierunkowym), `LEFTCLICK/RIGHTCLICK/MIDDLECLICK/MOUSESCROLL`, `HOLD/RELEASE`, `REPEAT`, `WAIT_FOR_BUTTON_PRESS`, `ALTCHAR`, `GLOBE`, `SYSRQ` oraz `REM`.
- **Indywidualne ustawienia każdego kafelka:** powtarzanie pojedynczego kroku (`×1–99`), opóźnienie przed i po kroku (`ms`), własne tempo pisania (`STRING_DELAY`), nadpisanie trybu polskich znaków oraz komentarz `REM` nad blokiem.
- **Bezpośrednie wgrywanie po kablu USB (Web Serial API):** łączenie z Flipper Zero w przeglądarkach Chromium (Chrome, Edge, Opera, Brave), zapisywanie skryptów bezpośrednio do `/ext/badusb/` przez `storage write_chunk`, podgląd listy plików na karcie SD, wczytywanie skryptów z Flippera do edytora oraz usuwanie plików z SD.
- **Obsługa polskich znaków:** przełącznik `ASCII` (transliteracja bezpieczna dla `en-US`), `ALTSTRING` (Windows) oraz `UTF-8` (dla układu `pl-PL`).
- **Interaktywna wizualizacja Flipper Zero (HiDPI) i symulator:** wektorowa obudowa (`880×390`), ekran LCD `512×256 × DPR` z podglądem na żywo, dioda LED stanu, schemat połączenia oraz symulator krok po kroku uruchamiany także przyciskiem **OK** na obudowie.
- **Audytor błędów, zapisy i import/eksport:** kolorowanie składni, kontrola sprzętowego limitu 5 klawiszy `HOLD`, ostrzeganie o brakujących `DELAY`, historia **Undo/Redo (`Ctrl+Z` / `Ctrl+Y`)**, Drag & Drop, sloty projektów w `localStorage`, import `.txt` / `.json` oraz eksport czystego pliku `.txt` (**UTF-8 bez BOM, końce linii LF `\n`**).
- **Kinowa animacja startowa (`badusb-intro.js` v2.1):** losowy czas trwania (`8.2–13.4 s`, możliwość pominięcia przez `ESC` / `Spacja`), tło HEX 60 FPS, oscyloskop sygnału HID/RF, realny odczyt telemetrii urządzenia (OS, przeglądarka, rozdzielczość, DPR, CPU, RAM, GPU, bateria, status Web Serial API) oraz 5-fazowy ekran LCD Flippera.
- **Pełny tryb mobilny i motywy MECEPY:** aplikacyjny dolny pasek zakładek na telefonie (`Narzędzia` / `Edytor` / `Flipper & Kod`) oraz pełna synchronizacja z ponad 208 motywami ze strony głównej (`../motywy.js`).

---

## Struktura repozytorium

| Plik | Rola |
| :--- | :--- |
| `index.html` | Szkielet aplikacji, metadane SEO (`WebApplication`, `FAQPage`, `Person`), struktura 3 kolumn, nawigacja mobilna i modale (Sloty + USB). |
| `style.css` | Style interfejsu v2.0, tryb mobilny, panele ustawień kafelków, modal USB oraz wsparcie dla motywów jasnych i ciemnych MECEPY. |
| `badusb-intro.js` | Samodzielna animacja startowa v2.1 z telemetrią urządzenia, oscyloskopem i 5-fazowym LCD Flippera. |
| `badusb-grafika.js` | Biblioteka 55+ ikon SVG (zero emoji) oraz interaktywny model Flipper Zero HiDPI. |
| `badusb-dane.js` | Profile firmware, presety USB/BT, 12 Smart Blocks, 18 bloków podstawowych, makra (Win/macOS/Linux) i 8 pełnych szablonów. |
| `badusb-silnik.js` | Kompilator DuckyScript 1.0, obsługa ustawień kafelków, audytor błędów, symulator, import `.txt`/`.json` i eksport UTF-8 LF. |
| `badusb-serial.js` | Klient **Web Serial API** (USB CDC CLI) do wgrywania, odczytu i usuwania plików w `/ext/badusb/`. |
| `badusb-ui.js` | Kontroler interfejsu, Drag & Drop, Undo/Redo, obsługa trybu mobilnego, slotów, USB i mostu motywów. |
| `LICENSE` | Licencja projektu (All Rights Reserved — Mecepy 2026). |
| `robots.txt`, `sitemap.xml` | Konfiguracja indeksowania dla Google Search Console. |

---

## Jak wgrać skrypt na Flipper Zero

1. **Przez kabel USB w przeglądarce (Chrome / Edge / Opera / Brave):** zamknij qFlipper (aby zwolnić port COM), podłącz Flipper Zero kablem USB-C, kliknij **Wgraj po USB**, wybierz urządzenie i kliknij **Wgraj ... do /ext/badusb/**.
2. **Ręcznie (dowolna przeglądarka / telefon):** kliknij **Pobierz `.txt`** i skopiuj plik na kartę microSD do katalogu `/ext/badusb/` przez qFlipper, aplikację mobilną Flipper lub czytnik kart.

---

## Licencja i zastrzeżenie

© 2026 **Mecepy** — Wszelkie prawa zastrzeżone. Szczegóły w pliku `LICENSE`.  
Narzędzie przeznaczone wyłącznie do celów edukacyjnych, automatyzacji oraz autoryzowanych testów na własnych urządzeniach.
