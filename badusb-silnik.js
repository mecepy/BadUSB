/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v3.0 — Silnik Kompilacji, Zmiennych, Audytu i I/O
   Plik: badusb-silnik.js (Etap 9/12 v3.0 — Zmienne {{NAZWA}}, 30 bloków,
   bezpieczne 40 ms, inspektor klawiatury, weryfikator znaku wodnego i CRC,
   eksport Multi-OS, zaawansowany symulator z pauzą/krokiem/WAIT_OK/myszą)
   Wymaga: window.BadUSBDane (badusb-dane.js v3.0)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBSilnik
   ========================================================================== */
(function () {
  'use strict';

  const SLOTS_KEY = 'mecepy_badusb_slots_v1';
  const PROJECT_SIG = 'MECEPY_BADUSB_PROJECT_V3';
  const LEGACY_SIGS = new Set([
    'MECEPY_BADUSB_PROJECT_V1',
    'MECEPY_BADUSB_PROJECT_V2',
    'MECEPY_BADUSB_PROJECT_V3'
  ]);

  const STUDIO_NAME = 'by Mecepy Studio';
  const STUDIO_AUTHOR = 'Mecepy';
  const STUDIO_URL = 'https://mecepy.github.io/BadUSB/';
  const STUDIO_VERSION = '3.0';
  const VISIBLE_SIGNATURE = `REM ${STUDIO_NAME} | ${STUDIO_URL}`;
  const WATERMARK_PREFIX = 'REM #MC-META:';

  const RE_VID_PID = /^[0-9A-Fa-f]{4}:[0-9A-Fa-f]{4}$/;
  const RE_MAC = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
  const RE_PL = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
  const RE_VAR_TOKEN = /\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g;
  const WIN_RUN_SAFE_LIMIT = 235;
  const SAFE_MIN_MS = 40;

  function D() { return window.BadUSBDane; }

  // =========================================================================
  // 1. WALIDACJA, SANITYZACJA, ESCAPOWANIE I GENERATORY LOSOWE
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

  function escPsSingle(str) {
    return String(str == null ? '' : str).replace(/'/g, "''");
  }

  function escPsInDouble(str) {
    return String(str == null ? '' : str).replace(/"/g, '\\"');
  }

  function escPosixSingle(str) {
    return String(str == null ? '' : str).replace(/'/g, "'\\''");
  }

  function toPosixPathDouble(rawPath) {
    const clean = String(rawPath || '').trim().replace(/"/g, '\\"');
    if (clean === '~') return '$HOME';
    if (clean.startsWith('~/')) return `$HOME/${clean.slice(2)}`;
    return clean || '$HOME';
  }

  function quoteWinArg(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    if (/^".*"$/.test(s)) return s;
    return /\s/.test(s) ? `"${s}"` : s;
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
  // 2. ZMIENNE GLOBALNE PROJEKTU ({{NAZWA}})
  // =========================================================================
  function normalizeVariables(vars) {
    if (!Array.isArray(vars)) return [];
    return vars.map((v) => ({
      name: String((v && v.name) || '').trim().replace(/[^A-Za-z0-9_.-]/g, '').toUpperCase().slice(0, 32),
      value: String((v && v.value != null) ? v.value : '')
    }));
  }

  function buildVarMap(vars) {
    const map = new Map();
    normalizeVariables(vars).forEach((v) => {
      if (v.name) map.set(v.name, v.value);
    });
    return map;
  }

  function applyVariables(str, varMap, missingSet) {
    if (typeof str !== 'string' || !str.includes('{{')) return str;
    return str.replace(RE_VAR_TOKEN, (full, rawName) => {
      const key = String(rawName || '').toUpperCase();
      if (varMap.has(key)) return varMap.get(key);
      if (missingSet) missingSet.add(rawName);
      return full;
    });
  }

  function resolveStepVariables(step, varMap, missingSet) {
    const out = Object.assign({}, step);
    const skipKeys = new Set(['type', 'id', 'enabled', 'opts', 'mods', 'action', 'mode', 'shell', 'browser', 'iconType']);
    Object.keys(out).forEach((k) => {
      if (skipKeys.has(k)) return;
      if (typeof out[k] === 'string') {
        out[k] = applyVariables(out[k], varMap, missingSet);
      }
    });
    if (step.opts && typeof step.opts === 'object') {
      out.opts = Object.assign({}, step.opts);
      if (typeof out.opts.note === 'string') {
        out.opts.note = applyVariables(out.opts.note, varMap, missingSet);
      }
    }
    return out;
  }

  // =========================================================================
  // 3. ZNAK WODNY (SYGNATURA + UKRYTY BASE64) ORAZ WERYFIKATOR CRC
  // =========================================================================
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(String(str || ''));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const bin = atob(String(b64 || '').trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function computeFnv1aHex(str) {
    let hash = 0x811c9dc5;
    const bytes = new TextEncoder().encode(String(str || ''));
    for (let i = 0; i < bytes.length; i++) {
      hash ^= bytes[i];
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).toUpperCase().padStart(8, '0');
  }

  function buildWatermarkMeta(state, scriptCoreText = '') {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const localDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const localTime = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    let tz = 'LOCAL';
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'LOCAL';
    } catch (_e) {}

    let sourceUrl = STUDIO_URL;
    try {
      if (window.location && window.location.href && /^https?:/i.test(window.location.href)) {
        sourceUrl = window.location.href.split('#')[0];
      }
    } catch (_e) {}

    const s = state || {};
    return {
      author: STUDIO_AUTHOR,
      studio: STUDIO_NAME,
      tool: 'MECEPY BadUSB / BadKB Studio',
      ver: STUDIO_VERSION,
      url: sourceUrl,
      canonical: STUDIO_URL,
      date: localDate,
      time: localTime,
      iso: now.toISOString(),
      tz,
      fw: s.firmware || 'momentum',
      os: s.os || 'windows',
      pl: s.plMode || 'ascii',
      file: `${sanitizeFilename(s.filename)}.txt`,
      steps: Array.isArray(s.steps) ? s.steps.length : 0,
      crc: computeFnv1aHex(scriptCoreText)
    };
  }

  function buildExportScript(state, compiledOpt = null) {
    const compiled = compiledOpt || compileScript(state);
    if (!compiled || !compiled.text || !compiled.text.trim()) return '';

    const topDirectives = new Set(['ID', 'BT_ID', 'BLE_ID', 'DUCKY_LANG']);
    const cleanLines = compiled.lines.filter((ln) => {
      const t = ln.trim();
      return !t.startsWith(WATERMARK_PREFIX) && t !== VISIBLE_SIGNATURE;
    });

    let insertIdx = 0;
    while (insertIdx < cleanLines.length) {
      const firstTok = cleanLines[insertIdx].trim().split(/\s+/)[0].toUpperCase();
      if (topDirectives.has(firstTok)) insertIdx += 1;
      else break;
    }

    const coreText = `${cleanLines.join('\n')}\n`;
    const meta = buildWatermarkMeta(state, coreText);
    const encoded = utf8ToBase64(JSON.stringify(meta));

    const outLines = cleanLines.slice();
    outLines.splice(insertIdx, 0, VISIBLE_SIGNATURE);
    outLines.push(`${WATERMARK_PREFIX}${encoded}`);

    return `${outLines.join('\n')}\n`;
  }

  function decodeWatermark(rawText) {
    const lines = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      const t = lines[i].trim();
      if (t.startsWith(WATERMARK_PREFIX)) {
        try {
          const b64 = t.slice(WATERMARK_PREFIX.length).trim();
          return JSON.parse(base64ToUtf8(b64));
        } catch (_e) {
          return null;
        }
      }
    }
    return null;
  }

  /**
   * Weryfikuje ukryty znak wodny oraz integralność 32-bitowej sumy kontrolnej CRC.
   */
  function verifyWatermark(rawText) {
    const normalized = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (!normalized.trim()) {
      return { found: false, valid: false, reason: 'Brak treści do weryfikacji.' };
    }

    const meta = decodeWatermark(normalized);
    if (!meta) {
      return {
        found: false,
        valid: false,
        reason: 'Nie znaleziono ukrytego znaku wodnego REM #MC-META:... w tym pliku (plik spoza MECEPY Studio lub usunięto metadane).'
      };
    }

    const trimmedEnd = normalized.replace(/\n+$/, '');
    const allLines = trimmedEnd.split('\n');
    const cleanLines = allLines.filter((ln) => {
      const t = ln.trim();
      return !t.startsWith(WATERMARK_PREFIX) && t !== VISIBLE_SIGNATURE;
    });

    const coreText = cleanLines.length > 0 ? `${cleanLines.join('\n')}\n` : '';
    const actualCrc = computeFnv1aHex(coreText);
    const expectedCrc = String(meta.crc || '').toUpperCase();
    const valid = Boolean(expectedCrc && actualCrc === expectedCrc);

    return {
      found: true,
      valid,
      expectedCrc,
      actualCrc,
      lineCount: cleanLines.length,
      meta,
      reason: valid
        ? 'Oryginalny, nienaruszony skrypt wygenerowany w MECEPY BadUSB Studio.'
        : 'Wykryto rozbieżność sumy CRC — treść pliku była ręcznie edytowana po wygenerowaniu.'
    };
  }

  // =========================================================================
  // 4. INSPEKTOR UKŁADU KLAWIATURY (en-US / pl-PL / de-DE / fr-FR / en-GB)
  // =========================================================================
  const LAYOUT_RISKY_SETS = Object.freeze({
    'de-DE': {
      label: 'de-DE (QWERTZ)',
      chars: new Set(['z', 'y', 'Z', 'Y', '-', '_', '=', '+', '[', ']', '{', '}', ';', ':', "'", '"', '\\', '|', '/', '?', '~', '`', '@', '#', '^', '&', '*', '(', ')']),
      hint: 'Na układzie de-DE zamienione są Z/Y oraz znaki ścieżek (\\, /, :, -, _). Ustaw layout de-DE na Flipperze lub włącz DUCKY_LANG de.'
    },
    'fr-FR': {
      label: 'fr-FR (AZERTY)',
      chars: new Set(['a', 'q', 'z', 'w', 'm', 'A', 'Q', 'Z', 'W', 'M', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', ',', ';', ':', '/', '?', '!', '-', '_', '\\', '@']),
      hint: 'Na układzie fr-FR (AZERTY) inne położenie mają litery A/Q/Z/W/M, cyfry 0–9 oraz większość znaków interpunkcyjnych — koniecznie ustaw layout fr-FR na Flipperze.'
    },
    'en-GB': {
      label: 'en-GB (UK)',
      chars: new Set(['"', '@', '#', '~', '\\', '|']),
      hint: 'Na klawiaturze brytyjskiej (en-GB) znaki ", @, #, ~, \\ oraz | są w innych miejscach niż na en-US — ustaw layout en-GB na Flipperze.'
    }
  });

  function inspectKeyboardLayout(compiledOrText, layoutCode = 'en-US') {
    const rawText = typeof compiledOrText === 'string'
      ? compiledOrText
      : ((compiledOrText && compiledOrText.text) || '');

    const lines = rawText.split('\n');
    const typedTexts = [];
    lines.forEach((ln) => {
      const m = ln.match(/^\s*(STRINGLN|STRING)\s+(.+)$/i);
      if (m) typedTexts.push(m[2]);
    });
    const combined = typedTexts.join('');

    if (!combined) {
      return {
        layout: layoutCode,
        ok: true,
        riskyChars: [],
        message: 'Brak linii STRING/STRINGLN do analizy układu klawiatury.'
      };
    }

    // Sprawdzenie znaków spoza ASCII (np. polskie znaki w trybie UTF-8)
    const nonAscii = new Set();
    for (let i = 0; i < combined.length; i++) {
      const code = combined.charCodeAt(i);
      if (code > 127) nonAscii.add(combined[i]);
    }

    if (layoutCode === 'en-US') {
      if (nonAscii.size > 0) {
        const list = Array.from(nonAscii).slice(0, 12).join(' ');
        return {
          layout: layoutCode,
          ok: false,
          riskyChars: Array.from(nonAscii),
          message: `Wykryto znaki spoza ASCII (${list}) — na układzie en-US zostaną pominięte. Przełącz PL na ASCII/ALTSTRING albo ustaw pl-PL na Flipperze.`
        };
      }
      return {
        layout: layoutCode,
        ok: true,
        riskyChars: [],
        message: 'Wszystkie znaki w STRING/STRINGLN są w 100% bezpieczne dla en-US i Polski (Programisty).'
      };
    }

    const spec = LAYOUT_RISKY_SETS[layoutCode];
    if (!spec) {
      return { layout: layoutCode, ok: true, riskyChars: [], message: 'Układ nie wymaga dodatkowych korekt.' };
    }

    const found = new Set();
    for (let i = 0; i < combined.length; i++) {
      const ch = combined[i];
      if (spec.chars.has(ch) || combined.charCodeAt(i) > 127) found.add(ch);
    }

    if (found.size === 0) {
      return {
        layout: layoutCode,
        ok: true,
        riskyChars: [],
        message: `Brak znaków konfliktowych dla ${spec.label} — skrypt wpisze się poprawnie nawet przy domyślnym en-US.`
      };
    }

    const sample = Array.from(found).slice(0, 12).join(' ');
    return {
      layout: layoutCode,
      ok: false,
      riskyChars: Array.from(found),
      message: `Wykryto ${found.size} konfliktowych znaków (${sample}). ${spec.hint}`
    };
  }

  // =========================================================================
  // 5. POMOCNIKI USTAWIEŃ INDYWIDUALNYCH KAFELKA (opts)
  // =========================================================================
  function getStepOpts(step) {
    const dane = D();
    if (dane && typeof dane.normalizeStepOpts === 'function') {
      return dane.normalizeStepOpts(step && step.opts);
    }
    const o = (step && step.opts) || {};
    return {
      repeat: clampInt(o.repeat, 1, 99, 1),
      delayBefore: clampInt(o.delayBefore, 0, 60000, 0),
      delayAfter: clampInt(o.delayAfter, 0, 60000, 0),
      charDelay: clampInt(o.charDelay, 0, 5000, 0),
      plMode: ['inherit', 'ascii', 'altstring', 'raw'].includes(o.plMode) ? o.plMode : 'inherit',
      note: String(o.note || '')
    };
  }

  function hasCustomOpts(step) {
    const o = getStepOpts(step);
    return (
      o.repeat > 1 ||
      o.delayBefore > 0 ||
      o.delayAfter > 0 ||
      o.charDelay > 0 ||
      o.plMode !== 'inherit' ||
      o.note.trim().length > 0
    );
  }

  function getStepOptBadges(step) {
    const o = getStepOpts(step);
    const out = [];
    if (o.repeat > 1) out.push({ text: `×${o.repeat}`, kind: 'accent' });
    if (o.delayBefore > 0) out.push({ text: `${o.delayBefore}ms→`, kind: 'time' });
    if (o.delayAfter > 0) out.push({ text: `+${o.delayAfter}ms`, kind: 'time' });
    if (o.charDelay > 0) out.push({ text: `${o.charDelay}ms/zn`, kind: 'time' });
    if (o.plMode !== 'inherit') out.push({ text: o.plMode.toUpperCase(), kind: 'accent' });
    if (o.note.trim()) out.push({ text: 'REM', kind: 'accent' });
    return out;
  }

  // =========================================================================
  // 6. KOMPILATOR INTELIGENTNYCH BLOKÓW (12 SMART BLOCKS -> DUCKYSCRIPT)
  // =========================================================================
  function compileSmartStep(step, env) {
    const { os, emitText, addLine, addDelay, addSim, addWarn } = env;

    const openWinRun = () => {
      addLine('GUI r', 45);
      addDelay(600);
    };

    const openWinUacConfirm = (waitAfter = 1100) => {
      addDelay(200);
      addLine('CTRL-SHIFT ENTER', 50);
      addDelay(1300);
      addLine('LEFT', 40);
      addDelay(250);
      addLine('ENTER', 40);
      if (waitAfter > 0) addDelay(waitAfter);
    };

    const openMacTerminal = (waitMs = 950) => {
      addLine('GUI SPACE', 45);
      addDelay(500);
      emitText('Terminal', true);
      addDelay(waitMs);
    };

    const openLinuxTerminal = (waitMs = 800) => {
      addLine('CTRL-ALT t', 45);
      addDelay(waitMs);
    };

    const runWinPs = (psCmd, opts = {}) => {
      const asAdmin = Boolean(opts.asAdmin);
      const keepOpen = Boolean(opts.keepOpen);
      const minimized = Boolean(opts.minimized);
      const waitMs = clampInt(opts.waitMs, 200, 15000, 950);

      const winFlag = minimized ? '-w min ' : '';
      const noExitFlag = keepOpen ? '-NoExit ' : '';
      const directRunLine = `powershell -NoProfile ${winFlag}${noExitFlag}-Command "${escPsInDouble(psCmd)}"`;

      if (!asAdmin && directRunLine.length <= WIN_RUN_SAFE_LIMIT && !psCmd.includes('\n')) {
        openWinRun();
        emitText(directRunLine, true);
        if (waitMs > 0) addDelay(waitMs);
        return;
      }

      openWinRun();
      if (asAdmin) {
        emitText('powershell', false);
        openWinUacConfirm(waitMs);
      } else {
        emitText('powershell', true);
        addDelay(waitMs);
      }
      emitText(psCmd, true);
      if (!keepOpen) {
        addDelay(350);
        emitText('exit', true);
      }
    };

    switch (step.type) {
      case 'SMART_RUN_APP': {
        const app = String(step.app || '').trim();
        const args = String(step.args || '').trim();
        const waitMs = clampInt(step.waitMs, 0, 30000, 800);
        if (!app) {
          addWarn('Podaj nazwę lub ścieżkę programu do uruchomienia.');
          return;
        }
        const fullCmd = args ? `${quoteWinArg(app)} ${args}` : quoteWinArg(app);
        addSim(`[PROGRAM: ${app}${args ? ' ' + args : ''}${step.asAdmin ? ' (Admin)' : ''}]\n`);

        if (os === 'windows') {
          openWinRun();
          if (step.asAdmin) {
            emitText(fullCmd, false);
            openWinUacConfirm(waitMs);
          } else {
            emitText(fullCmd, true);
            if (waitMs > 0) addDelay(waitMs);
          }
        } else if (os === 'macos') {
          if (!args && !step.asAdmin) {
            addLine('GUI SPACE', 45);
            addDelay(500);
            emitText(app, true);
            if (waitMs > 0) addDelay(waitMs);
          } else {
            openMacTerminal(900);
            const macCmd = step.asAdmin
              ? `sudo open -a "${app.replace(/"/g, '\\"')}"${args ? ` --args ${args}` : ''}`
              : `open -a "${app.replace(/"/g, '\\"')}"${args ? ` --args ${args}` : ''}`;
            emitText(macCmd, true);
            if (waitMs > 0) addDelay(waitMs);
          }
        } else {
          if (!args && !step.asAdmin) {
            addLine('ALT F2', 45);
            addDelay(600);
            emitText(app, true);
            if (waitMs > 0) addDelay(waitMs);
          } else {
            openLinuxTerminal(800);
            const linCmd = `${step.asAdmin ? 'sudo ' : ''}${app}${args ? ' ' + args : ''} >/dev/null 2>&1 &`;
            emitText(linCmd, true);
            if (waitMs > 0) addDelay(waitMs);
          }
        }
        return;
      }

      case 'SMART_OPEN_FOLDER': {
        const path = String(step.path || '').trim();
        const waitMs = clampInt(step.waitMs, 0, 30000, 700);
        if (!path) {
          addWarn('Podaj ścieżkę folderu do otwarcia.');
          return;
        }
        addSim(`[FOLDER: ${path}]\n`);

        if (os === 'windows') {
          openWinRun();
          emitText(`explorer ${quoteWinArg(path)}`, true);
          if (waitMs > 0) addDelay(waitMs);
        } else if (os === 'macos') {
          openMacTerminal(900);
          emitText(`open "${toPosixPathDouble(path)}" && exit`, true);
          if (waitMs > 0) addDelay(waitMs);
        } else {
          openLinuxTerminal(800);
          emitText(`xdg-open "${toPosixPathDouble(path)}" >/dev/null 2>&1 & exit`, true);
          if (waitMs > 0) addDelay(waitMs);
        }
        return;
      }

      case 'SMART_OPEN_URL': {
        let url = String(step.url || '').trim();
        const browser = String(step.browser || 'default');
        const incognito = Boolean(step.incognito);
        const waitMs = clampInt(step.waitMs, 0, 30000, 700);

        if (!url) {
          addWarn('Podaj adres URL strony do otwarcia.');
          return;
        }
        if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(url)) {
          url = `https://${url}`;
        }
        addSim(`[URL: ${url}${incognito ? ' (Incognito)' : ''}]\n`);

        if (os === 'windows') {
          openWinRun();
          if (browser === 'default' && !incognito) {
            emitText(url, true);
          } else {
            const bMap = {
              default: incognito ? `msedge --inprivate "${url}"` : url,
              chrome:  `chrome ${incognito ? '--incognito ' : ''}"${url}"`,
              edge:    `msedge ${incognito ? '--inprivate ' : ''}"${url}"`,
              firefox: `firefox ${incognito ? '-private-window ' : ''}"${url}"`,
              brave:   `brave ${incognito ? '--incognito ' : ''}"${url}"`
            };
            emitText(bMap[browser] || url, true);
          }
          if (waitMs > 0) addDelay(waitMs);
        } else if (os === 'macos') {
          openMacTerminal(900);
          let cmd = `open "${url}"`;
          if (browser === 'chrome') cmd = `open -na "Google Chrome" --args ${incognito ? '--incognito ' : ''}"${url}"`;
          else if (browser === 'firefox') cmd = `open -na "Firefox" --args ${incognito ? '-private-window ' : ''}"${url}"`;
          else if (browser === 'brave') cmd = `open -na "Brave Browser" --args ${incognito ? '--incognito ' : ''}"${url}"`;
          else if (browser === 'edge') cmd = `open -na "Microsoft Edge" --args ${incognito ? '--inprivate ' : ''}"${url}"`;
          emitText(`${cmd} && exit`, true);
          if (waitMs > 0) addDelay(waitMs);
        } else {
          openLinuxTerminal(800);
          const bMap = {
            default: `xdg-open "${url}" >/dev/null 2>&1 &`,
            chrome:  `google-chrome ${incognito ? '--incognito ' : ''}"${url}" >/dev/null 2>&1 &`,
            firefox: `firefox ${incognito ? '--private-window ' : ''}"${url}" >/dev/null 2>&1 &`,
            brave:   `brave-browser ${incognito ? '--incognito ' : ''}"${url}" >/dev/null 2>&1 &`,
            edge:    `microsoft-edge ${incognito ? '--inprivate ' : ''}"${url}" >/dev/null 2>&1 &`
          };
          emitText(`${bMap[browser] || bMap.default} exit`, true);
          if (waitMs > 0) addDelay(waitMs);
        }
        return;
      }

      case 'SMART_SHELL_CMD': {
        const shell = String(step.shell || 'powershell');
        const command = String(step.command || '').trim();
        const asAdmin = Boolean(step.asAdmin);
        const keepOpen = step.keepOpen !== false;
        const minimized = Boolean(step.minimized);
        const waitMs = clampInt(step.waitMs, 200, 30000, 900);

        if (!command) {
          addWarn('Wpisz polecenie do uruchomienia w konsoli.');
          return;
        }
        addSim(`[KONSOLA (${shell}): ${command}]\n`);

        if (os === 'windows') {
          if (shell === 'powershell') {
            runWinPs(command, { asAdmin, keepOpen, minimized, waitMs });
          } else {
            const bin = shell === 'wt' ? 'wt' : 'cmd';
            if (bin === 'cmd' && minimized && !asAdmin && command.length <= 180) {
              openWinRun();
              emitText(`cmd /c start /min cmd ${keepOpen ? '/k' : '/c'} "${command.replace(/"/g, '\\"')}"`, true);
              addDelay(waitMs);
            } else {
              openWinRun();
              if (asAdmin) {
                emitText(bin, false);
                openWinUacConfirm(waitMs);
              } else {
                emitText(bin, true);
                addDelay(waitMs);
              }
              emitText(command, true);
              if (!keepOpen) {
                addDelay(350);
                emitText('exit', true);
              }
            }
          }
        } else if (os === 'macos') {
          openMacTerminal(waitMs);
          emitText(asAdmin ? `sudo ${command}` : command, true);
          if (!keepOpen) {
            addDelay(350);
            emitText('exit', true);
          }
        } else {
          openLinuxTerminal(waitMs);
          emitText(asAdmin ? `sudo ${command}` : command, true);
          if (!keepOpen) {
            addDelay(350);
            emitText('exit', true);
          }
        }
        return;
      }

      case 'SMART_CREATE_FILE': {
        const path = String(step.path || '').trim();
        const content = String(step.content == null ? '' : step.content);
        const openAfter = Boolean(step.openAfter);
        const waitMs = clampInt(step.waitMs, 200, 15000, 700);

        if (!path) {
          addWarn('Podaj ścieżkę docelową pliku (np. %USERPROFILE%\\Desktop\\notatka.txt).');
          return;
        }
        addSim(`[UTWORZ PLIK: ${path}]\n`);

        if (os === 'windows') {
          const linesArr = content.split(/\r?\n/).map((ln) => `'${escPsSingle(ln)}'`);
          const psJoined = linesArr.length > 1
            ? `(${linesArr.join(', ')}) -join [Environment]::NewLine`
            : (linesArr[0] || "''");
          const psScript = `$p=[Environment]::ExpandEnvironmentVariables('${escPsSingle(path)}'); [IO.File]::WriteAllText($p, ${psJoined}, [Text.UTF8Encoding]::new($false))${openAfter ? '; Start-Process $p' : ''}`;
          runWinPs(psScript, { asAdmin: false, keepOpen: false, minimized: true, waitMs });
        } else if (os === 'macos') {
          openMacTerminal(900);
          const p = toPosixPathDouble(path);
          emitText(`cat << 'MECEPY_EOF' > "${p}"`, true);
          content.split(/\r?\n/).forEach((ln) => emitText(ln, true));
          emitText('MECEPY_EOF', true);
          if (openAfter) {
            addDelay(250);
            emitText(`open "${p}"`, true);
          }
          addDelay(250);
          emitText('exit', true);
          if (waitMs > 0) addDelay(waitMs);
        } else {
          openLinuxTerminal(800);
          const p = toPosixPathDouble(path);
          emitText(`cat << 'MECEPY_EOF' > "${p}"`, true);
          content.split(/\r?\n/).forEach((ln) => emitText(ln, true));
          emitText('MECEPY_EOF', true);
          if (openAfter) {
            addDelay(250);
            emitText(`xdg-open "${p}" >/dev/null 2>&1 &`, true);
          }
          addDelay(250);
          emitText('exit', true);
          if (waitMs > 0) addDelay(waitMs);
        }
        return;
      }

      case 'SMART_CLIPBOARD': {
        const text = String(step.text == null ? '' : step.text);
        const pasteNow = step.pasteNow !== false;
        const pressEnter = Boolean(step.pressEnter);

        if (!text.length) {
          addWarn('Wpisz tekst do skopiowania do schowka.');
          return;
        }
        addSim(`[SCHOWEK: "${text.slice(0, 48)}${text.length > 48 ? '...' : ''}"]\n`);

        if (os === 'windows') {
          const psCmd = `Set-Clipboard -Value '${escPsSingle(text.replace(/\r?\n/g, '`r`n'))}'`;
          runWinPs(psCmd, { asAdmin: false, keepOpen: false, minimized: true, waitMs: 650 });
          if (pasteNow) {
            addLine('CTRL v', 45);
            if (pressEnter) {
              addDelay(150);
              addLine('ENTER', 40);
            }
          }
        } else if (os === 'macos') {
          openMacTerminal(850);
          emitText(`printf '%s' '${escPosixSingle(text)}' | pbcopy && exit`, true);
          addDelay(450);
          if (pasteNow) {
            addLine('GUI v', 45);
            if (pressEnter) {
              addDelay(150);
              addLine('ENTER', 40);
            }
          }
        } else {
          openLinuxTerminal(800);
          emitText(`printf '%s' '${escPosixSingle(text)}' | (xclip -selection clipboard 2>/dev/null || wl-copy) && exit`, true);
          addDelay(450);
          if (pasteNow) {
            addLine('CTRL v', 45);
            if (pressEnter) {
              addDelay(150);
              addLine('ENTER', 40);
            }
          }
        }
        return;
      }

      case 'SMART_POPUP': {
        const title = String(step.title || 'MECEPY BadUSB').trim();
        const message = String(step.message || 'Gotowe!').trim();
        const iconType = step.iconType || 'info';

        addSim(`[POPUP (${iconType}): ${title} — ${message}]\n`);

        if (os === 'windows') {
          const iconMap = { info: 'Information', warn: 'Warning', error: 'Error' };
          const ic = iconMap[iconType] || 'Information';
          const psCmd = `Add-Type -AssemblyName System.Windows.Forms;[System.Windows.Forms.MessageBox]::Show('${escPsSingle(message)}','${escPsSingle(title)}','OK','${ic}')`;
          runWinPs(psCmd, { asAdmin: false, keepOpen: false, minimized: true, waitMs: 500 });
        } else if (os === 'macos') {
          openMacTerminal(850);
          const ic = iconType === 'error' ? 'stop' : (iconType === 'warn' ? 'caution' : 'note');
          const mEsc = message.replace(/"/g, '\\"');
          const tEsc = title.replace(/"/g, '\\"');
          emitText(`osascript -e 'display dialog "${mEsc}" with title "${tEsc}" with icon ${ic} buttons {"OK"} default button "OK"' && exit`, true);
          addDelay(400);
        } else {
          openLinuxTerminal(800);
          const zFlag = iconType === 'error' ? '--error' : (iconType === 'warn' ? '--warning' : '--info');
          const mEsc = message.replace(/"/g, '\\"');
          const tEsc = title.replace(/"/g, '\\"');
          emitText(`(zenity ${zFlag} --title="${tEsc}" --text="${mEsc}" 2>/dev/null || notify-send "${tEsc}" "${mEsc}") & exit`, true);
          addDelay(400);
        }
        return;
      }

      case 'SMART_DOWNLOAD': {
        const url = String(step.url || '').trim();
        const dest = String(step.dest || '').trim();
        const openAfter = Boolean(step.openAfter);
        const waitMs = clampInt(step.waitMs, 300, 30000, 1200);

        if (!url || !dest) {
          addWarn('Podaj zarówno adres URL źródła, jak i ścieżkę docelową pliku.');
          return;
        }
        addSim(`[POBIERZ: ${url} -> ${dest}]\n`);

        if (os === 'windows') {
          const psCmd = `$d=[Environment]::ExpandEnvironmentVariables('${escPsSingle(dest)}'); Invoke-WebRequest -Uri '${escPsSingle(url)}' -OutFile $d${openAfter ? '; Start-Process $d' : ''}`;
          runWinPs(psCmd, { asAdmin: false, keepOpen: false, minimized: true, waitMs });
        } else if (os === 'macos') {
          openMacTerminal(900);
          const d = toPosixPathDouble(dest);
          emitText(`curl -fsSL "${url}" -o "${d}"${openAfter ? ` && open "${d}"` : ''} && exit`, true);
          addDelay(waitMs);
        } else {
          openLinuxTerminal(800);
          const d = toPosixPathDouble(dest);
          emitText(`curl -fsSL "${url}" -o "${d}"${openAfter ? ` && xdg-open "${d}" >/dev/null 2>&1 &` : ''} && exit`, true);
          addDelay(waitMs);
        }
        return;
      }

      case 'SMART_SYSTEM': {
        const act = String(step.action || 'lock');
        addSim(`[SYSTEM: ${act}]\n`);

        if (act === 'lock') {
          if (os === 'macos') addLine('CTRL-GUI q', 45);
          else addLine('GUI l', 45);
        } else if (act === 'desktop') {
          if (os === 'windows') addLine('GUI d', 45);
          else if (os === 'macos') addLine('F11', 45);
          else addLine('CTRL-ALT d', 45);
        } else if (act === 'screenshot') {
          if (os === 'windows') addLine('GUI-SHIFT s', 45);
          else if (os === 'macos') addLine('GUI-SHIFT 3', 45);
          else addLine('PRINTSCREEN', 45);
        } else if (act === 'mute') {
          addLine('MEDIA MUTE', 40);
        } else if (act === 'vol_up') {
          addLine('MEDIA VOLUME_UP', 40);
          addLine('REPEAT 4', 160);
        } else if (act === 'vol_down') {
          addLine('MEDIA VOLUME_DOWN', 40);
          addLine('REPEAT 4', 160);
        } else if (act === 'taskmgr') {
          if (os === 'windows') addLine('CTRL-SHIFT ESC', 45);
          else if (os === 'macos') {
            addLine('GUI SPACE', 45);
            addDelay(500);
            emitText('Activity Monitor', true);
          } else {
            openLinuxTerminal(800);
            emitText('top', true);
          }
        } else if (act === 'sleep') {
          addLine('MEDIA POWER', 45);
        }
        return;
      }

      case 'SMART_WINDOW': {
        const act = String(step.action || 'minimize');
        addSim(`[OKNO: ${act}]\n`);

        const mapWin = {
          close: 'ALT F4',
          maximize: 'GUI UP',
          minimize: 'GUI DOWN',
          snap_left: 'GUI LEFT',
          snap_right: 'GUI RIGHT',
          switch: 'ALT TAB',
          new_tab: 'CTRL t',
          close_tab: 'CTRL w',
          fullscreen: 'F11'
        };
        const mapMac = {
          close: 'GUI q',
          maximize: 'CTRL-GUI f',
          minimize: 'GUI m',
          snap_left: 'CTRL-GUI LEFT',
          snap_right: 'CTRL-GUI RIGHT',
          switch: 'GUI TAB',
          new_tab: 'GUI t',
          close_tab: 'GUI w',
          fullscreen: 'CTRL-GUI f'
        };
        const mapLin = {
          close: 'ALT F4',
          maximize: 'GUI UP',
          minimize: 'GUI h',
          snap_left: 'GUI LEFT',
          snap_right: 'GUI RIGHT',
          switch: 'ALT TAB',
          new_tab: 'CTRL t',
          close_tab: 'CTRL w',
          fullscreen: 'F11'
        };

        const table = os === 'macos' ? mapMac : (os === 'linux' ? mapLin : mapWin);
        addLine(table[act] || 'ALT TAB', 45);
        return;
      }

      case 'SMART_AUTO_LOGIN': {
        const f1 = String(step.field1 == null ? '' : step.field1);
        const f2 = String(step.field2 == null ? '' : step.field2);
        const tabs = clampInt(step.tabCount, 1, 10, 1);
        const stepDelay = clampInt(step.stepDelay, 0, 5000, 150);
        const pressEnter = step.pressEnter !== false;

        if (!f1 && !f2) {
          addWarn('Wypełnij przynajmniej jedno pole formularza.');
          return;
        }
        addSim(`[AUTO-FORMULARZ: pole 1 -> TAB×${tabs} -> pole 2${pressEnter ? ' -> ENTER' : ''}]\n`);

        if (f1) {
          emitText(f1, false);
          if (stepDelay > 0) addDelay(stepDelay);
        }
        if (tabs === 1) {
          addLine('TAB', 40);
        } else {
          addLine('TAB', 40);
          addLine(`REPEAT ${tabs - 1}`, 40 * (tabs - 1));
        }
        if (stepDelay > 0) addDelay(stepDelay);
        if (f2) {
          emitText(f2, pressEnter);
        } else if (pressEnter) {
          addLine('ENTER', 40);
        }
        return;
      }

      case 'SMART_NET_DIAG': {
        const mode = String(step.mode || 'network');
        const saveToFile = Boolean(step.saveToFile);
        addSim(`[DIAGNOSTYKA (${mode})${saveToFile ? ' -> plik' : ''}]\n`);

        if (os === 'windows') {
          const cmds = {
            basic:     'Get-ComputerInfo | Select-Object CsName,OsName,OsVersion,CsProcessors,CsTotalPhysicalMemory | Format-List',
            network:   'ipconfig /all | Select-String "Host|IPv4|Brama|Gateway|DNS"',
            storage:   'Get-PSDrive -PSProvider FileSystem | Format-Table Name,Used,Free -AutoSize',
            processes: 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,Id,CPU,WS | Format-Table -AutoSize'
          };
          const baseCmd = cmds[mode] || cmds.network;
          const finalCmd = saveToFile
            ? `${baseCmd} | Out-File "$env:USERPROFILE\\Desktop\\raport_pc.txt" -Encoding utf8; Start-Process "$env:USERPROFILE\\Desktop\\raport_pc.txt"`
            : baseCmd;
          runWinPs(finalCmd, { asAdmin: false, keepOpen: !saveToFile, minimized: saveToFile, waitMs: 1000 });
        } else if (os === 'macos') {
          const cmds = {
            basic:     'sw_vers && sysctl -n machdep.cpu.brand_string && uptime',
            network:   'ifconfig | grep "inet " && scutil --dns | head -n 20',
            storage:   'df -h',
            processes: 'ps aux | sort -nrk 3,3 | head -n 11'
          };
          const baseCmd = cmds[mode] || cmds.network;
          openMacTerminal(950);
          emitText(saveToFile ? `(${baseCmd}) > ~/Desktop/raport_pc.txt && open ~/Desktop/raport_pc.txt && exit` : baseCmd, true);
        } else {
          const cmds = {
            basic:     'uname -a && hostnamectl && uptime && free -h',
            network:   'ip -br a && ip r && cat /etc/resolv.conf',
            storage:   'df -h',
            processes: 'ps aux --sort=-%cpu | head -n 11'
          };
          const baseCmd = cmds[mode] || cmds.network;
          openLinuxTerminal(800);
          emitText(saveToFile ? `(${baseCmd}) > ~/Desktop/raport_pc.txt && xdg-open ~/Desktop/raport_pc.txt >/dev/null 2>&1 & exit` : baseCmd, true);
        }
        return;
      }

      default:
        addLine(`REM Nieznany inteligentny blok: ${step.type}`, 0);
    }
  }

  // Ekstrakcja telemetrii HID (klawisze + ruch/klik myszy) dla zaawansowanego symulatora
  function extractStepHidMeta(step, bodyLines) {
    const keys = [];
    let mouse = null;

    if (step.type === 'MOUSEMOVE') {
      mouse = { dx: clampInt(step.x, -127, 127, 0), dy: clampInt(step.y, -127, 127, 0), click: false, scroll: 0 };
      keys.push('MOUSE', `${mouse.dx},${mouse.dy}`);
      return { keys, mouse };
    }
    if (step.type === 'MOUSEACTION') {
      const act = String(step.action || 'LEFTCLICK').toUpperCase();
      mouse = {
        dx: 0,
        dy: 0,
        click: act !== 'MOUSESCROLL',
        scroll: act === 'MOUSESCROLL' ? clampInt(step.scroll, -127, 127, -3) : 0
      };
      keys.push(act === 'MOUSESCROLL' ? `SCROLL ${mouse.scroll}` : act);
      return { keys, mouse };
    }
    if (step.type === 'HOTKEY') {
      (Array.isArray(step.mods) ? step.mods : []).forEach((m) => keys.push(m));
      if (step.key) keys.push(String(step.key).toUpperCase());
      return { keys, mouse };
    }
    if (step.type === 'MEDIA') {
      keys.push('MEDIA', String(step.mediaKey || 'PLAY_PAUSE').toUpperCase());
      return { keys, mouse };
    }
    if (step.type === 'WAIT_FOR_BUTTON_PRESS') {
      keys.push('FLIPPER OK');
      return { keys, mouse };
    }
    if (step.type === 'DELAY') {
      keys.push(`WAIT ${clampInt(step.ms, 0, 600000, 500)}ms`);
      return { keys, mouse };
    }
    if (step.type === 'HOLD_RELEASE') {
      keys.push(step.mode === 'RELEASE' ? 'RELEASE' : 'HOLD', String(step.key || 'SHIFT').toUpperCase());
      return { keys, mouse };
    }
    if (step.type === 'ENTER') {
      keys.push('ENTER');
      return { keys, mouse };
    }

    // Dla Smart Blocks i STRING* — wyciągnij pierwszą akcję skrótu lub oznacz pisanie HID
    const first = (bodyLines && bodyLines[0]) || '';
    if (/^(GUI|CTRL|ALT|SHIFT)/i.test(first)) {
      first.split(/[\s-]+/).slice(0, 3).forEach((t) => keys.push(t.toUpperCase()));
    } else if (/^MEDIA\s+/i.test(first)) {
      first.split(/\s+/).slice(0, 2).forEach((t) => keys.push(t.toUpperCase()));
    }
    if (bodyLines.some((ln) => /^(STRING|STRINGLN|ALTSTRING)\s+/i.test(ln))) {
      keys.push('TYPE HID');
    }
    if (bodyLines.some((ln) => /^(STRINGLN|ENTER)\b/i.test(ln))) {
      if (!keys.includes('ENTER')) keys.push('ENTER');
    }

    return { keys: keys.slice(0, 4), mouse };
  }

  // =========================================================================
  // 7. GŁÓWNY KOMPILATOR DUCKYSCRIPT 1.0 + AUDYTOR SPRZĘTOWY (MIN. 40 ms)
  // =========================================================================
  function compileScript(state) {
    const dane = D();
    const fw = (dane && dane.FIRMWARES[state.firmware]) || {
      id: 'momentum', name: 'Momentum (BadKB)', bt: true, stringDelay: true, mouse: true, duckyLang: false, maxHoldKeys: 5
    };
    const h = state.header || {};

    const varMap = buildVarMap(state.variables);
    const missingVars = new Set();

    const lines = [];
    const simTimeline = [];
    const errors = [];
    const warnings = [];
    const stepWarnings = Object.create(null);

    const addStepWarn = (stepId, msg) => {
      if (!stepWarnings[stepId]) stepWarnings[stepId] = [];
      if (!stepWarnings[stepId].includes(msg)) stepWarnings[stepId].push(msg);
    };

    const pushLine = (text) => { lines.push(text); };

    // --- A. NAGŁÓWEK (BEZWZGLĘDNIE W LINII 1) ---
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
      pushLine(desc ? `ID ${vp || '046D:C31C'} ${desc}` : `ID ${vp || '046D:C31C'}`);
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
        warnings.push('Nagłówek Bluetooth: wpisz nazwę urządzenia (np. Logitech MX Keys) — wymagana do poprawnego parowania.');
      }
      pushLine(name ? `${cmd} ${mac || 'D4:6A:6A:12:34:56'} ${name}` : `${cmd} ${mac || 'D4:6A:6A:12:34:56'}`);
      deviceLabel = name || mac || 'BT HID';
    }

    if (fw.duckyLang && h.duckyLang) {
      pushLine(`DUCKY_LANG ${h.duckyLang}`);
    }

    let curDefDelay = 0;
    const globalDefDelay = clampInt(h.defaultDelay, 0, 10000, 0);
    if (globalDefDelay > 0) {
      curDefDelay = globalDefDelay;
      pushLine(`DEFAULT_DELAY ${globalDefDelay}`);
      if (globalDefDelay < SAFE_MIN_MS) {
        warnings.push(`Globalne DEFAULT_DELAY (${globalDefDelay} ms) jest poniżej zalecanych ${SAFE_MIN_MS} ms — Flipper Zero może gubić komendy.`);
      }
    }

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
        isWait: false,
        keys: [`INIT ${initDelay}ms`],
        mouse: null,
        simText: `[Inicjalizacja HID: ${initDelay} ms]\n`
      });
    }

    // --- B. KOMPILACJA KROKÓW (Z PODSTAWIANIEM ZMIENNYCH {{VAR}}) ---
    let curCharDelay = 20;
    let lastExecMs = 0;
    let lastExecStep = null;
    let firstActionChecked = false;
    let hasWaitButton = false;
    let rawPolishDetected = false;
    let altstringNonWin = false;
    const heldKeys = new Set();
    let maxHeldReached = 0;
    let holdOverflowFlag = false;

    const steps = Array.isArray(state.steps) ? state.steps : [];

    steps.forEach((rawStep, idx) => {
      const enabled = rawStep.enabled !== false;
      const stepMissingVars = new Set();
      const step = resolveStepVariables(rawStep, varMap, enabled ? stepMissingVars : null);

      if (enabled && stepMissingVars.size > 0) {
        stepMissingVars.forEach((v) => missingVars.add(v));
        const list = Array.from(stepMissingVars).map((v) => `{{${v}}}`).join(', ');
        addStepWarn(step.id, `Niezdefiniowana zmienna: ${list} — dodaj ją w panelu „Zmienne projektu”.`);
      }

      const opts = getStepOpts(step);
      const effPlMode = opts.plMode === 'inherit' ? state.plMode : opts.plMode;

      if (enabled && !isStepSupportedByFw(step, state.firmware)) {
        const msg = `Krok #${idx + 1} (${step.type}) nie jest wspierany przez ${fw.name}.`;
        warnings.push(msg);
        addStepWarn(step.id, msg);
      }

      if (enabled && opts.charDelay > 0 && opts.charDelay < SAFE_MIN_MS) {
        addStepWarn(step.id, `Tempo pisania ${opts.charDelay} ms jest poniżej bezpiecznego progu ${SAFE_MIN_MS} ms dla Flipper Zero.`);
      }

      if (enabled && effPlMode === 'altstring' && state.os !== 'windows') {
        altstringNonWin = true;
      }

      if (enabled && !firstActionChecked && step.type !== 'REM' && step.type !== 'DEFAULT_DELAY' && step.type !== 'DEFAULT_STRING_DELAY') {
        firstActionChecked = true;
        if (initDelay === 0 && opts.delayBefore === 0 && step.type !== 'DELAY' && step.type !== 'WAIT_FOR_BUTTON_PRESS') {
          warnings.push('Brak początkowego DELAY przed pierwszą akcją — ustaw 500–1000 ms w nagłówku, aby komputer rozpoznał Flippera.');
        }
      }

      if (
        enabled &&
        lastExecStep &&
        isWindowOpeningHotkey(lastExecStep) &&
        opts.delayBefore === 0 &&
        (step.type === 'STRING' || step.type === 'STRINGLN' || step.type === 'STRING_DELAY' || step.type === 'ENTER')
      ) {
        const msg = `Krok #${idx + 1}: brak DELAY po skrócie otwierającym okno — dodaj DELAY lub ustaw „Opóźnienie przed” w opcjach kafelka.`;
        warnings.push(msg);
        addStepWarn(step.id, 'Ustaw „Opóźnienie przed” (400–800 ms) w ustawieniach tego kafelka lub dodaj blok DELAY wyżej.');
      }

      const bodyLines = [];
      let bodyMs = 0;
      let bodySim = '';
      let isWait = false;

      const emitStringCore = (rawText, withEnter, explicitCharDelay = 0) => {
        const textVal = String(rawText == null ? '' : rawText);
        const parts = textVal.split(/\r?\n/);
        const oneShotDelay = explicitCharDelay > 0 ? explicitCharDelay : opts.charDelay;
        const charMs = oneShotDelay > 0 ? oneShotDelay : curCharDelay;

        parts.forEach((part, pIdx) => {
          const isLast = pIdx === parts.length - 1;
          const needEnter = withEnter || !isLast;

          if (effPlMode === 'ascii') {
            const ascii = transliteratePolish(part);
            if (oneShotDelay > 0) bodyLines.push(`STRING_DELAY ${oneShotDelay}`);
            bodyLines.push(`${needEnter ? 'STRINGLN' : 'STRING'} ${ascii}`);
            bodySim += ascii + (needEnter ? '\n' : '');
            bodyMs += ascii.length * charMs + curDefDelay;
          } else if (effPlMode === 'altstring') {
            if (oneShotDelay > 0) bodyLines.push(`STRING_DELAY ${oneShotDelay}`);
            bodyLines.push(`ALTSTRING ${part}`);
            bodySim += part;
            bodyMs += part.length * Math.max(charMs, SAFE_MIN_MS) + curDefDelay;
            if (needEnter) {
              bodyLines.push('ENTER');
              bodySim += '\n';
              bodyMs += SAFE_MIN_MS + curDefDelay;
            }
          } else {
            if (enabled && hasPolishChars(part)) rawPolishDetected = true;
            if (oneShotDelay > 0) bodyLines.push(`STRING_DELAY ${oneShotDelay}`);
            bodyLines.push(`${needEnter ? 'STRINGLN' : 'STRING'} ${part}`);
            bodySim += part + (needEnter ? '\n' : '');
            bodyMs += part.length * charMs + curDefDelay;
          }
        });
      };

      const isSmart = String(step.type || '').startsWith('SMART_');

      if (isSmart) {
        compileSmartStep(step, {
          os: state.os,
          emitText: (txt, enter) => emitStringCore(txt, enter, 0),
          addLine: (ln, ms = SAFE_MIN_MS) => {
            bodyLines.push(ln);
            bodyMs += ms + curDefDelay;
          },
          addDelay: (ms) => {
            const d = clampInt(ms, 0, 600000, 0);
            if (d > 0) {
              bodyLines.push(`DELAY ${d}`);
              bodyMs += d;
            }
          },
          addSim: (s) => { bodySim += s; },
          addWarn: (w) => {
            if (enabled) {
              warnings.push(`Krok #${idx + 1}: ${w}`);
              addStepWarn(step.id, w);
            }
          }
        });
      } else {
        switch (step.type) {
          case 'DELAY': {
            const ms = clampInt(step.ms, 0, 600000, 500);
            bodyLines.push(`DELAY ${ms}`);
            bodyMs += ms;
            if (enabled && ms > 0 && ms < SAFE_MIN_MS) {
              addStepWarn(step.id, `Opóźnienie ${ms} ms jest krótsze niż ${SAFE_MIN_MS} ms — Flipper może nie zdążyć obsłużyć poprzedniego klawisza.`);
            }
            break;
          }
          case 'DEFAULT_DELAY': {
            const ms = clampInt(step.ms, 0, 60000, 50);
            bodyLines.push(`DEFAULT_DELAY ${ms}`);
            if (enabled) {
              curDefDelay = ms;
              if (ms > 0 && ms < SAFE_MIN_MS) {
                addStepWarn(step.id, `DEFAULT_DELAY ${ms} ms jest poniżej bezpiecznego minimum ${SAFE_MIN_MS} ms.`);
              }
            }
            break;
          }
          case 'DEFAULT_STRING_DELAY': {
            const ms = clampInt(step.ms, 0, 5000, SAFE_MIN_MS);
            bodyLines.push(`DEFAULT_STRING_DELAY ${ms}`);
            if (enabled) {
              curCharDelay = Math.max(SAFE_MIN_MS, ms);
              if (ms > 0 && ms < SAFE_MIN_MS) {
                addStepWarn(step.id, `Tempo ${ms} ms może być za szybkie na Flipper Zero — zalecane minimum to ${SAFE_MIN_MS} ms.`);
              }
            }
            break;
          }
          case 'STRING': {
            if (!String(step.text || '').length && enabled) addStepWarn(step.id, 'Puste pole tekstowe.');
            emitStringCore(step.text, false, 0);
            break;
          }
          case 'STRINGLN': {
            if (!String(step.text || '').length && enabled) addStepWarn(step.id, 'Puste pole tekstowe.');
            if (enabled && lastExecStep && lastExecStep.type === 'HOTKEY' && state.os === 'windows') {
              const mods = Array.isArray(lastExecStep.mods) ? lastExecStep.mods : [];
              if (mods.includes('GUI') && String(lastExecStep.key || '').toLowerCase() === 'r' && String(step.text || '').length > 250) {
                addStepWarn(step.id, 'Uwaga: okno Uruchom (Win+R) ucina polecenia powyżej 259 znaków — użyj bloku „Polecenie konsoli”.');
              }
            }
            emitStringCore(step.text, true, 0);
            break;
          }
          case 'STRING_DELAY': {
            const d = clampInt(step.delay, 1, 5000, SAFE_MIN_MS);
            if (enabled && d < SAFE_MIN_MS) {
              addStepWarn(step.id, `STRING_DELAY ${d} ms jest poniżej bezpiecznych ${SAFE_MIN_MS} ms — ustaw co najmniej ${SAFE_MIN_MS} ms, aby Flipper nie gubił znaków.`);
            }
            emitStringCore(step.text, Boolean(step.pressEnter), d);
            break;
          }
          case 'HOTKEY': {
            const hk = formatHotkeyLine(step.mods, step.key);
            bodyLines.push(hk);
            bodySim = `[SKROT: ${hk}]\n`;
            bodyMs += 45 + curDefDelay;
            break;
          }
          case 'ENTER': {
            bodyLines.push('ENTER');
            bodySim = '\n';
            bodyMs += SAFE_MIN_MS + curDefDelay;
            break;
          }
          case 'MEDIA': {
            const mk = String(step.mediaKey || 'PLAY_PAUSE').trim().toUpperCase();
            bodyLines.push(`MEDIA ${mk}`);
            bodySim = `[MEDIA: ${mk}]\n`;
            bodyMs += SAFE_MIN_MS + curDefDelay;
            break;
          }
          case 'MOUSEMOVE': {
            const x = clampInt(step.x, -127, 127, 0);
            const y = clampInt(step.y, -127, 127, 0);
            bodyLines.push(`MOUSEMOVE ${x} ${y}`);
            bodySim = `[MYSZ: ruch X=${x}, Y=${y}]\n`;
            bodyMs += SAFE_MIN_MS + curDefDelay;
            break;
          }
          case 'MOUSEACTION': {
            const act = String(step.action || 'LEFTCLICK').toUpperCase();
            if (act === 'MOUSESCROLL') {
              const sc = clampInt(step.scroll, -127, 127, -3);
              bodyLines.push(`MOUSESCROLL ${sc}`);
              bodySim = `[MYSZ: scroll ${sc}]\n`;
            } else {
              bodyLines.push(act);
              bodySim = `[MYSZ: ${act}]\n`;
            }
            bodyMs += SAFE_MIN_MS + curDefDelay;
            break;
          }
          case 'HOLD_RELEASE': {
            const mode = step.mode === 'RELEASE' ? 'RELEASE' : 'HOLD';
            const key = String(step.key || 'SHIFT').trim() || 'SHIFT';
            bodyLines.push(`${mode} ${key}`);
            bodySim = `[${mode}: ${key}]\n`;
            bodyMs += SAFE_MIN_MS + curDefDelay;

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
            bodyLines.push(`REPEAT ${cnt}`);
            if (enabled) {
              if (!lastExecStep || lastExecStep.type === 'REPEAT' || lastExecStep.type === 'REM' || lastExecStep.type === 'DEFAULT_DELAY' || String(lastExecStep.type).startsWith('SMART_')) {
                const msg = `Krok #${idx + 1}: komenda REPEAT powtarza tylko jedną ostatnią linię. Do powtarzania całych bloków użyj ustawienia „Powtórz krok” na kafelku!`;
                warnings.push(msg);
                addStepWarn(step.id, 'Użyj ikony suwaków na kafelku powyżej, aby powtórzyć cały blok.');
              }
              bodyMs += lastExecMs * cnt;
              bodySim = `[POWTORZ x${cnt}]\n`;
            }
            break;
          }
          case 'WAIT_FOR_BUTTON_PRESS': {
            bodyLines.push('WAIT_FOR_BUTTON_PRESS');
            if (enabled) {
              hasWaitButton = true;
              isWait = true;
              bodySim = '[PAUZA: oczekiwanie na przycisk OK na Flipperze]\n';
            }
            break;
          }
          case 'ALTCHAR': {
            const code = String(step.code || '0169').replace(/[^0-9]/g, '');
            if (!code && enabled) addStepWarn(step.id, 'Podaj kod liczbowy Alt+Numpad (np. 0169 dla ©).');
            bodyLines.push(`ALTCHAR ${code || '0169'}`);
            bodySim = `[ALTCHAR: ${code || '0169'}]`;
            bodyMs += 45 + curDefDelay;
            if (enabled && state.os !== 'windows') {
              addStepWarn(step.id, 'ALTCHAR działa wyłącznie na Windows.');
            }
            break;
          }
          case 'GLOBE': {
            const gk = String(step.key || 'SPACE').trim() || 'SPACE';
            bodyLines.push(`GLOBE ${gk}`);
            bodySim = `[GLOBE+${gk}]\n`;
            bodyMs += SAFE_MIN_MS + curDefDelay;
            if (enabled && state.os !== 'macos') {
              addStepWarn(step.id, 'Klawisz GLOBE jest przeznaczony dla macOS / iPadOS.');
            }
            break;
          }
          case 'SYSRQ': {
            const sk = String(step.key || 's').trim().charAt(0) || 's';
            bodyLines.push(`SYSRQ ${sk}`);
            bodySim = `[LINUX SYSRQ: ${sk}]\n`;
            bodyMs += SAFE_MIN_MS + curDefDelay;
            if (enabled && state.os !== 'linux') {
              addStepWarn(step.id, 'Magic SYSRQ działa wyłącznie w systemie Linux.');
            }
            break;
          }
          case 'REM': {
            const remParts = String(step.text == null ? '' : step.text).split(/\r?\n/);
            remParts.forEach((p) => bodyLines.push(`REM ${p}`));
            break;
          }
          default: {
            bodyLines.push(`REM Nieznany krok: ${step.type}`);
            break;
          }
        }
      }

      // --- SKŁADANIE FINAŁOWYCH LINII KROKU Z UWZGLĘDNIENIEM opts ---
      const finalStepLines = [];
      let finalStepMs = 0;

      if (opts.note.trim()) {
        finalStepLines.push(`REM ${transliteratePolish(opts.note.trim())}`);
      }
      if (opts.delayBefore > 0) {
        finalStepLines.push(`DELAY ${opts.delayBefore}`);
        finalStepMs += opts.delayBefore;
      }

      const canUseNativeRepeat = (
        opts.repeat > 1 &&
        bodyLines.length === 1 &&
        opts.delayAfter === 0 &&
        step.type !== 'REM' &&
        step.type !== 'DEFAULT_DELAY' &&
        step.type !== 'DEFAULT_STRING_DELAY' &&
        step.type !== 'REPEAT' &&
        step.type !== 'HOLD_RELEASE'
      );

      if (canUseNativeRepeat) {
        finalStepLines.push(bodyLines[0]);
        finalStepLines.push(`REPEAT ${opts.repeat - 1}`);
        finalStepMs += bodyMs * opts.repeat;
      } else {
        for (let r = 0; r < opts.repeat; r++) {
          bodyLines.forEach((ln) => finalStepLines.push(ln));
          finalStepMs += bodyMs;
          if (opts.delayAfter > 0) {
            finalStepLines.push(`DELAY ${opts.delayAfter}`);
            finalStepMs += opts.delayAfter;
          }
        }
      }

      if (!enabled) {
        finalStepLines.forEach((ln) => pushLine(`REM [WYLACZONE] ${ln}`));
        return;
      }

      finalStepLines.forEach((ln) => pushLine(ln));
      totalMs += finalStepMs;

      if (step.type !== 'REM' && step.type !== 'DEFAULT_DELAY' && step.type !== 'DEFAULT_STRING_DELAY') {
        const previewLine = bodyLines[0] || finalStepLines[0] || step.type;
        const hidMeta = extractStepHidMeta(step, bodyLines);
        simTimeline.push({
          stepId: step.id,
          stepIndex: idx + 1,
          line: opts.repeat > 1 ? `${previewLine} (x${opts.repeat})` : previewLine,
          delayMs: finalStepMs,
          isWait,
          keys: hidMeta.keys,
          mouse: hidMeta.mouse,
          simText: opts.repeat > 1 && bodySim ? `${bodySim.trimEnd()} [x${opts.repeat}]\n` : bodySim
        });

        if (step.type !== 'REPEAT') {
          lastExecMs = bodyMs;
          lastExecStep = step;
        }
      }
    });

    // --- C. GLOBALNE KONTROLE AUDYTORA ---
    if (missingVars.size > 0) {
      warnings.push(`Niezdefiniowane zmienne w skrypcie: ${Array.from(missingVars).map((v) => `{{${v}}}`).join(', ')} — zdefiniuj je w panelu „Zmienne projektu”.`);
    }
    if (holdOverflowFlag) {
      errors.push(`Sprzętowy limit Flippera: wciśnięto jednocześnie ${maxHeldReached} klawiszy przez HOLD (maksymalnie 5). Dodaj RELEASE.`);
    }
    if (heldKeys.size > 0) {
      warnings.push(`Niezamknięte przytrzymanie HOLD dla: ${Array.from(heldKeys).join(', ')} — dodaj blok RELEASE na końcu skryptu.`);
    }
    if (altstringNonWin || (state.plMode === 'altstring' && state.os !== 'windows')) {
      warnings.push('Tryb polskich znaków ALTSTRING działa wyłącznie na Windows. Dla macOS i Linux wybierz ASCII lub UTF-8 (z układem pl-PL).');
    }
    if (rawPolishDetected && !(fw.duckyLang && h.duckyLang === 'pl')) {
      warnings.push('Wykryto polskie znaki w trybie UTF-8 — pamiętaj, aby w aplikacji BadUSB/BadKB na Flipperze ustawić układ pl-PL (albo przełącz na ASCII).');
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
  // 8. KOLOROWANIE SKŁADNI DUCKYSCRIPT
  // =========================================================================
  const HEADER_CMDS = new Set(['ID', 'BT_ID', 'BLE_ID', 'DUCKY_LANG']);
  const TIME_CMDS = new Set([
    'DELAY', 'DEFAULT_DELAY', 'DEFAULTDELAY',
    'DEFAULT_STRING_DELAY', 'DEFAULTSTRINGDELAY',
    'STRING_DELAY', 'STRINGDELAY', 'WAIT_FOR_BUTTON_PRESS'
  ]);
  const TEXT_CMDS = new Set(['STRING', 'STRINGLN', 'ALTSTRING', 'ALTCHAR', 'ALTCODE']);

  function highlightDuckyHtml(text) {
    if (!text || !text.trim()) {
      return '<span class="tok-rem">REM Pusty skrypt — dodaj narzędzie, blok akcji lub makro z lewego panelu</span>';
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
  // 9. ZAAWANSOWANY SYMULATOR (PRĘDKOŚĆ 0.5x/1x/2x, PAUZA, KROK +1, WAIT OK)
  // =========================================================================
  function createSimulator(compiled, hooks = {}) {
    let stopped = false;
    let paused = false;
    let waitingOk = false;
    let speed = Math.max(0.25, Math.min(4, Number(hooks.speed) || 1));
    let timerId = null;

    const timeline = (compiled && compiled.simTimeline) || [];
    let idx = 0;
    let buffer = '';
    let mouseX = 0;
    let mouseY = 0;

    function notifyState() {
      if (typeof hooks.onStateChange === 'function') {
        hooks.onStateChange({ paused, waitingOk, speed, stopped });
      }
    }

    function clearPendingTimer() {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    }

    function stop(completed = false) {
      if (stopped) return;
      stopped = true;
      paused = false;
      waitingOk = false;
      clearPendingTimer();
      notifyState();
      if (typeof hooks.onDone === 'function') hooks.onDone(completed, buffer);
    }

    function executeCurrentStep(singleStepMode = false) {
      if (stopped) return;
      if (idx >= timeline.length) {
        stop(true);
        return;
      }

      const item = timeline[idx];
      const pct = Math.round(((idx + 1) / Math.max(1, timeline.length)) * 100);
      if (item.simText) buffer += item.simText;

      if (item.mouse) {
        mouseX = Math.max(-100, Math.min(100, mouseX + (item.mouse.dx || 0)));
        mouseY = Math.max(-100, Math.min(100, mouseY + (item.mouse.dy || 0)));
      }

      idx += 1;

      if (typeof hooks.onStep === 'function') {
        hooks.onStep({
          stepId: item.stepId,
          stepIndex: item.stepIndex,
          totalSteps: timeline.length,
          line: item.line,
          pct,
          output: buffer,
          keys: item.keys || [],
          mouse: {
            x: mouseX,
            y: mouseY,
            click: Boolean(item.mouse && item.mouse.click),
            scroll: item.mouse ? (item.mouse.scroll || 0) : 0
          },
          isWait: Boolean(item.isWait),
          accelerated: item.delayMs > 2000
        });
      }

      // Obsługa fizycznego WAIT_FOR_BUTTON_PRESS — czeka na kliknięcie OK
      if (item.isWait && !singleStepMode) {
        waitingOk = true;
        clearPendingTimer();
        notifyState();
        if (typeof hooks.onWaitButton === 'function') hooks.onWaitButton(item);
        return;
      }

      if (idx >= timeline.length) {
        const endWait = Math.round(280 / speed);
        timerId = setTimeout(() => stop(true), endWait);
        return;
      }

      if (singleStepMode || paused) {
        return;
      }

      let baseWaitMs = 260;
      if (item.delayMs > 0) baseWaitMs = Math.max(180, Math.min(900, Math.round(item.delayMs * 0.44)));
      const scaledWait = Math.max(85, Math.round(baseWaitMs / speed));
      timerId = setTimeout(() => executeCurrentStep(false), scaledWait);
    }

    function pause() {
      if (stopped || paused) return;
      paused = true;
      clearPendingTimer();
      notifyState();
    }

    function resume() {
      if (stopped || (!paused && !waitingOk)) return;
      paused = false;
      waitingOk = false;
      notifyState();
      timerId = setTimeout(() => executeCurrentStep(false), 90);
    }

    function togglePause() {
      if (waitingOk) {
        confirmWaitOk();
      } else if (paused) {
        resume();
      } else {
        pause();
      }
    }

    function confirmWaitOk() {
      if (stopped || !waitingOk) return;
      waitingOk = false;
      notifyState();
      if (!paused) {
        timerId = setTimeout(() => executeCurrentStep(false), 90);
      }
    }

    function stepOnce() {
      if (stopped) return;
      clearPendingTimer();
      waitingOk = false;
      paused = true;
      notifyState();
      executeCurrentStep(true);
    }

    function setSpeed(nextSpeed) {
      speed = Math.max(0.25, Math.min(4, Number(nextSpeed) || 1));
      notifyState();
    }

    if (timeline.length === 0) {
      setTimeout(() => stop(true), 50);
    } else {
      timerId = setTimeout(() => executeCurrentStep(false), 120);
    }

    return {
      stop: () => stop(false),
      pause,
      resume,
      togglePause,
      stepOnce,
      confirmWaitOk,
      setSpeed,
      getStatus: () => ({ paused, waitingOk, speed, stopped })
    };
  }

  // =========================================================================
  // 10. IMPORT .TXT (DUCKYSCRIPT) ORAZ .JSON (V1 / V2 / V3)
  // =========================================================================
  function parseDuckyTxt(rawText, currentHeader = {}) {
    const dane = D();
    const mk = (type, patch) => (dane ? dane.createStepData(type, patch) : Object.assign({ type, enabled: true, opts: {} }, patch));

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

      if (trimmed.startsWith(WATERMARK_PREFIX) || trimmed === VISIBLE_SIGNATURE) {
        continue;
      }

      const sp = trimmed.indexOf(' ');
      const cmd = (sp === -1 ? trimmed : trimmed.slice(0, sp)).toUpperCase();
      const arg = sp === -1 ? '' : trimmed.slice(sp + 1);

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

      if (cmd === 'STRING_DELAY' || cmd === 'STRINGDELAY') {
        const inlineMatch = arg.trim().match(/^(\d+)\s+(.+)$/);
        if (inlineMatch) {
          steps.push(mk('STRING_DELAY', { delay: parseInt(inlineMatch[1], 10), text: inlineMatch[2], pressEnter: false }));
        } else {
          pendingStringDelay = clampInt(arg, 1, 5000, SAFE_MIN_MS);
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
        steps.push(mk('DEFAULT_STRING_DELAY', { ms: clampInt(arg, 0, 5000, SAFE_MIN_MS) }));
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
    const compiled = compileScript(state);
    const meta = buildWatermarkMeta(state, compiled.text);
    return JSON.stringify({
      signature: PROJECT_SIG,
      watermark: meta,
      exportedAt: meta.iso,
      authorTool: `MECEPY BadUSB / BadKB Studio v${STUDIO_VERSION} (${STUDIO_NAME})`,
      firmware: state.firmware,
      os: state.os,
      plMode: state.plMode,
      filename: state.filename,
      header: state.header,
      variables: normalizeVariables(state.variables),
      steps: state.steps
    }, null, 2);
  }

  function parseProjectJson(rawText) {
    try {
      const obj = JSON.parse(String(rawText || ''));
      if (!obj || !LEGACY_SIGS.has(obj.signature) || !Array.isArray(obj.steps)) {
        return { ok: false, reason: 'Ten plik .json nie jest projektem MECEPY BadUSB.' };
      }
      return { ok: true, data: obj };
    } catch (_e) {
      return { ok: false, reason: 'Nieprawidłowy format JSON.' };
    }
  }

  // =========================================================================
  // 11. EKSPORT PLIKÓW (.TXT, MULTI-OS 3×.TXT, .JSON) I SLOTY W LOCALSTORAGE
  // =========================================================================
  function triggerBrowserDownload(contentStr, fullFilename, mime) {
    const normalized = String(contentStr || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const bytes = new TextEncoder().encode(normalized);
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

  function downloadMultiOsBundle(state) {
    const baseName = sanitizeFilename(state.filename);
    const targets = ['windows', 'macos', 'linux'];
    const generated = [];

    targets.forEach((targetOs, idx) => {
      const clonedState = Object.assign({}, state, {
        os: targetOs,
        filename: `${baseName}_${targetOs}`
      });
      const compiled = compileScript(clonedState);
      if (!compiled.text.trim()) return;
      const exportPayload = buildExportScript(clonedState, compiled);
      const fname = `${baseName}_${targetOs}.txt`;
      generated.push(fname);
      setTimeout(() => {
        triggerBrowserDownload(exportPayload, fname, 'text/plain;charset=utf-8');
      }, idx * 280);
    });

    return generated;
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
        variables: normalizeVariables(state.variables),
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
    SAFE_MIN_MS,
    STUDIO_NAME,
    STUDIO_URL,
    VISIBLE_SIGNATURE,
    WATERMARK_PREFIX,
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
    normalizeVariables,
    getStepOpts,
    hasCustomOpts,
    getStepOptBadges,
    buildWatermarkMeta,
    buildExportScript,
    decodeWatermark,
    verifyWatermark,
    inspectKeyboardLayout,
    compileScript,
    highlightDuckyHtml,
    createSimulator,
    parseDuckyTxt,
    serializeProjectJson,
    parseProjectJson,
    downloadTxtFile,
    downloadMultiOsBundle,
    downloadJsonFile,
    listSavedSlots,
    saveSlot,
    deleteSlot
  });
})();
