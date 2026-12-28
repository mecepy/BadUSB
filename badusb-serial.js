/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v3.0 — Klient Web Serial API (Flipper Zero)
   Plik: badusb-serial.js (Etap 10/12 v3.0 — Komunikacja USB CDC CLI,
   wgrywanie skryptów przez storage write_chunk, podgląd/odczyt/usuwanie z SD
   oraz diagnostyka fizycznego Flippera: power info + storage info /ext)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBSerial
   ========================================================================== */
(function () {
  'use strict';

  const FLIPPER_USB_VENDOR = 0x0483; // STMicroelectronics (Flipper Zero USB CDC)
  const BAUD_RATE = 115200;
  const CHUNK_SIZE = 1024;
  const BADUSB_DIR = '/ext/badusb';
  const PROMPT_RE = />:\s*$/;
  const ANSI_RE = /\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g;

  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder('utf-8', { fatal: false });

  // =========================================================================
  // 1. STAN POŁĄCZENIA, BUFOR ODCZYTU I LISTENERY
  // =========================================================================
  let port = null;
  let reader = null;
  let writer = null;
  let readLoopActive = false;
  let connected = false;
  let busy = false;
  let lastError = '';

  let deviceInfo = null;
  let hwTelemetry = {
    battery: null,
    storage: null,
    updatedAt: null
  };
  let lastSdFiles = [];

  // Bufor strumienia przychodzącego z portu szeregowego
  let rxBytes = new Uint8Array(0);
  let rxWaiters = [];

  const statusListeners = new Set();
  const logListeners = new Set();

  function emitLog(msg) {
    const now = new Date();
    const ts = [
      String(now.getHours()).padStart(2, '0'),
      String(now.getMinutes()).padStart(2, '0'),
      String(now.getSeconds()).padStart(2, '0')
    ].join(':');
    const line = `[${ts}] ${msg}`;
    logListeners.forEach((fn) => {
      try { fn(line); } catch (_e) {}
    });
  }

  function emitStatus() {
    const snap = {
      connected,
      busy,
      error: lastError,
      deviceInfo: deviceInfo ? Object.assign({}, deviceInfo) : null,
      telemetry: {
        battery: hwTelemetry.battery ? Object.assign({}, hwTelemetry.battery) : null,
        storage: hwTelemetry.storage ? Object.assign({}, hwTelemetry.storage) : null,
        updatedAt: hwTelemetry.updatedAt
      },
      sdFilesCount: lastSdFiles.length
    };
    statusListeners.forEach((fn) => {
      try { fn(snap); } catch (_e) {}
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
  // 2. SPRAWDZANIE WSPARCIA WEB SERIAL API I FORMATOWANIE
  // =========================================================================
  function isSupported() {
    if (!window.isSecureContext) {
      return {
        ok: false,
        reason: 'Web Serial API wymaga bezpiecznego połączenia HTTPS lub localhost.'
      };
    }
    if (!('serial' in navigator) || !navigator.serial) {
      return {
        ok: false,
        reason: 'Twoja przeglądarka nie obsługuje Web Serial API. Użyj Chrome, Edge, Opera lub Brave na komputerze (lub pobierz plik .txt ręcznie).'
      };
    }
    return { ok: true, reason: '' };
  }

  function sanitizeBadUsbFilename(name) {
    const clean = String(name || 'payload')
      .trim()
      .replace(/\.txt$/i, '')
      .replace(/[^a-zA-Z0-9_\-.]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '');
    return `${clean || 'payload'}.txt`;
  }

  function formatSizeKiB(kib) {
    const val = Number(kib);
    if (!Number.isFinite(val) || val < 0) return '--';
    if (val >= 1024 * 1024) return `${(val / (1024 * 1024)).toFixed(2)} GB`;
    if (val >= 1024) return `${(val / 1024).toFixed(1)} MB`;
    return `${Math.round(val)} KB`;
  }

  function stripAnsi(str) {
    return String(str || '').replace(ANSI_RE, '');
  }

  // =========================================================================
  // 3. NISKOPOZIOMOWA PĘTLA ODCZYTU I WYSYŁANIA KOMEND CLI
  // =========================================================================
  function appendRxBytes(chunk) {
    if (!chunk || chunk.length === 0) return;
    const merged = new Uint8Array(rxBytes.length + chunk.length);
    merged.set(rxBytes, 0);
    merged.set(chunk, rxBytes.length);
    // Zabezpieczenie przed niekontrolowanym rozrostem bufora w spoczynku (maks. 256 KB)
    if (merged.length > 262144) {
      rxBytes = merged.slice(merged.length - 262144);
    } else {
      rxBytes = merged;
    }
    checkWaiters();
  }

  function clearRxBuffer() {
    rxBytes = new Uint8Array(0);
  }

  function checkWaiters() {
    if (rxWaiters.length === 0) return;
    const text = stripAnsi(textDecoder.decode(rxBytes));
    const remaining = [];
    for (let i = 0; i < rxWaiters.length; i++) {
      const w = rxWaiters[i];
      if (w.predicate(text, rxBytes)) {
        clearTimeout(w.timer);
        w.resolve({ text, bytes: rxBytes });
      } else {
        remaining.push(w);
      }
    }
    rxWaiters = remaining;
  }

  function rejectAllWaiters(err) {
    const list = rxWaiters.slice();
    rxWaiters = [];
    list.forEach((w) => {
      clearTimeout(w.timer);
      w.reject(err);
    });
  }

  function waitFor(predicate, timeoutMs = 4500, label = 'odpowiedź Flippera') {
    const existingText = stripAnsi(textDecoder.decode(rxBytes));
    if (predicate(existingText, rxBytes)) {
      return Promise.resolve({ text: existingText, bytes: rxBytes });
    }
    return new Promise((resolve, reject) => {
      const entry = {
        predicate,
        resolve,
        reject,
        timer: setTimeout(() => {
          rxWaiters = rxWaiters.filter((x) => x !== entry);
          reject(new Error(`Przekroczono czas oczekiwania na ${label}.`));
        }, timeoutMs)
      };
      rxWaiters.push(entry);
    });
  }

  async function startReadLoop() {
    if (!port || !port.readable) return;
    readLoopActive = true;
    reader = port.readable.getReader();

    try {
      while (readLoopActive) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value && value.length > 0) {
          appendRxBytes(value);
        }
      }
    } catch (err) {
      if (connected && readLoopActive) {
        lastError = 'Utracono połączenie z portem USB Flippera.';
        emitLog(`Błąd odczytu USB: ${err && err.message ? err.message : 'rozłączono'}`);
        await cleanupConnection(false);
      }
    } finally {
      try {
        if (reader) reader.releaseLock();
      } catch (_e) {}
      reader = null;
    }
  }

  async function writeRawBytes(uint8) {
    if (!writer) throw new Error('Port USB nie jest gotowy do zapisu.');
    await writer.write(uint8);
  }

  async function sendCliCommand(cmd, timeoutMs = 5000) {
    if (!connected || !writer) {
      throw new Error('Flipper Zero nie jest połączony po USB.');
    }

    clearRxBuffer();
    const payload = `${cmd}\r\n`;
    await writeRawBytes(textEncoder.encode(payload));

    const res = await waitFor((txt) => PROMPT_RE.test(txt), timeoutMs, `komendę "${cmd}"`);
    const cleaned = extractCommandOutput(res.text, cmd);
    clearRxBuffer();
    return cleaned;
  }

  function extractCommandOutput(rawText, sentCmd) {
    let txt = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    // Usuń końcowy prompt `>:`
    txt = txt.replace(/\n?>:\s*$/, '');
    // Usuń echo wysłanej komendy w pierwszej linii
    const lines = txt.split('\n');
    if (lines.length > 0 && sentCmd) {
      const firstTrim = lines[0].trim();
      const cmdTrim = sentCmd.trim();
      if (firstTrim === cmdTrim || firstTrim.endsWith(cmdTrim)) {
        lines.shift();
      }
    }
    return lines.join('\n').trim();
  }

  async function withBusyLock(taskFn) {
    if (!connected) {
      throw new Error('Najpierw połącz Flipper Zero kablem USB-C.');
    }
    if (busy) {
      throw new Error('Trwa inna operacja USB — poczekaj chwilę.');
    }
    busy = true;
    lastError = '';
    emitStatus();
    try {
      return await taskFn();
    } catch (err) {
      lastError = err && err.message ? err.message : 'Błąd transmisji USB.';
      throw err;
    } finally {
      busy = false;
      emitStatus();
    }
  }

  // =========================================================================
  // 4. PARSERY: device_info, power info, storage info /ext, storage list
  // =========================================================================
  function parseKeyValueLines(raw) {
    const map = Object.create(null);
    String(raw || '').split(/\r?\n/).forEach((ln) => {
      const m = ln.match(/^\s*([a-zA-Z0-9_.\- /]+?)\s*:\s*(.+?)\s*$/);
      if (m) {
        const k = m[1].trim().toLowerCase().replace(/\s+/g, '_');
        map[k] = m[2].trim();
      }
    });
    return map;
  }

  function parseDeviceInfo(raw) {
    const kv = parseKeyValueLines(raw);
    const name = kv.hardware_name || kv.name || 'Flipper Zero';
    const origin = kv.firmware_origin_fork || kv.firmware_origin || 'Official';
    const ver = kv.firmware_version || kv.firmware_branch || '';
    const commit = kv.firmware_commit || '';
    const model = kv.hardware_model || 'Flipper Zero';

    return {
      name,
      firmware: origin,
      version: ver || commit || 'CLI',
      model,
      raw: kv
    };
  }

  function parsePowerInfo(raw) {
    const kv = parseKeyValueLines(raw);

    const pickNum = (...keys) => {
      for (let i = 0; i < keys.length; i++) {
        const v = kv[keys[i]];
        if (v != null) {
          const m = String(v).match(/-?\d+(?:\.\d+)?/);
          if (m) return Number(m[0]);
        }
      }
      return null;
    };

    const pickStr = (...keys) => {
      for (let i = 0; i < keys.length; i++) {
        if (kv[keys[i]]) return kv[keys[i]];
      }
      return '';
    };

    const charge = pickNum('charge_level', 'charge', 'battery_charge', 'battery_level');
    const voltageMv = pickNum('battery_voltage', 'voltage', 'vbat');
    const currentMa = pickNum('battery_current', 'current', 'ibat');
    const tempC = pickNum('battery_temp', 'temperature', 'temp');
    const healthPct = pickNum('battery_health', 'health');
    const capRemain = pickNum('capacity_remain', 'remaining_capacity');
    const capFull = pickNum('capacity_full', 'full_capacity');
    const stateRaw = pickStr('charge_state', 'state', 'status').toLowerCase();

    let stateLabel = 'Rozładowywanie';
    let charging = false;
    if (stateRaw.includes('charged') || stateRaw.includes('full')) {
      stateLabel = 'Naładowana';
      charging = false;
    } else if (stateRaw.includes('charg')) {
      stateLabel = 'Ładowanie USB';
      charging = true;
    } else if (stateRaw) {
      stateLabel = stateRaw;
    }

    if (charge === null && voltageMv === null) return null;

    return {
      charge: charge !== null ? Math.max(0, Math.min(100, Math.round(charge))) : null,
      charging,
      state: stateRaw || 'unknown',
      stateLabel,
      voltageMv,
      currentMa,
      tempC,
      healthPct,
      capRemain,
      capFull
    };
  }

  function parseStorageInfo(raw) {
    const text = String(raw || '');
    if (!text.trim() || /storage error|not mounted|no sd/i.test(text)) {
      return {
        mounted: false,
        label: 'Brak karty SD',
        fsType: 'N/D',
        totalKiB: 0,
        freeKiB: 0,
        usedKiB: 0,
        usedPct: 0,
        totalLabel: '0 MB',
        freeLabel: '0 MB'
      };
    }

    const kv = parseKeyValueLines(text);
    const label = kv.label || 'microSD';
    const fsType = kv.type || kv.filesystem || 'FAT32';

    const toKiB = (numStr, unitStr) => {
      const n = Number(numStr);
      if (!Number.isFinite(n)) return null;
      const u = String(unitStr || 'kib').toLowerCase();
      if (u.startsWith('g')) return n * 1024 * 1024;
      if (u.startsWith('m')) return n * 1024;
      if (u.startsWith('k')) return n;
      if (u === 'b') return n / 1024;
      return n;
    };

    let totalKiB = null;
    let freeKiB = null;

    // Wariant 1 (standard Flipper CLI): "15200256KiB total" i "12345678KiB free"
    const mTotal1 = text.match(/(\d+(?:\.\d+)?)\s*([KMG]?i?B)\s+total/i);
    const mFree1 = text.match(/(\d+(?:\.\d+)?)\s*([KMG]?i?B)\s+free/i);
    if (mTotal1) totalKiB = toKiB(mTotal1[1], mTotal1[2]);
    if (mFree1) freeKiB = toKiB(mFree1[1], mFree1[2]);

    // Wariant 2 (key: value): "Total: 15200256 KiB" / "Free: 12345678 KiB"
    if (totalKiB === null && kv.total) {
      const m = kv.total.match(/(\d+(?:\.\d+)?)\s*([KMG]?i?B)?/i);
      if (m) totalKiB = toKiB(m[1], m[2] || 'KiB');
    }
    if (freeKiB === null && kv.free) {
      const m = kv.free.match(/(\d+(?:\.\d+)?)\s*([KMG]?i?B)?/i);
      if (m) freeKiB = toKiB(m[1], m[2] || 'KiB');
    }

    if (totalKiB === null || freeKiB === null || totalKiB <= 0) {
      return null;
    }

    const usedKiB = Math.max(0, totalKiB - freeKiB);
    const usedPct = Math.max(0, Math.min(100, Math.round((usedKiB / totalKiB) * 100)));

    return {
      mounted: true,
      label,
      fsType,
      totalKiB,
      freeKiB,
      usedKiB,
      usedPct,
      totalLabel: formatSizeKiB(totalKiB),
      freeLabel: formatSizeKiB(freeKiB),
      usedLabel: formatSizeKiB(usedKiB)
    };
  }

  function parseStorageList(raw) {
    const files = [];
    String(raw || '').split(/\r?\n/).forEach((ln) => {
      const trimmed = ln.trim();
      if (!trimmed || /^empty$/i.test(trimmed) || /^storage error/i.test(trimmed)) return;
      // Format Flippera: "[F] payload.txt 1234b" lub "[F] moj plik.txt 512b"
      const m = trimmed.match(/^\[F\]\s+(.+?)\s+(\d+)b?$/i);
      if (m) {
        const name = m[1].trim();
        const size = parseInt(m[2], 10) || 0;
        files.push({
          name,
          path: `${BADUSB_DIR}/${name}`,
          size
        });
      }
    });
    files.sort((a, b) => a.name.localeCompare(b.name, 'pl', { sensitivity: 'base' }));
    return files;
  }

  // =========================================================================
  // 5. POŁĄCZENIE, ROZŁĄCZENIE I DIAGNOSTYKA SPRZĘTOWA
  // =========================================================================
  async function cleanupConnection(closePort = true) {
    readLoopActive = false;
    connected = false;
    busy = false;
    rejectAllWaiters(new Error('Połączenie USB zostało zamknięte.'));

    try {
      if (reader) {
        await reader.cancel();
      }
    } catch (_e) {}

    try {
      if (writer) {
        writer.releaseLock();
      }
    } catch (_e) {}
    writer = null;

    if (closePort && port) {
      try {
        await port.close();
      } catch (_e) {}
    }

    port = null;
    deviceInfo = null;
    hwTelemetry = { battery: null, storage: null, updatedAt: null };
    lastSdFiles = [];
    clearRxBuffer();
    emitStatus();
  }

  async function readHwTelemetryInternal() {
    let bat = null;
    let stor = null;

    try {
      const pRaw = await sendCliCommand('power info', 4000);
      bat = parsePowerInfo(pRaw);
      if (bat) {
        emitLog(`Bateria: ${bat.charge != null ? bat.charge + '%' : '--'} (${bat.stateLabel}${bat.voltageMv ? ', ' + (bat.voltageMv / 1000).toFixed(2) + 'V' : ''})`);
      }
    } catch (e) {
      emitLog(`Ostrzeżenie power info: ${e.message}`);
    }

    try {
      const sRaw = await sendCliCommand('storage info /ext', 4000);
      stor = parseStorageInfo(sRaw);
      if (stor) {
        emitLog(stor.mounted
          ? `microSD (${stor.fsType}): wolne ${stor.freeLabel} / ${stor.totalLabel} (zajęte ${stor.usedPct}%)`
          : 'microSD: brak zamontowanej karty SD.');
      }
    } catch (e) {
      emitLog(`Ostrzeżenie storage info /ext: ${e.message}`);
    }

    hwTelemetry = {
      battery: bat,
      storage: stor,
      updatedAt: new Date().toISOString()
    };

    if (deviceInfo) {
      deviceInfo.battery = bat;
      deviceInfo.storage = stor;
    }

    emitStatus();
    return hwTelemetry;
  }

  async function connect() {
    const sup = isSupported();
    if (!sup.ok) throw new Error(sup.reason);

    if (connected) await disconnect();

    lastError = '';
    emitLog('Wybierz port Flipper Zero w oknie przeglądarki...');

    let chosenPort;
    try {
      chosenPort = await navigator.serial.requestPort({
        filters: [{ usbVendorId: FLIPPER_USB_VENDOR }]
      });
    } catch (err) {
      if (err && err.name === 'NotFoundError') {
        emitLog('Anulowano wybór urządzenia USB.');
        throw new Error('Nie wybrano urządzenia USB.');
      }
      throw err;
    }

    try {
      await chosenPort.open({
        baudRate: BAUD_RATE,
        dataBits: 8,
        stopBits: 1,
        parity: 'none',
        flowControl: 'none'
      });
    } catch (err) {
      const msg = 'Nie można otworzyć portu USB Flippera. Upewnij się, że qFlipper oraz inne karty przeglądarki są zamknięte.';
      lastError = msg;
      emitLog(msg);
      emitStatus();
      throw new Error(msg);
    }

    port = chosenPort;
    writer = port.writable.getWriter();
    connected = true;
    busy = true;
    emitStatus();

    // Uruchom pętlę odczytu w tle
    startReadLoop();

    try {
      emitLog('Synchronizacja z konsolą Flipper CLI...');
      clearRxBuffer();
      // Wyślij Ctrl+C oraz Enter, aby wybudzić czysty prompt `>:`
      await writeRawBytes(new Uint8Array([0x03, 0x0D, 0x0A]));
      await waitFor((txt) => PROMPT_RE.test(txt), 4500, 'prompt Flipper CLI (>:)');
      clearRxBuffer();

      const infoRaw = await sendCliCommand('device_info', 4500);
      deviceInfo = parseDeviceInfo(infoRaw);
      emitLog(`Połączono: ${deviceInfo.name} (${deviceInfo.firmware} ${deviceInfo.version})`);

      // Upewnij się, że katalog /ext/badusb istnieje
      try {
        await sendCliCommand(`storage mkdir ${BADUSB_DIR}`, 3500);
      } catch (_e) {}

      // Pobierz diagnostykę sprzętową (bateria + microSD)
      await readHwTelemetryInternal();

      busy = false;
      emitStatus();
      return deviceInfo;
    } catch (err) {
      const msg = err && err.message ? err.message : 'Nie udało się nawiązać komunikacji z Flipper CLI.';
      lastError = msg;
      emitLog(`Błąd inicjalizacji CLI: ${msg}`);
      await cleanupConnection(true);
      throw new Error(msg);
    }
  }

  async function disconnect() {
    if (!connected && !port) return;
    emitLog('Rozłączanie Flipper Zero...');
    await cleanupConnection(true);
    emitLog('Rozłączono.');
  }

  // Nasłuch fizycznego wypięcia kabla USB-C
  if (typeof navigator !== 'undefined' && navigator.serial && typeof navigator.serial.addEventListener === 'function') {
    navigator.serial.addEventListener('disconnect', (ev) => {
      if (port && ev && ev.target === port) {
        emitLog('Wykryto fizyczne odłączenie kabla USB-C.');
        cleanupConnection(false);
      }
    });
  }

  // =========================================================================
  // 6. OPERACJE NA KARCIE microSD (/ext/badusb/) I TELEMETRIA
  // =========================================================================
  async function readHwTelemetry() {
    return withBusyLock(async () => {
      return await readHwTelemetryInternal();
    });
  }

  async function listBadUsbFiles() {
    return withBusyLock(async () => {
      emitLog(`Odczyt katalogu ${BADUSB_DIR}...`);
      const raw = await sendCliCommand(`storage list ${BADUSB_DIR}`, 5000);
      lastSdFiles = parseStorageList(raw);
      emitLog(`Znaleziono plików w ${BADUSB_DIR}: ${lastSdFiles.length}`);
      return lastSdFiles.slice();
    });
  }

  async function uploadScript(filename, contentStr) {
    return withBusyLock(async () => {
      const safeName = sanitizeBadUsbFilename(filename);
      const remotePath = `${BADUSB_DIR}/${safeName}`;
      const normalized = String(contentStr || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const dataBytes = textEncoder.encode(normalized);

      emitLog(`Wgrywanie ${remotePath} (${dataBytes.length} B)...`);

      // Usuń poprzednią wersję pliku (ignoruj błąd jeśli plik jeszcze nie istniał)
      try {
        await sendCliCommand(`storage remove "${remotePath}"`, 3500);
      } catch (_e) {}

      if (dataBytes.length === 0) {
        await sendCliCommand(`storage write_chunk "${remotePath}" 0`, 3500);
        emitLog(`Zapisano pusty plik ${remotePath}.`);
        return { name: safeName, path: remotePath, bytes: 0 };
      }

      let offset = 0;
      let chunkIdx = 0;
      const totalChunks = Math.ceil(dataBytes.length / CHUNK_SIZE);

      while (offset < dataBytes.length) {
        const end = Math.min(dataBytes.length, offset + CHUNK_SIZE);
        const slice = dataBytes.subarray(offset, end);
        chunkIdx += 1;

        clearRxBuffer();
        await writeRawBytes(textEncoder.encode(`storage write_chunk "${remotePath}" ${slice.length}\r\n`));

        // Czekaj aż Flipper zgłosi gotowość na odbiór danych binarnych ("Ready")
        const readyRes = await waitFor(
          (txt) => /ready|send\s+data/i.test(txt) || /storage error/i.test(txt),
          4500,
          `gotowość zapisu porcji ${chunkIdx}/${totalChunks}`
        );

        if (/storage error/i.test(readyRes.text)) {
          throw new Error(`Flipper zgłosił błąd zapisu SD: ${readyRes.text.trim()}`);
        }

        clearRxBuffer();
        await writeRawBytes(slice);

        // Czekaj na powrót promptu `>:` po zapisaniu porcji
        const doneRes = await waitFor((txt) => PROMPT_RE.test(txt), 5000, `potwierdzenie porcji ${chunkIdx}/${totalChunks}`);
        if (/storage error/i.test(doneRes.text)) {
          throw new Error(`Błąd zapisu porcji ${chunkIdx}: ${doneRes.text.trim()}`);
        }
        clearRxBuffer();

        offset = end;
      }

      emitLog(`Zapisano pomyślnie: ${remotePath} (${dataBytes.length} B, ${totalChunks} cz.).`);

      // Odśwież stan karty SD i baterii w tle po zapisie
      await readHwTelemetryInternal();

      return {
        name: safeName,
        path: remotePath,
        bytes: dataBytes.length
      };
    });
  }

  async function readScript(filename) {
    return withBusyLock(async () => {
      const safeName = String(filename || '').replace(/^.*[\\/]/, '');
      const remotePath = `${BADUSB_DIR}/${safeName}`;
      emitLog(`Pobieranie ${remotePath} z karty SD...`);

      const raw = await sendCliCommand(`storage read "${remotePath}"`, 7000);
      if (/storage error/i.test(raw)) {
        throw new Error(`Nie udało się odczytać pliku ${safeName} z karty SD.`);
      }

      // Format Flippera: pierwsza linia to "Size: <N>", dalej właściwa treść pliku
      const nlIdx = raw.indexOf('\n');
      let content = raw;
      if (nlIdx !== -1 && /^Size:\s*\d+/i.test(raw.slice(0, nlIdx).trim())) {
        content = raw.slice(nlIdx + 1);
      }

      const bytes = textEncoder.encode(content).length;
      emitLog(`Wczytano ${safeName} (${bytes} B).`);
      return {
        name: safeName,
        path: remotePath,
        content,
        bytes
      };
    });
  }

  async function deleteScript(filename) {
    return withBusyLock(async () => {
      const safeName = String(filename || '').replace(/^.*[\\/]/, '');
      const remotePath = `${BADUSB_DIR}/${safeName}`;
      emitLog(`Usuwanie ${remotePath}...`);
      const raw = await sendCliCommand(`storage remove "${remotePath}"`, 4500);
      if (/storage error/i.test(raw)) {
        throw new Error(`Nie udało się usunąć ${safeName}: ${raw}`);
      }
      emitLog(`Usunięto z karty SD: ${remotePath}`);
      await readHwTelemetryInternal();
      return true;
    });
  }

  window.BadUSBSerial = Object.freeze({
    isSupported,
    isConnected: () => connected,
    isBusy: () => busy,
    getDeviceInfo: () => (deviceInfo ? Object.assign({}, deviceInfo) : null),
    getTelemetry: () => ({
      battery: hwTelemetry.battery ? Object.assign({}, hwTelemetry.battery) : null,
      storage: hwTelemetry.storage ? Object.assign({}, hwTelemetry.storage) : null,
      updatedAt: hwTelemetry.updatedAt
    }),
    getLastSdFiles: () => lastSdFiles.slice(),
    formatSizeKiB,
    onStatusChange,
    onLog,
    connect,
    disconnect,
    readHwTelemetry,
    listBadUsbFiles,
    uploadScript,
    readScript,
    deleteScript
  });
})();
