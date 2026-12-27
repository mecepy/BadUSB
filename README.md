# MECEPY BadUSB / BadKB Studio

Wizualny generator skryptów **BadUSB / BadKB** (rozszerzony **DuckyScript 1.0**) dla urządzenia **Flipper Zero**, działający w 100% po stronie przeglądarki (czysty HTML5, CSS3 i Vanilla JavaScript — bez serwera i bez reklam).

**Wersja online:** [https://mecepy.github.io/BadUSB/](https://mecepy.github.io/BadUSB/)  
**Autor:** Mecepy ([https://mecepy.github.io/](https://mecepy.github.io/))

## Główne możliwości
- **Profile firmware Flipper Zero:** Oficjalny (**OFW**), **Momentum (BadKB)** oraz **Unleashed (BadKB)** (z obsługą `DUCKY_LANG`).
- **Tożsamość HID (zawsze w linii 1):** tryb domyślny, wymuszenie USB (`ID VID:PID Producent:Produkt`) oraz Bluetooth (`BT_ID` / `BLE_ID`) z walidacją formatów HEX/MAC, losowaniem i realistycznymi presetami urządzeń.
- **18 typów bloków akcji:** `DELAY`, `DEFAULT_DELAY`, `DEFAULT_STRING_DELAY`, `STRING`, `STRINGLN`, `STRING_DELAY`, skróty `CTRL/ALT/SHIFT/GUI`, `ENTER`, `MEDIA`, `MOUSEMOVE` (z padem kierunkowym), `LEFTCLICK/RIGHTCLICK/MIDDLECLICK/MOUSESCROLL`, `HOLD/RELEASE` (z kontrolą limitu 5 klawiszy), `REPEAT`, `WAIT_FOR_BUTTON_PRESS`, `ALTCHAR`, `GLOBE`, `SYSRQ` oraz `REM`.
- **Polskie znaki:** przełącznik `ASCII` (transliteracja bezpieczna dla `en-US`) / `ALTSTRING` (Windows) / `UTF-8` (dla układu `pl-PL`).
- **Interaktywna wizualizacja Flipper Zero (HiDPI):** wektorowa obudowa, ekran LCD z podglądem na żywo, dioda LED stanu oraz wbudowany symulator krok po kroku (uruchamiany także przyciskiem OK na obudowie).
- **Audytor błędów, import i eksport:** kolorowanie składni, ostrzeganie o brakujących `DELAY` i niezamkniętych `HOLD`, import gotowych plików `.txt` i `.json`, zapis slotów w przeglądarce oraz eksport `.txt` w kodowaniu **UTF-8 bez BOM (LF `\n`)** do katalogu `/ext/badusb/`.
- **Integracja z MECEPY:** pełna synchronizacja z ponad 208 motywami ze strony głównej (`../motywy.js`).

## Licencja
Szczegóły w pliku `LICENSE` (© 2026 Mecepy — Wszelkie prawa zastrzeżone). Narzędzie przeznaczone wyłącznie do edukacji, automatyzacji oraz testowania własnych urządzeń.
