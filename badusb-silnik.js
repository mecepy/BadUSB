/* ==========================================================================
   MECEPY BadUSB / BadKB Studio — Silnik Kompilacji, Audytu, Symulacji i I/O
   Plik: badusb-silnik.js (Etap 4/5 — DuckyScript 1.0 + Flipper Zero BadKB)
   Wymaga: window.BadUSBDane (badusb-dane.js)
   Autor: Mecepy (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBSilnik
   ========================================================================== */
(function () {
  'use strict';

  const SLOTS_KEY = 'mecepy_badusb_slots_v1';
  const PROJECT_SIG = 'MECEPY_BADUSB_PROJECT_V1';

  const RE_VID_PID = /^[0-9A-Fa-f]{4}:[0-9A-Fa-f]{4}$/;
  const RE_MAC = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
  const RE_PL = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;

  function D() { return window.BadUSBDane; }

  // =========================================================================
  // 1. WALIDACJA, SANITYZACJA I GENERATORY LOSOWE
  // =========================================================================
  function isValidVidPid(val) {
    return RE_VID_PID.test(String(val || '').trim());
  }

  function isValidMac(val) {
    return RE_MAC.test(String(val || '').trim());
  }

  function randomHexByte() {
    return Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0');
  }

  function randomVidPid() {
    return `${randomHexByte()}${randomHexByte()}:${randomHexByte()}${randomHexByte()}`;
  }

  function randomMac() {
    // Unicast + Locally Administered Address (bit 0 = 0, bit 1 = 1) — zgodny ze specyfikacją BLE/BT
    const first = ((Math.floor(Math.random() * 256) & 0xFC) | 0x02).toString(16).toUpperCase().padStart(2, '0');
    return [first, randomHexByte(), randomHexByte(), randomHexByte(), randomHexByte(), randomHexByte()].join(':');
  }

  function sanitizeFilename(name) {
    const clean = String(name || 'payload')
      .trim()
      .replace(/\.txt$/i, '')
      .replace(/[^a-zA-Z0-9_\-.]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '');
    return clean || 'payload';
  }

  function transliteratePolish(str) {
    const map = D() ? D().PL_TO_ASCII : {};
    return String(str == null ? '' : str).replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (ch) => map[ch] || ch);
  }

  function hasPolishChars(str) {
    return RE_PL.test(String(str == null ? '' : str));
  }

  function clampInt(val, min, max, fallback = 0) {
    const n = parseInt(val, 10);
    if (!Number.isFinite(n)) return fallback;
    return n < min ? min : (n > max ? max : n);
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatHotkeyLine(mods, key) {
    const order = ['CTRL', 'ALT', 'SHIFT', 'GUI'];
    const active = order.filter((m) => Array.isArray(mods) && mods.includes(m));
    const cleanKey = String(key || '').trim();
    if (active.length === 0) return cleanKey || 'ENTER';
    const modToken = active.join('-');
    return cleanKey ? `${modToken} ${cleanKey}` : modToken;
  }

  function isWindowOpeningHotkey(step) {
    if (!step || step.type !== 'HOTKEY') return false;
    const mods = Array.isArray(step.mods) ? step.mods : [];
    const k = String(step.key || '').trim().toUpperCase();
    // Win+R, Cmd+Space, Ctrl+Alt+T, Alt+F2, Ctrl+Shift+Enter (UAC)
    if (mods.includes('GUI') && (k === 'R' || k === 'SPACE')) return true;
    if (mods.includes('CTRL') && mods.includes('ALT') && k === 'T') return true;
    if (mods.includes('ALT') && k === 'F2') return true;
    if (mods.includes('CTRL') && mods.includes('SHIFT') && k === 'ENTER') return true;
    return false;
  }

  function isStepSupportedByFw(step, fwId) {
    const dane = D();
    if (!dane) return true;
    const fw = dane.FIRMWARES[fwId] || dane.FIRMWARES.momentum;
    if (step.type === 'STRING_DELAY' && !fw.stringDelay) return false;
    if ((step.type === 'MOUSEMOVE' || step.type === 'MOUSEACTION') && !fw.mouse) return false;
    return true;
  }

  // =========================================================================
  // 2. KOMPILATOR DUCKYSCRIPT 1.0 + AUDYTOR BŁĘDÓW I OSTRZEŻEŃ
  // =========================================================================
  function compileScript(state) {
    const dane = D();
    const fw = (dane && dane.FIRMWARES[state.firmware]) || {
      id: 'momentum', name: 'Momentum (BadKB)', bt: true, stringDelay: true, mouse: true, duckyLang: false, maxHoldKeys: 5
    };
    const h = state.header || {};

    const lines = [];
    const simTimeline = [];
    const errors = [];
    const warnings = [];
    const stepWarnings = Object.create(null);

    const addStepWarn = (stepId, msg) => {
      if (!stepWarnings[stepId]) stepWarnings[stepId] = [];
      if (!stepWarnings[stepId].includes(msg)) stepWarnings[stepId].push(msg);
    };

    const pushLine = (text) => {
      lines.push(text);
    };

    // --- A. NAGŁÓWEK (LINIA 1 — KRYTYCZNE DLA PARSERA FLIPPER ZERO) ---
    let deviceLabel = 'Default Flipper HID';

    if (h.mode === 'usb') {
      const vp = String(h.vidPid || '').trim().toUpperCase();
      const desc = String(h.usbDesc || '').trim();
      if (!isValidVidPid(vp)) {
        errors.push('Nagłówek USB: niepoprawny format VID:PID (wymagane 4 znaki HEX : 4 znaki HEX, np. 046D:C31C).');
      }
      if (desc && !desc.includes(':')) {
        warnings.push('Nagłówek USB: zalecany format opisu to Producent:Produkt (z dwukropkiem, np. Logitech:USB Keyboard).');
      }
      const line = desc ? `ID ${vp || '046D:C31C'} ${desc}` : `ID ${vp || '046D:C31C'}`;
      pushLine(line);
      deviceLabel = desc ? desc.split(':').pop() : (vp || 'USB HID');
    } else if (h.mode === 'bt') {
      if (!fw.bt) {
        errors.push(`Tryb Bluetooth (${h.btCmd || 'BT_ID'}) nie jest obsługiwany przez ${fw.name}.`);
      }
      const mac = String(h.mac || '').trim().toUpperCase();
      const name = String(h.btName || '').trim();
      const cmd = h.btCmd === 'BLE_ID' ? 'BLE_ID' : 'BT_ID';

      if (!isValidMac(mac)) {
        errors.push('Nagłówek Bluetooth: niepoprawny adres MAC (wymagane 6 par HEX, np. D4:6A:6A:12:34:56).');
      }
      if (!name) {
        warnings.push('Nagłówek Bluetooth: podaj nazwę urządzenia (np. Logitech MX Keys), aby łatwiej rozpoznać Flippera przy parowaniu.');
      }
      const line = name ? `${cmd} ${mac || 'D4:6A:6A:12:34:56'} ${name}` : `${cmd} ${mac || 'D4:6A:6A:12:34:56'}`;
      pushLine(line);
      deviceLabel = name || mac || 'BT HID';
    }

    // Dyrektywa DUCKY_LANG (wyłącznie Unleashed)
    if (fw.duckyLang && h.duckyLang) {
      pushLine(`DUCKY_LANG ${h.duckyLang}`);
    }

    // Globalny DEFAULT_DELAY
    let curDefDelay = 0;
    const globalDefDelay = clampInt(h.defaultDelay, 0, 10000, 0);
    if (globalDefDelay > 0) {
      curDefDelay = globalDefDelay;
      pushLine(`DEFAULT_DELAY ${globalDefDelay}`);
    }

    // Startowy DELAY po podłączeniu HID
    let totalMs = 0;
    const initDelay = clampInt(h.initDelay, 0, 30000, 0);
    if (initDelay > 0) {
      pushLine(`DELAY ${initDelay}`);
      totalMs += initDelay;
      simTimeline.push({
        stepId: null,
        stepIndex: 0,
        line: `DELAY ${initDelay}`,
        delayMs: initDelay,
        simText: `[Inicjalizacja HID: ${initDelay} ms]\n`
      });
    }

    // --- B. KOMPILACJA I AUDYT KROKÓW ---
    let curCharDelay = 16; // domyślne ~16 ms/znak na Flipperze
    let lastExecMs = 0;
    let lastExecStep = null;
    let firstActionChecked = false;
    let hasWaitButton = false;
    let rawPolishDetected = false;
    let heldKeys = new Set();
    let maxHeldReached = 0;
    let holdOverflowFlag = false;

    const steps = Array.isArray(state.steps) ? state.steps : [];

    steps.forEach((step, idx) => {
      const enabled = step.enabled !== false;
      const stepLines = [];
      let stepMs = 0;
      let simText = '';
      let isWait = false;

      if (enabled && !isStepSupportedByFw(step, state.firmware)) {
        const msg = `Krok #${idx + 1} (${step.type}) nie jest wspierany przez ${fw.name}.`;
        warnings.push(msg);
        addStepWarn(step.id, msg);
      }

      // Sprawdź, czy na początku skryptu jest opóźnienie przed pierwszą akcją HID
      if (enabled && !firstActionChecked && step.type !== 'REM' && step.type !== 'DEFAULT_DELAY' && step.type !== 'DEFAULT_STRING_DELAY') {
        firstActionChecked = true;
        if (initDelay === 0 && step.type !== 'DELAY' && step.type !== 'WAIT_FOR_BUTTON_PRESS') {
          warnings.push('Brak początkowego DELAY przed pierwszą akcją — zalecane 500–1000 ms, aby komputer zdążył rozpoznać klawiaturę USB/BT.');
        }
      }

      // Sprawdź, czy po skrócie otwierającym okno nastąpiło od razu wpisywanie tekstu bez DELAY
      if (
        enabled &&
        lastExecStep &&
        isWindowOpeningHotkey(lastExecStep) &&
        (step.type === 'STRING' || step.type === 'STRINGLN' || step.type === 'STRING_DELAY' || step.type === 'ENTER')
      ) {
        const msg = `Krok #${idx + 1}: brak DELAY po skrócie otwierającym okno — komputer może nie zdążyć otworzyć okna przed wpisywaniem.`;
        warnings.push(msg);
        addStepWarn(step.id, 'Dodaj krok DELAY (400–800 ms) nad tym blokiem.');
      }

      const emitStringBlock = (rawText, withEnter, oneShotCharDelay = 0) => {
        const textVal = String(rawText == null ? '' : rawText);
        if (!textVal.length) {
          addStepWarn(step.id, 'Puste pole tekstowe — nic nie zostanie wpisane.');
        }
        const parts = textVal.split(/\r?\n/);
        const charMs = oneShotCharDelay > 0 ? oneShotCharDelay : curCharDelay;

        parts.forEach((part, pIdx) => {
          const isLast = pIdx === parts.length - 1;
          const needEnter = withEnter || !isLast;

          if (state.plMode === 'ascii') {
            const ascii = transliteratePolish(part);
            if (oneShotCharDelay > 0) stepLines.push(`STRING_DELAY ${oneShotCharDelay}`);
            stepLines.push(`${needEnter ? 'STRINGLN' : 'STRING'} ${ascii}`);
            simText += ascii + (needEnter ? '\n' : '');
            stepMs += ascii.length * charMs + curDefDelay;
          } else if (state.plMode === 'altstring') {
            if (oneShotCharDelay > 0) stepLines.push(`STRING_DELAY ${oneShotCharDelay}`);
            stepLines.push(`ALTSTRING ${part}`);
            simText += part;
            stepMs += part.length * Math.max(charMs, 32) + curDefDelay;
            if (needEnter) {
              stepLines.push('ENTER');
              simText += '\n';
              stepMs += 30 + curDefDelay;
            }
          } else {
            if (hasPolishChars(part)) rawPolishDetected = true;
            if (oneShotCharDelay > 0) stepLines.push(`STRING_DELAY ${oneShotCharDelay}`);
            stepLines.push(`${needEnter ? 'STRINGLN' : 'STRING'} ${part}`);
            simText += part + (needEnter ? '\n' : '');
            stepMs += part.length * charMs + curDefDelay;
          }
        });
      };

      switch (step.type) {
        case 'DELAY': {
          const ms = clampInt(step.ms, 0, 600000, 500);
          stepLines.push(`DELAY ${ms}`);
          stepMs = ms;
          simText = '';
          break;
        }
        case 'DEFAULT_DELAY': {
          const ms = clampInt(step.ms, 0, 60000, 50);
          stepLines.push(`DEFAULT_DELAY ${ms}`);
          if (enabled) curDefDelay = ms;
          break;
        }
        case 'DEFAULT_STRING_DELAY': {
          const ms = clampInt(step.ms, 0, 5000, 25);
          stepLines.push(`DEFAULT_STRING_DELAY ${ms}`);
          if (enabled) curCharDelay = Math.max(12, ms);
          break;
        }
        case 'STRING': {
          emitStringBlock(step.text, false, 0);
          break;
        }
        case 'STRINGLN': {
          emitStringBlock(step.text, true, 0);
          break;
        }
        case 'STRING_DELAY': {
          const d = clampInt(step.delay, 1, 5000, 35);
          emitStringBlock(step.text, Boolean(step.pressEnter), d);
          break;
        }
        case 'HOTKEY': {
          const hk = formatHotkeyLine(step.mods, step.key);
          stepLines.push(hk);
          simText = `[SKROT: ${hk}]\n`;
          stepMs = 45 + curDefDelay;
          break;
        }
        case 'ENTER': {
          stepLines.push('ENTER');
          simText = '\n';
          stepMs = 30 + curDefDelay;
          break;
        }
        case 'MEDIA': {
          const mk = String(step.mediaKey || 'PLAY_PAUSE').trim().toUpperCase();
          stepLines.push(`MEDIA ${mk}`);
          simText = `[MEDIA: ${mk}]\n`;
          stepMs = 40 + curDefDelay;
          break;
        }
        case 'MOUSEMOVE': {
          const x = clampInt(step.x, -127, 127, 0);
          const y = clampInt(step.y, -127, 127, 0);
          stepLines.push(`MOUSEMOVE ${x} ${y}`);
          simText = `[MYSZ: ruch X=${x}, Y=${y}]\n`;
          stepMs = 35 + curDefDelay;
          break;
        }
        case 'MOUSEACTION': {
          const act = String(step.action || 'LEFTCLICK').toUpperCase();
          if (act === 'MOUSESCROLL') {
            const sc = clampInt(step.scroll, -127, 127, -3);
            stepLines.push(`MOUSESCROLL ${sc}`);
            simText = `[MYSZ: scroll ${sc}]\n`;
          } else {
            stepLines.push(act);
            simText = `[MYSZ: ${act}]\n`;
          }
          stepMs = 35 + curDefDelay;
          break;
        }
        case 'HOLD_RELEASE': {
          const mode = step.mode === 'RELEASE' ? 'RELEASE' : 'HOLD';
          const key = String(step.key || 'SHIFT').trim() || 'SHIFT';
          stepLines.push(`${mode} ${key}`);
          simText = `[${mode}: ${key}]\n`;
          stepMs = 25 + curDefDelay;

          if (enabled) {
            if (mode === 'HOLD') {
              heldKeys.add(key);
              if (heldKeys.size > maxHeldReached) maxHeldReached = heldKeys.size;
              if (heldKeys.size > (fw.maxHoldKeys || 5)) {
                holdOverflowFlag = true;
                addStepWarn(step.id, `Przekroczono limit Flippera (maks. ${fw.maxHoldKeys || 5} klawiszy wciśniętych naraz).`);
              }
            } else {
              if (!heldKeys.has(key)) {
                addStepWarn(step.id, `RELEASE ${key} bez wcześniejszego HOLD ${key}.`);
              }
              heldKeys.delete(key);
            }
          }
          break;
        }
        case 'REPEAT': {
          const cnt = clampInt(step.count, 1, 9999, 1);
          stepLines.push(`REPEAT ${cnt}`);
          if (enabled) {
            if (!lastExecStep || lastExecStep.type === 'REPEAT' || lastExecStep.type === 'REM' || lastExecStep.type === 'DEFAULT_DELAY') {
              const msg = `Krok #${idx + 1}: REPEAT nie ma poprawnej poprzedniej komendy do powtórzenia.`;
              warnings.push(msg);
              addStepWarn(step.id, 'Umieść REPEAT bezpośrednio pod akcją do powtórzenia.');
            }
            stepMs = lastExecMs * cnt;
            simText = `[POWTORZ x${cnt}]\n`;
          }
          break;
        }
        case 'WAIT_FOR_BUTTON_PRESS': {
          stepLines.push('WAIT_FOR_BUTTON_PRESS');
          if (enabled) {
            hasWaitButton = true;
            isWait = true;
            simText = '[PAUZA: oczekiwanie na przycisk OK na Flipperze]\n';
          }
          break;
        }
        case 'ALTCHAR': {
          const code = String(step.code || '0169').replace(/[^0-9]/g, '');
          if (!code) {
            addStepWarn(step.id, 'Podaj kod liczbowy Alt+Numpad (np. 0169 dla ©).');
          }
          stepLines.push(`ALTCHAR ${code || '0169'}`);
          simText = `[ALTCHAR: ${code || '0169'}]`;
          stepMs = 45 + curDefDelay;
          if (enabled && state.os !== 'windows') {
            addStepWarn(step.id, 'ALTCHAR działa wyłącznie na Windows.');
          }
          break;
        }
        case 'GLOBE': {
          const gk = String(step.key || 'SPACE').trim() || 'SPACE';
          stepLines.push(`GLOBE ${gk}`);
          simText = `[GLOBE+${gk}]\n`;
          stepMs = 40 + curDefDelay;
          if (enabled && state.os !== 'macos') {
            addStepWarn(step.id, 'Klawisz GLOBE jest przeznaczony dla macOS / iPadOS.');
          }
          break;
        }
        case 'SYSRQ': {
          const sk = String(step.key || 's').trim().charAt(0) || 's';
          stepLines.push(`SYSRQ ${sk}`);
          simText = `[LINUX SYSRQ: ${sk}]\n`;
          stepMs = 40 + curDefDelay;
          if (enabled && state.os !== 'linux') {
            addStepWarn(step.id, 'Magic SYSRQ działa wyłącznie w systemie Linux.');
          }
          break;
        }
        case 'REM': {
          const remParts = String(step.text == null ? '' : step.text).split(/\r?\n/);
          remParts.forEach((p) => stepLines.push(`REM ${p}`));
          break;
        }
        default: {
          stepLines.push(`REM Nieznany krok: ${step.type}`);
          break;
        }
      }

      if (!enabled) {
        stepLines.forEach((ln) => pushLine(`REM [WYLACZONE] ${ln}`));
        return;
      }

      stepLines.forEach((ln) => pushLine(ln));
      totalMs += stepMs;

      if (step.type !== 'REM' && step.type !== 'DEFAULT_DELAY' && step.type !== 'DEFAULT_STRING_DELAY') {
        simTimeline.push({
          stepId: step.id,
          stepIndex: idx + 1,
          line: stepLines[0] || step.type,
          delayMs: stepMs,
          isWait,
          simText
        });
        if (step.type !== 'REPEAT') {
          lastExecMs = stepMs;
          lastExecStep = step;
        }
      }
    });

    // --- C. GLOBALNE KONTROLE KOŃCOWE ---
    if (holdOverflowFlag) {
      errors.push(`Sprzętowy limit Flippera: wciśnięto jednocześnie ${maxHeldReached} klawiszy przez HOLD (maksymalnie 5). Dodaj brakujące RELEASE.`);
    }
    if (heldKeys.size > 0) {
      warnings.push(`Niezamknięte przytrzymanie HOLD dla: ${Array.from(heldKeys).join(', ')} — dodaj blok RELEASE na końcu skryptu.`);
    }
    if (state.plMode === 'altstring' && state.os !== 'windows') {
      warnings.push('Tryb polskich znaków ALTSTRING działa wyłącznie na Windows. Dla macOS i Linux przełącz na ASCII lub UTF-8 (z układem pl-PL).');
    }
    if (rawPolishDetected && !(fw.duckyLang && h.duckyLang === 'pl')) {
      warnings.push('Wykryto polskie znaki w trybie UTF-8 — pamiętaj, aby na Flipperze ustawić układ klawiatury pl-PL (albo przełącz u góry na ASCII).');
    }

    const text = lines.length > 0 ? `${lines.join('\n')}\n` : '';
    const bytes = new TextEncoder().encode(text).length;

    return {
      text,
      lines,
      lineCount: lines.length,
      bytes,
      totalMs,
      hasWaitButton,
      deviceLabel,
      errors,
      warnings,
      stepWarnings,
      simTimeline
    };
  }

  // =========================================================================
  // 3. KOLOROWANIE SKŁADNI DUCKYSCRIPT (BEZPIECZNE HTML)
  // =========================================================================
  const HEADER_CMDS = new Set(['ID', 'BT_ID', 'BLE_ID', 'DUCKY_LANG']);
  const TIME_CMDS = new Set(['DELAY', 'DEFAULT_DELAY', 'DEFAULTDELAY', 'DEFAULT_STRING_DELAY', 'DEFAULTSTRINGDELAY', 'STRING_DELAY', 'STRINGDELAY', 'WAIT_FOR_BUTTON_PRESS']);
  const TEXT_CMDS = new Set(['STRING', 'STRINGLN', 'ALTSTRING', 'ALTCHAR', 'ALTCODE']);

  function highlightDuckyHtml(text) {
    if (!text || !text.trim()) {
      return '<span class="tok-rem">REM Pusty skrypt — dodaj bloki akcji lub makro z lewego panelu</span>';
    }
    const rawLines = text.replace(/\n$/, '').split('\n');
    return rawLines.map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '';
      const sp = line.indexOf(' ');
      const cmd = (sp === -1 ? line : line.slice(0, sp)).toUpperCase();
      const rest = sp === -1 ? '' : line.slice(sp);

      if (cmd === 'REM') {
        return `<span class="tok-rem">${escHtml(line)}</span>`;
      }
      if (HEADER_CMDS.has(cmd)) {
        return `<span class="tok-hdr">${escHtml(cmd)}</span><span class="tok-str">${escHtml(rest)}</span>`;
      }
      if (TIME_CMDS.has(cmd)) {
        return `<span class="tok-time">${escHtml(cmd)}${escHtml(rest)}</span>`;
      }
      if (TEXT_CMDS.has(cmd)) {
        return `<span class="tok-cmd">${escHtml(cmd)}</span><span class="tok-str">${escHtml(rest)}</span>`;
      }
      return `<span class="tok-cmd">${escHtml(cmd)}</span>${escHtml(rest)}`;
    }).join('\n');
  }

  // =========================================================================
  // 4. SYMULATOR WYKONANIA KROK PO KROKU
  // =========================================================================
  function createSimulator(compiled, hooks = {}) {
    let stopped = false;
    let timerId = null;
    const timeline = (compiled && compiled.simTimeline) || [];
    let idx = 0;
    let buffer = '';

    function stop(completed = false) {
      if (stopped) return;
      stopped = true;
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      if (typeof hooks.onDone === 'function') hooks.onDone(completed, buffer);
    }

    function runNext() {
      if (stopped) return;
      if (idx >= timeline.length) {
        stop(true);
        return;
      }

      const item = timeline[idx];
      const pct = Math.round(((idx + 1) / Math.max(1, timeline.length)) * 100);

      if (item.simText) buffer += item.simText;

      // Przyjazne tempo symulacji (długie pauzy np. 15s skracamy do max 850 ms na podglądzie)
      let waitMs = 260;
      if (item.isWait) waitMs = 700;
      else if (item.delayMs > 0) waitMs = Math.max(160, Math.min(850, Math.round(item.delayMs * 0.45)));

      if (typeof hooks.onStep === 'function') {
        hooks.onStep({
          stepId: item.stepId,
          stepIndex: item.stepIndex,
          totalSteps: timeline.length,
          line: item.line,
          pct,
          output: buffer,
          accelerated: item.delayMs > 2000
        });
      }

      idx += 1;
      timerId = setTimeout(runNext, waitMs);
    }

    if (timeline.length === 0) {
      setTimeout(() => stop(true), 50);
    } else {
      timerId = setTimeout(runNext, 120);
    }

    return { stop: () => stop(false) };
  }

  // =========================================================================
  // 5. PARSER IMPORTU PLIKÓW .TXT (DUCKYSCRIPT) ORAZ .JSON (PROJEKT)
  // =========================================================================
  function parseDuckyTxt(rawText, currentHeader = {}) {
    const dane = D();
    const mk = (type, patch) => (dane ? dane.createStepData(type, patch) : Object.assign({ type, enabled: true }, patch));

    const header = Object.assign({
      mode: 'default',
      vidPid: '046D:C31C',
      usbDesc: 'Logitech:USB Keyboard',
      btCmd: 'BT_ID',
      mac: 'D4:6A:6A:12:34:56',
      btName: 'Logitech MX Keys',
      duckyLang: '',
      initDelay: '',
      defaultDelay: ''
    }, currentHeader);

    const rawLines = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const steps = [];
    let detectedFw = null;
    let headerParsed = false;
    let pendingStringDelay = 0;

    for (let i = 0; i < rawLines.length; i++) {
      const trimmed = rawLines[i].trim();
      if (!trimmed) continue;

      const sp = trimmed.indexOf(' ');
      const cmd = (sp === -1 ? trimmed : trimmed.slice(0, sp)).toUpperCase();
      const arg = sp === -1 ? '' : trimmed.slice(sp + 1);

      // Linia 1–2: Nagłówki ID / BT_ID / BLE_ID
      if (steps.length === 0 && !headerParsed && cmd === 'ID') {
        const parts = arg.trim().split(/\s+/);
        header.mode = 'usb';
        header.vidPid = (parts[0] || '046D:C31C').toUpperCase();
        header.usbDesc = parts.slice(1).join(' ');
        headerParsed = true;
        continue;
      }
      if (steps.length === 0 && !headerParsed && (cmd === 'BT_ID' || cmd === 'BLE_ID')) {
        const parts = arg.trim().split(/\s+/);
        header.mode = 'bt';
        header.btCmd = cmd;
        header.mac = (parts[0] || 'D4:6A:6A:12:34:56').toUpperCase();
        header.btName = parts.slice(1).join(' ');
        headerParsed = true;
        detectedFw = 'momentum';
        continue;
      }
      if (steps.length === 0 && cmd === 'DUCKY_LANG') {
        header.duckyLang = arg.trim().toLowerCase();
        detectedFw = 'unleashed';
        continue;
      }
      if (steps.length === 0 && (cmd === 'DEFAULT_DELAY' || cmd === 'DEFAULTDELAY')) {
        header.defaultDelay = String(clampInt(arg, 0, 60000, 50));
        continue;
      }
      if (steps.length === 0 && cmd === 'DELAY' && !header.initDelay) {
        header.initDelay = String(clampInt(arg, 0, 30000, 500));
        continue;
      }

      // Dwuliniowe STRING_DELAY Flippera (np. STRING_DELAY 35 \n STRINGLN tekst)
      if (cmd === 'STRING_DELAY' || cmd === 'STRINGDELAY') {
        const inlineMatch = arg.trim().match(/^(\d+)\s+(.+)$/);
        if (inlineMatch) {
          steps.push(mk('STRING_DELAY', { delay: parseInt(inlineMatch[1], 10), text: inlineMatch[2], pressEnter: false }));
        } else {
          pendingStringDelay = clampInt(arg, 1, 5000, 35);
        }
        continue;
      }

      if (cmd === 'STRING' || cmd === 'ALTSTRING') {
        if (pendingStringDelay > 0) {
          steps.push(mk('STRING_DELAY', { delay: pendingStringDelay, text: arg, pressEnter: false }));
          pendingStringDelay = 0;
        } else {
          steps.push(mk('STRING', { text: arg }));
        }
        continue;
      }
      if (cmd === 'STRINGLN') {
        if (pendingStringDelay > 0) {
          steps.push(mk('STRING_DELAY', { delay: pendingStringDelay, text: arg, pressEnter: true }));
          pendingStringDelay = 0;
        } else {
          steps.push(mk('STRINGLN', { text: arg }));
        }
        continue;
      }

      pendingStringDelay = 0;

      if (cmd === 'REM') {
        steps.push(mk('REM', { text: arg }));
      } else if (cmd === 'DELAY') {
        steps.push(mk('DELAY', { ms: clampInt(arg, 0, 600000, 500) }));
      } else if (cmd === 'DEFAULT_DELAY' || cmd === 'DEFAULTDELAY') {
        steps.push(mk('DEFAULT_DELAY', { ms: clampInt(arg, 0, 60000, 50) }));
      } else if (cmd === 'DEFAULT_STRING_DELAY' || cmd === 'DEFAULTSTRINGDELAY') {
        steps.push(mk('DEFAULT_STRING_DELAY', { ms: clampInt(arg, 0, 5000, 25) }));
      } else if (cmd === 'ENTER') {
        steps.push(mk('ENTER', {}));
      } else if (cmd === 'MEDIA') {
        steps.push(mk('MEDIA', { mediaKey: arg.trim().toUpperCase() || 'PLAY_PAUSE' }));
      } else if (cmd === 'REPEAT') {
        steps.push(mk('REPEAT', { count: clampInt(arg, 1, 9999, 1) }));
      } else if (cmd === 'MOUSEMOVE') {
        const xy = arg.trim().split(/\s+/);
        steps.push(mk('MOUSEMOVE', { x: clampInt(xy[0], -127, 127, 0), y: clampInt(xy[1], -127, 127, 0) }));
      } else if (cmd === 'LEFTCLICK' || cmd === 'RIGHTCLICK' || cmd === 'MIDDLECLICK') {
        steps.push(mk('MOUSEACTION', { action: cmd, scroll: -3 }));
      } else if (cmd === 'MOUSESCROLL') {
        steps.push(mk('MOUSEACTION', { action: 'MOUSESCROLL', scroll: clampInt(arg, -127, 127, -3) }));
      } else if (cmd === 'HOLD' || cmd === 'RELEASE') {
        steps.push(mk('HOLD_RELEASE', { mode: cmd, key: arg.trim() || 'SHIFT' }));
      } else if (cmd === 'WAIT_FOR_BUTTON_PRESS') {
        steps.push(mk('WAIT_FOR_BUTTON_PRESS', {}));
      } else if (cmd === 'ALTCHAR' || cmd === 'ALTCODE') {
        steps.push(mk('ALTCHAR', { code: arg.trim().replace(/[^0-9]/g, '') || '0169' }));
      } else if (cmd === 'GLOBE') {
        steps.push(mk('GLOBE', { key: arg.trim() || 'SPACE' }));
      } else if (cmd === 'SYSRQ') {
        steps.push(mk('SYSRQ', { key: arg.trim().charAt(0) || 's' }));
      } else {
        // Kombinacje skrótów (np. CTRL-ALT t, WINDOWS r, GUI-SHIFT 3)
        const tokens = cmd.split('-');
        const modAliases = {
          CTRL: 'CTRL', CONTROL: 'CTRL',
          ALT: 'ALT', OPTION: 'ALT',
          SHIFT: 'SHIFT',
          GUI: 'GUI', WINDOWS: 'GUI', COMMAND: 'GUI', SUPER: 'GUI', META: 'GUI'
        };
        if (tokens.every((t) => Boolean(modAliases[t]))) {
          const mods = Array.from(new Set(tokens.map((t) => modAliases[t])));
          steps.push(mk('HOTKEY', { mods, key: arg.trim() }));
        } else {
          steps.push(mk('HOTKEY', { mods: [], key: trimmed }));
        }
      }
    }

    return { header, steps, detectedFw };
  }

  function serializeProjectJson(state) {
    return JSON.stringify({
      signature: PROJECT_SIG,
      exportedAt: new Date().toISOString(),
      authorTool: 'MECEPY BadUSB / BadKB Studio',
      firmware: state.firmware,
      os: state.os,
      plMode: state.plMode,
      filename: state.filename,
      header: state.header,
      steps: state.steps
    }, null, 2);
  }

  function parseProjectJson(rawText) {
    try {
      const obj = JSON.parse(String(rawText || ''));
      if (!obj || obj.signature !== PROJECT_SIG || !Array.isArray(obj.steps)) {
        return { ok: false, reason: 'Ten plik .json nie jest projektem MECEPY BadUSB.' };
      }
      return { ok: true, data: obj };
    } catch (_e) {
      return { ok: false, reason: 'Nieprawidłowy format JSON.' };
    }
  }

  // =========================================================================
  // 6. EKSPORT PLIKÓW (UTF-8 BEZ BOM, LF \n) I SLOTY W LOCALSTORAGE
  // =========================================================================
  function triggerBrowserDownload(contentStr, fullFilename, mime) {
    const normalized = String(contentStr || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const bytes = new TextEncoder().encode(normalized); // gwarantuje czyste UTF-8 bez BOM
    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fullFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function downloadTxtFile(text, filename) {
    const clean = sanitizeFilename(filename);
    triggerBrowserDownload(text, `${clean}.txt`, 'text/plain;charset=utf-8');
    return `${clean}.txt`;
  }

  function downloadJsonFile(state, filename) {
    const clean = sanitizeFilename(filename);
    triggerBrowserDownload(serializeProjectJson(state), `${clean}.badusb.json`, 'application/json;charset=utf-8');
    return `${clean}.badusb.json`;
  }

  function listSavedSlots() {
    try {
      const raw = JSON.parse(localStorage.getItem(SLOTS_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (_e) {
      return [];
    }
  }

  function saveSlot(name, state) {
    const slots = listSavedSlots();
    const cleanName = String(name || state.filename || 'Bez nazwy').trim().slice(0, 50) || 'Bez nazwy';
    const entry = {
      id: `slot_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: cleanName,
      savedAt: new Date().toISOString(),
      stepCount: Array.isArray(state.steps) ? state.steps.length : 0,
      firmware: state.firmware,
      os: state.os,
      snapshot: {
        firmware: state.firmware,
        os: state.os,
        plMode: state.plMode,
        filename: state.filename,
        header: JSON.parse(JSON.stringify(state.header)),
        steps: JSON.parse(JSON.stringify(state.steps))
      }
    };
    const existingIdx = slots.findIndex((s) => s.name.toLowerCase() === cleanName.toLowerCase());
    if (existingIdx >= 0) slots[existingIdx] = entry;
    else slots.unshift(entry);

    const capped = slots.slice(0, 25);
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(capped)); } catch (_e) {}
    return { entry, slots: capped };
  }

  function deleteSlot(slotId) {
    const slots = listSavedSlots().filter((s) => s.id !== slotId);
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(slots)); } catch (_e) {}
    return slots;
  }

  window.BadUSBSilnik = Object.freeze({
    PROJECT_SIG,
    isValidVidPid,
    isValidMac,
    randomVidPid,
    randomMac,
    sanitizeFilename,
    transliteratePolish,
    hasPolishChars,
    escHtml,
    formatHotkeyLine,
    isStepSupportedByFw,
    compileScript,
    highlightDuckyHtml,
    createSimulator,
    parseDuckyTxt,
    serializeProjectJson,
    parseProjectJson,
    downloadTxtFile,
    downloadJsonFile,
    listSavedSlots,
    saveSlot,
    deleteSlot
  });
})();
