/* ==========================================================================
   MECEPY BadUSB / BadKB Studio — Moduł Komunikacji USB (Web Serial API)
   Plik: badusb-serial.js (Etap 6/9 v2.0 — Bezpośrednie wgrywanie skryptów
   do /ext/badusb/, odczyt listy plików, wczytywanie i usuwanie z SD Flippera)
   Obsługuje: Flipper Zero OFW, Momentum, Unleashed (USB CDC CLI)
   Autor: Mecepy (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBSerial
   ========================================================================== */
(function () {
  'use strict';

  // Identyfikatory sprzętowe USB Flipper Zero (STM32 Virtual COM Port)
  const FLIPPER_USB_VID = 0x0483;
  const FLIPPER_USB_PID = 0x5740;
  const BAUD_RATE = 230400;
  const BADUSB_DIR = '/ext/badusb';
  const WRITE_CHUNK_SIZE = 1024;
  const CLI_PROMPT = '>: ';

  // eslint-disable-next-line no-control-regex
  const RE_ANSI = /\x1b\[[0-9;]*[a-zA-Z]/g;

  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8');

  // =========================================================================
  // 1. STAN POŁĄCZENIA I SUBSKRYPCJE ZDARZEŃ
  // =========================================================================
  let port = null;
  let reader = null;
  let writer = null;
  let readingLoopActive = false;
  let connected = false;
  let busy = false;
  let deviceInfo = null;

  let rxBuffer = '';
  let pendingWaiter = null;

  const statusListeners = new Set();
  const logListeners = new Set();

  function emitStatus(extra = {}) {
    const payload = Object.assign({
      connected,
      busy,
      error: null,
      deviceInfo
    }, extra);
    statusListeners.forEach((fn) => {
      try { fn(payload); } catch (_e) {}
    });
  }

  function emitLog(msg, level = 'info') {
    const now = new Date();
    const ts = [
      String(now.getHours()).padStart(2, '0'),
      String(now.getMinutes()).padStart(2, '0'),
      String(now.getSeconds()).padStart(2, '0')
    ].join(':');
    const line = `[${ts}] ${msg}`;
    logListeners.forEach((fn) => {
      try { fn(line, level); } catch (_e) {}
    });
  }

  function onStatusChange(fn) {
    if (typeof fn === 'function') statusListeners.add(fn);
    return () => statusListeners.delete(fn);
  }

  function onLog(fn) {
    if (typeof fn === 'function') logListeners.add(fn);
    return () => logListeners.delete(fn);
  }

  // =========================================================================
  // 2. SPRAWDZANIE WSPARCIA PRZEGLĄDARKI
  // =========================================================================
  function isSupported() {
    if (!window.isSecureContext) {
      return {
        ok: false,
        reason: 'Web Serial API wymaga bezpiecznego połączenia HTTPS (np. mecepy.github.io) lub localhost.'
      };
    }
    if (!('serial' in navigator) || !navigator.serial) {
      return {
        ok: false,
        reason: 'Twoja przeglądarka nie obsługuje Web Serial API. Użyj Chrome, Edge, Opera lub Brave na komputerze (na iOS/Android pobierz plik .txt i wgraj przez aplikację Flipper).'
      };
    }
    return { ok: true, reason: '' };
  }

  function formatCliPath(fullPath) {
    const clean = String(fullPath || '').replace(/"/g, '');
    return /\s/.test(clean) ? `"${clean}"` : clean;
  }

  function sanitizeSdFilename(name) {
    let clean = String(name || 'payload.txt').trim();
    clean = clean.replace(/[\\/:*?"<>|\r\n]/g, '_');
    if (!/\.txt$/i.test(clean)) clean += '.txt';
    return clean;
  }

  // =========================================================================
  // 3. ODCZYT STRUMIENIA RX I OCZEKIWANIE NA ZNAK ZACHĘTY / TOKEN
  // =========================================================================
  function checkPendingWaiter() {
    if (!pendingWaiter) return;
    const matchIdx = rxBuffer.indexOf(pendingWaiter.token);
    if (matchIdx === -1) return;

    const w = pendingWaiter;
    pendingWaiter = null;
    clearTimeout(w.timer);

    const endIdx = matchIdx + w.token.length;
    const captured = rxBuffer.slice(0, matchIdx);
    rxBuffer = rxBuffer.slice(endIdx);
    w.resolve(captured);
  }

  function waitForToken(token, timeoutMs = 5500) {
    return new Promise((resolve, reject) => {
      if (!connected) {
        reject(new Error('Urządzenie zostało rozłączone.'));
        return;
      }

      const existingIdx = rxBuffer.indexOf(token);
      if (existingIdx !== -1) {
        const captured = rxBuffer.slice(0, existingIdx);
        rxBuffer = rxBuffer.slice(existingIdx + token.length);
        resolve(captured);
        return;
      }

      if (pendingWaiter) {
        clearTimeout(pendingWaiter.timer);
        pendingWaiter.reject(new Error('Przerwano poprzednie oczekiwanie na odpowiedź CLI.'));
        pendingWaiter = null;
      }

      const timer = setTimeout(() => {
        if (pendingWaiter && pendingWaiter.timer === timer) {
          pendingWaiter = null;
          reject(new Error(`Przekroczono czas oczekiwania na odpowiedź Flippera (${timeoutMs} ms). Sprawdź, czy na Flipperze nie jest otwarta aplikacja blokująca CLI.`));
        }
      }, timeoutMs);

      pendingWaiter = { token, resolve, reject, timer };
    });
  }

  async function startReadLoop() {
    if (!port || !port.readable || readingLoopActive) return;
    readingLoopActive = true;

    try {
      reader = port.readable.getReader();
      while (readingLoopActive) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          const textChunk = decoder.decode(value, { stream: true }).replace(RE_ANSI, '');
          rxBuffer += textChunk;
          // Zabezpieczenie przed przepełnieniem bufora przy długim stanie bezczynności
          if (rxBuffer.length > 512 * 1024) {
            rxBuffer = rxBuffer.slice(-256 * 1024);
          }
          checkPendingWaiter();
        }
      }
    } catch (err) {
      if (connected) {
        emitLog(`Przerwano odczyt USB: ${err && err.message ? err.message : String(err)}`, 'err');
      }
    } finally {
      readingLoopActive = false;
      try {
        if (reader) {
          reader.releaseLock();
          reader = null;
        }
      } catch (_e) {}
    }
  }

  async function writeRawBytes(uint8) {
    if (!port || !port.writable) {
      throw new Error('Port USB nie jest gotowy do zapisu.');
    }
    writer = port.writable.getWriter();
    try {
      await writer.write(uint8);
    } finally {
      try { writer.releaseLock(); } catch (_e) {}
      writer = null;
    }
  }

  async function writeText(str) {
    await writeRawBytes(encoder.encode(str));
  }

  function stripEchoedCommand(rawResp, sentCmd) {
    let text = String(rawResp || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const firstNl = text.indexOf('\n');
    if (firstNl !== -1) {
      const firstLine = text.slice(0, firstNl).trim();
      if (firstLine === sentCmd.trim() || firstLine.endsWith(sentCmd.trim())) {
        text = text.slice(firstNl + 1);
      }
    }
    return text.replace(/\n+$/, '');
  }

  async function sendCliCommand(cmd, timeoutMs = 6000) {
    if (!connected || !port) {
      throw new Error('Najpierw połącz Flipper Zero po kablu USB.');
    }
    rxBuffer = '';
    const waitPromise = waitForToken(CLI_PROMPT, timeoutMs);
    await writeText(`${cmd}\r\n`);
    const raw = await waitPromise;
    return stripEchoedCommand(raw, cmd);
  }

  async function withLock(taskFn) {
    if (busy) {
      throw new Error('Trwa inna operacja USB — zaczekaj chwilę.');
    }
    busy = true;
    emitStatus();
    try {
      return await taskFn();
    } finally {
      busy = false;
      emitStatus();
    }
  }

  // =========================================================================
  // 4. POŁĄCZENIE I ROZŁĄCZENIE Z FLIPPER ZERO
  // =========================================================================
  function parseDeviceInfo(rawText) {
    const info = {
      name: 'Flipper Zero',
      firmware: 'OFW / BadKB',
      version: '',
      hardware: ''
    };
    const lines = String(rawText || '').split('\n');
    const map = Object.create(null);

    lines.forEach((ln) => {
      const idx = ln.indexOf(':');
      if (idx === -1) return;
      const k = ln.slice(0, idx).trim().toLowerCase();
      const v = ln.slice(idx + 1).trim();
      if (k) map[k] = v;
    });

    if (map.hardware_name) info.name = map.hardware_name;
    if (map.firmware_origin_fork) info.firmware = map.firmware_origin_fork;
    if (map.firmware_version) info.version = map.firmware_version;
    else if (map.firmware_branch) info.version = map.firmware_branch;
    if (map.hardware_model) info.hardware = map.hardware_model;

    return info;
  }

  async function connect(options = {}) {
    const sup = isSupported();
    if (!sup.ok) {
      emitLog(sup.reason, 'err');
      throw new Error(sup.reason);
    }

    if (connected) {
      return deviceInfo;
    }

    return withLock(async () => {
      try {
        emitLog('Otwieranie okna wyboru portu USB Flipper Zero...');
        const reqOpts = options.anyPort
          ? {}
          : { filters: [{ usbVendorId: FLIPPER_USB_VID, usbProductId: FLIPPER_USB_PID }] };

        port = await navigator.serial.requestPort(reqOpts);
      } catch (err) {
        if (err && err.name === 'NotFoundError') {
          emitLog('Anulowano wybór portu USB.');
          throw new Error('Nie wybrano urządzenia Flipper Zero.');
        }
        throw err;
      }

      try {
        await port.open({ baudRate: BAUD_RATE });
      } catch (err) {
        port = null;
        const msg = 'Nie udało się otworzyć portu USB. Zamknij qFlipper, Flipper Lab lub inne karty korzystające z Flippera i spróbuj ponownie.';
        emitLog(msg, 'err');
        emitStatus({ error: msg });
        throw new Error(msg);
      }

      connected = true;
      rxBuffer = '';
      startReadLoop();

      // Wywołanie znaku zachęty CLI (Flipper odpowiada >: )
      try {
        emitLog('Synchronizacja konsoli Flipper CLI...');
        // Mała pauza na ewentualny baner powitalny po otwarciu CDC
        await new Promise((r) => setTimeout(r, 180));
        if (!rxBuffer.includes(CLI_PROMPT)) {
          const pWait = waitForToken(CLI_PROMPT, 4500);
          await writeText('\r\n');
          await pWait;
        } else {
          rxBuffer = '';
        }

        const rawInfo = await sendCliCommand('device_info', 5500);
        deviceInfo = parseDeviceInfo(rawInfo);
        emitLog(`Połączono z: ${deviceInfo.name} (${deviceInfo.firmware}${deviceInfo.version ? ' ' + deviceInfo.version : ''})`, 'ok');
        emitStatus();
        return deviceInfo;
      } catch (err) {
        await forceCloseInternal();
        const msg = err && err.message ? err.message : 'Brak odpowiedzi CLI z Flipper Zero.';
        emitLog(msg, 'err');
        emitStatus({ error: msg });
        throw new Error(msg);
      }
    });
  }

  async function forceCloseInternal() {
    readingLoopActive = false;
    connected = false;
    deviceInfo = null;

    if (pendingWaiter) {
      clearTimeout(pendingWaiter.timer);
      pendingWaiter.reject(new Error('Połączenie USB zostało zamknięte.'));
      pendingWaiter = null;
    }

    try {
      if (reader) {
        await reader.cancel();
        reader.releaseLock();
        reader = null;
      }
    } catch (_e) {}

    try {
      if (writer) {
        writer.releaseLock();
        writer = null;
      }
    } catch (_e) {}

    try {
      if (port) {
        await port.close();
      }
    } catch (_e) {}

    port = null;
    rxBuffer = '';
    emitStatus();
  }

  async function disconnect() {
    if (!port && !connected) return;
    emitLog('Rozłączanie Flipper Zero...');
    await forceCloseInternal();
    emitLog('Rozłączono port USB.');
  }

  // Reakcja na fizyczne wyjęcie kabla USB-C
  if ('serial' in navigator && navigator.serial && typeof navigator.serial.addEventListener === 'function') {
    navigator.serial.addEventListener('disconnect', (ev) => {
      if (port && ev.target === port) {
        emitLog('Wykryto odłączenie kabla USB Flipper Zero.', 'warn');
        forceCloseInternal();
      }
    });
  }

  // =========================================================================
  // 5. OPERACJE NA KARCIE SD FLIPPERA (/ext/badusb/)
  // =========================================================================
  async function ensureBadUsbDirInternal() {
    const out = await sendCliCommand(`storage mkdir ${BADUSB_DIR}`, 5000);
    if (out && /error/i.test(out) && !/exist/i.test(out)) {
      throw new Error(`Nie udało się przygotować katalogu ${BADUSB_DIR}: ${out}`);
    }
  }

  async function listBadUsbFiles() {
    return withLock(async () => {
      emitLog(`Odczyt katalogu ${BADUSB_DIR}...`);
      let out = await sendCliCommand(`storage list ${BADUSB_DIR}`, 6500);

      if (/not exist|no such/i.test(out)) {
        await ensureBadUsbDirInternal();
        out = await sendCliCommand(`storage list ${BADUSB_DIR}`, 6500);
      }

      if (/storage error/i.test(out) && !/empty/i.test(out)) {
        throw new Error(`Błąd odczytu SD: ${out.trim()}`);
      }

      const files = [];
      String(out || '').split('\n').forEach((line) => {
        const t = line.trim();
        if (!t || !t.startsWith('[F]')) return;
        const m = t.match(/^\[F\]\s+(.+?)\s+(\d+)b$/i);
        if (m) {
          files.push({
            name: m[1].trim(),
            size: parseInt(m[2], 10) || 0,
            path: `${BADUSB_DIR}/${m[1].trim()}`
          });
        } else {
          const fallbackName = t.replace(/^\[F\]\s+/, '').trim();
          if (fallbackName) {
            files.push({
              name: fallbackName,
              size: 0,
              path: `${BADUSB_DIR}/${fallbackName}`
            });
          }
        }
      });

      files.sort((a, b) => a.name.localeCompare(b.name, 'pl', { sensitivity: 'base' }));
      emitLog(`Znaleziono plików w ${BADUSB_DIR}: ${files.length}`, 'ok');
      return files;
    });
  }

  async function uploadScript(filename, contentStr) {
    const normalized = String(contentStr || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const bytes = encoder.encode(normalized); // Czyste UTF-8 bez BOM, LF

    if (bytes.byteLength === 0) {
      throw new Error('Skrypt jest pusty — nie ma czego wgrać.');
    }

    const safeName = sanitizeSdFilename(filename);
    const fullPath = `${BADUSB_DIR}/${safeName}`;
    const cliPath = formatCliPath(fullPath);

    return withLock(async () => {
      emitLog(`Przygotowywanie zapisu ${fullPath} (${bytes.byteLength} B)...`);
      await ensureBadUsbDirInternal();

      // Usuwamy ewentualny istniejący plik, bo write_chunk dopisuje bajty na końcu
      await sendCliCommand(`storage remove ${cliPath}`, 5000);

      let offset = 0;
      let chunkNo = 0;
      const totalChunks = Math.ceil(bytes.byteLength / WRITE_CHUNK_SIZE);

      while (offset < bytes.byteLength) {
        const end = Math.min(offset + WRITE_CHUNK_SIZE, bytes.byteLength);
        const slice = bytes.subarray(offset, end);
        chunkNo += 1;

        rxBuffer = '';
        const readyPromise = waitForToken('Ready', 6000);
        await writeText(`storage write_chunk ${cliPath} ${slice.byteLength}\r\n`);
        await readyPromise;

        // Zapis dokładnych bajtów po otrzymaniu „Ready”
        const donePromise = waitForToken(CLI_PROMPT, 8000);
        await writeRawBytes(slice);
        const chunkResp = await donePromise;

        if (/storage error/i.test(chunkResp)) {
          throw new Error(`Błąd zapisu na karcie SD (blok ${chunkNo}/${totalChunks}): ${chunkResp.trim()}`);
        }

        offset = end;
        if (totalChunks > 1) {
          emitLog(`Wysłano blok ${chunkNo}/${totalChunks} (${offset}/${bytes.byteLength} B)...`);
        }
      }

      emitLog(`Zapisano pomyślnie: ${fullPath} (${bytes.byteLength} B, UTF-8 LF).`, 'ok');
      return { path: fullPath, name: safeName, bytes: bytes.byteLength };
    });
  }

  async function readScript(filename) {
    const safeName = sanitizeSdFilename(filename);
    const fullPath = `${BADUSB_DIR}/${safeName}`;
    const cliPath = formatCliPath(fullPath);

    return withLock(async () => {
      emitLog(`Wczytywanie ${fullPath} z karty SD...`);
      const raw = await sendCliCommand(`storage read ${cliPath}`, 8500);

      if (/storage error/i.test(raw)) {
        throw new Error(`Nie udało się odczytać pliku: ${raw.trim()}`);
      }

      // Format odpowiedzi Flippera: "Size: 123\n<zawartość pliku>"
      let content = raw;
      const sizeMatch = content.match(/^Size:\s*\d+\n/);
      if (sizeMatch) {
        content = content.slice(sizeMatch[0].length);
      }

      emitLog(`Wczytano ${safeName} (${content.length} znaków).`, 'ok');
      return { name: safeName, path: fullPath, content };
    });
  }

  async function deleteScript(filename) {
    const safeName = sanitizeSdFilename(filename);
    const fullPath = `${BADUSB_DIR}/${safeName}`;
    const cliPath = formatCliPath(fullPath);

    return withLock(async () => {
      emitLog(`Usuwanie ${fullPath} z karty SD...`);
      const out = await sendCliCommand(`storage remove ${cliPath}`, 5500);
      if (/storage error/i.test(out)) {
        throw new Error(`Nie udało się usunąć pliku: ${out.trim()}`);
      }
      emitLog(`Usunięto plik: ${fullPath}`, 'ok');
    });
  }

  window.BadUSBSerial = Object.freeze({
    BADUSB_DIR,
    isSupported,
    isConnected: () => connected,
    isBusy: () => busy,
    getDeviceInfo: () => deviceInfo,
    onStatusChange,
    onLog,
    connect,
    disconnect,
    listBadUsbFiles,
    uploadScript,
    readScript,
    deleteScript
  });
})();
