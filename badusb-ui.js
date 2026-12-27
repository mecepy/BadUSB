/* ==========================================================================
   MECEPY BadUSB / BadKB Studio — Kontroler Interfejsu Użytkownika v2.2
   Plik: badusb-ui.js (Część 3/3 — 30 bloków, 12 Smart Blocks, ustawienia
   każdego kafelka, bezpieczne 40 ms, ukryty znak wodny Base64 przy eksporcie
   TXT/Schowek/USB, oznaczenie by Mecepy Studio, widok mobilny i Web Serial)
   Wymaga (w kolejności):
     1. badusb-grafika.js (window.BadUSBGrafika)
     2. badusb-dane.js    (window.BadUSBDane v2.2)
     3. badusb-silnik.js  (window.BadUSBSilnik v2.2)
     4. badusb-serial.js  (window.BadUSBSerial — opcjonalnie, zalecane)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   ========================================================================== */
(function () {
  'use strict';

  const STATE_KEY = 'mecepy_badusb_state_v1';
  const THEMES_DISABLED_KEY = 'mecepy_themes_disabled';
  const MAX_HISTORY = 60;

  function boot() {
    const G = window.BadUSBGrafika;
    const D = window.BadUSBDane;
    const S = window.BadUSBSilnik;
    const USB = window.BadUSBSerial || null;

    if (!G || !D || !S) {
      console.error('[MECEPY BadUSB] Brak wymaganych modułów (grafika/dane/silnik).');
      return;
    }

    // Hydratacja statycznych ikon SVG w index.html
    G.hydrateStaticIcons(document);

    // =======================================================================
    // 1. REFERENCJE DO ELEMENTÓW DOM
    // =======================================================================
    const $ = (id) => document.getElementById(id);

    const elHudFwStatus     = $('hudFwStatus');
    const elBtnHudUsb       = $('btnHudUsb');
    const elHudUsbLabel     = $('hudUsbLabel');
    const elBtnThemeSync    = $('btnThemeSync');
    const elThemeSyncLabel  = $('themeSyncLabel');
    const elBtnHudSettings  = $('btnHudSettings');
    const elHudPopover      = $('hudSettingsPopover');
    const elBtnPopThemeAuto = $('btnPopThemeAuto');
    const elBtnPopThemeRand = $('btnPopThemeRandom');
    const elSidebarTheme    = $('sidebarThemeName');
    const elPopThemeSearch  = $('popThemeSearch');
    const elPopThemeList    = $('popThemeList');
    const elBtnPopExport    = $('btnPopExportJson');
    const elBtnPopImport    = $('btnPopImportFile');
    const elBtnPopReplay    = $('btnPopReplayIntro');
    const elBtnPopReset     = $('btnPopResetDefault');

    const elWorkspace       = $('buWorkspace');
    const elMobileNav       = $('buMobileNav');
    const elMobStepBadge    = $('mobStepBadge');
    const elMobErrBadge     = $('mobErrBadge');

    const elBtnModeBt       = $('btnModeBt');
    const elHeaderFields    = $('headerFields');
    const elInpInitDelay    = $('inpInitDelay');
    const elInpGlobalDelay  = $('inpGlobalDelay');
    const elHeaderHint      = $('headerHint');
    const elPaletteCatTabs  = $('paletteCatTabs');
    const elPalette         = $('commandPalette');
    const elMacroOsLabel    = $('macroOsLabel');
    const elMacroSearch     = $('macroSearch');
    const elMacroList       = $('macroList');

    const elStepCount       = $('stepCountLabel');
    const elBtnUndo         = $('btnUndo');
    const elBtnRedo         = $('btnRedo');
    const elBtnOpenProjects = $('btnOpenProjects');
    const elSavedSlotsCount = $('savedSlotsCount');
    const elBtnImportTxt    = $('btnImportTxt');
    const elBtnClearSteps   = $('btnClearSteps');
    const elStepsList       = $('stepsList');

    const elBtnSimPlay      = $('btnSimPlay');
    const elBtnSimStop      = $('btnSimStop');
    const elFlipperMount    = $('flipperVisualMount');
    const elConnMount       = $('connectionVisualMount');
    const elSimBox          = $('simScreenBox');
    const elSimStatusText   = $('simStatusText');
    const elSimPct          = $('simProgressPct');
    const elSimOutput       = $('simOutput');

    const elStatsBar        = $('statsBar');
    const elAuditList       = $('auditList');
    const elLineNums        = $('lineNums');
    const elCodeOut         = $('codeOut');
    const elInpFilename     = $('inpFilename');
    const elBtnCopy         = $('btnCopy');
    const elBtnDownload     = $('btnDownload');
    const elBtnSaveSlot     = $('btnSaveSlot');
    const elBtnWebSerial    = $('btnWebSerial');

    // Modal projektów
    const elProjectsModal   = $('projectsModal');
    const elBtnCloseProj    = $('btnCloseProjectsModal');
    const elInpNewSlotName  = $('inpNewSlotName');
    const elBtnConfirmSlot  = $('btnConfirmSaveSlot');
    const elSavedSlotsList  = $('savedSlotsList');

    // Modal USB (Web Serial API)
    const elUsbModal        = $('usbModal');
    const elBtnCloseUsb     = $('btnCloseUsbModal');
    const elUsbSupportWarn  = $('usbSupportWarn');
    const elUsbStatusDot    = $('usbStatusDot');
    const elUsbConnBadge    = $('usbConnBadge');
    const elUsbDeviceInfo   = $('usbDeviceInfo');
    const elBtnUsbConnect   = $('btnUsbConnect');
    const elBtnUsbDisconn   = $('btnUsbDisconnect');
    const elBtnUsbUpload    = $('btnUsbUpload');
    const elBtnUsbUploadLbl = $('btnUsbUploadLabel');
    const elBtnUsbListFiles = $('btnUsbListFiles');
    const elUsbSdFilesList  = $('usbSdFilesList');
    const elUsbLogOutput    = $('usbLogOutput');

    const elFileImport      = $('fileImportInput');
    const elToastHost       = $('toastHost');

    // Widoczne oznaczenie „by Mecepy Studio” w banerze głównym
    const elBannerKicker = document.querySelector('.bu-theme-kicker');
    if (elBannerKicker) {
      elBannerKicker.textContent = 'MECEPY · FLIPPER ZERO STUDIO v2.2 · by Mecepy Studio';
    }

    // =======================================================================
    // 2. STAN APLIKACJI, HISTORIA UNDO/REDO, USTAWIENIA KAFELKÓW I SYMULACJA
    // =======================================================================
    let nextStepId = 1;
    let activePalCat = 'smart';   // 'smart' | 'basic' | 'hid' | 'flow'
    let activeLibTab = 'macros';  // 'macros' | 'templates'
    let activeMobPane = 'editor'; // 'tools' | 'editor' | 'preview'
    let lastCompiled = null;

    const openSettingsIds = new Set();

    let simController = null;
    let simState = {
      running: false,
      activeStepId: null,
      stepIndex: 0,
      line: '',
      pct: 0
    };

    const undoStack = [];
    const redoStack = [];
    let typingSnapshotTimer = null;

    function assignStepIds(steps) {
      return (Array.isArray(steps) ? steps : []).map((st) => {
        const copy = Object.assign({ enabled: true }, st);
        copy.opts = D.normalizeStepOpts(copy.opts);
        const existingId = Number(copy.id);
        if (Number.isInteger(existingId) && existingId > 0) {
          if (existingId >= nextStepId) nextStepId = existingId + 1;
          copy.id = existingId;
        } else {
          copy.id = nextStepId++;
        }
        return copy;
      });
    }

    function makeStep(type, overrides = {}) {
      const data = D.createStepData(type, overrides);
      data.id = nextStepId++;
      return data;
    }

    function buildDefaultState() {
      const firstTpl = D.TEMPLATES[0];
      return {
        firmware: 'momentum',
        os: 'windows',
        plMode: 'ascii',
        filename: firstTpl ? firstTpl.filename : 'payload',
        header: Object.assign({
          mode: 'usb',
          vidPid: '046D:C31C',
          usbDesc: 'Logitech:USB Keyboard',
          btCmd: 'BT_ID',
          mac: 'D4:6A:6A:12:34:56',
          btName: 'Logitech MX Keys',
          duckyLang: '',
          initDelay: '1000',
          defaultDelay: ''
        }, firstTpl ? firstTpl.header : {}),
        steps: assignStepIds(
          firstTpl
            ? firstTpl.steps.map((s) => D.createStepData(s.type, s))
            : [
                makeStep('SMART_RUN_APP', { app: 'notepad', args: '', asAdmin: false, waitMs: 900 }),
                makeStep('STRING_DELAY', { delay: 40, text: 'Test Flipper Zero BadUSB dziala! (by Mecepy Studio)', pressEnter: true })
              ]
        )
      };
    }

    function loadPersistedState() {
      try {
        const raw = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
        if (!raw || !Array.isArray(raw.steps)) return buildDefaultState();
        const def = buildDefaultState();
        const merged = Object.assign(def, raw);
        merged.header = Object.assign(def.header, raw.header || {});
        merged.steps = assignStepIds(raw.steps);
        if (!D.FIRMWARES[merged.firmware]) merged.firmware = 'momentum';
        if (!D.OS_MACROS[merged.os]) merged.os = 'windows';
        if (!['ascii', 'altstring', 'raw'].includes(merged.plMode)) merged.plMode = 'ascii';
        return merged;
      } catch (_e) {
        return buildDefaultState();
      }
    }

    function persistState() {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify(state));
      } catch (_e) {}
    }

    let state = loadPersistedState();

    function cloneStateSnapshot(src) {
      return JSON.stringify({
        firmware: src.firmware,
        os: src.os,
        plMode: src.plMode,
        filename: src.filename,
        header: src.header,
        steps: src.steps
      });
    }

    function pushHistory(immediate = true) {
      if (!immediate) {
        if (typingSnapshotTimer) return;
        const snap = cloneStateSnapshot(state);
        typingSnapshotTimer = setTimeout(() => { typingSnapshotTimer = null; }, 650);
        if (undoStack[undoStack.length - 1] !== snap) {
          undoStack.push(snap);
          if (undoStack.length > MAX_HISTORY) undoStack.shift();
          redoStack.length = 0;
          updateUndoRedoBtns();
        }
        return;
      }

      if (typingSnapshotTimer) {
        clearTimeout(typingSnapshotTimer);
        typingSnapshotTimer = null;
      }
      const snap = cloneStateSnapshot(state);
      if (undoStack[undoStack.length - 1] !== snap) {
        undoStack.push(snap);
        if (undoStack.length > MAX_HISTORY) undoStack.shift();
      }
      redoStack.length = 0;
      updateUndoRedoBtns();
    }

    function restoreFromSnapshot(snapStr) {
      try {
        const parsed = JSON.parse(snapStr);
        state.firmware = D.FIRMWARES[parsed.firmware] ? parsed.firmware : 'momentum';
        state.os = D.OS_MACROS[parsed.os] ? parsed.os : 'windows';
        state.plMode = ['ascii', 'altstring', 'raw'].includes(parsed.plMode) ? parsed.plMode : 'ascii';
        state.filename = parsed.filename || 'payload';
        state.header = Object.assign(buildDefaultState().header, parsed.header || {});
        state.steps = assignStepIds(parsed.steps || []);
        persistState();
        renderAll();
      } catch (_e) {}
    }

    function doUndo() {
      if (undoStack.length === 0) return;
      stopSimulation();
      redoStack.push(cloneStateSnapshot(state));
      restoreFromSnapshot(undoStack.pop());
      updateUndoRedoBtns();
      showToast('Cofnięto ostatnią zmianę.');
    }

    function doRedo() {
      if (redoStack.length === 0) return;
      stopSimulation();
      undoStack.push(cloneStateSnapshot(state));
      restoreFromSnapshot(redoStack.pop());
      updateUndoRedoBtns();
      showToast('Ponowiono zmianę.');
    }

    function updateUndoRedoBtns() {
      if (elBtnUndo) elBtnUndo.disabled = undoStack.length === 0;
      if (elBtnRedo) elBtnRedo.disabled = redoStack.length === 0;
    }

    // =======================================================================
    // 3. POWIADOMIENIA TOAST I NAWIGACJA MOBILNA
    // =======================================================================
    function showToast(msg) {
      if (!elToastHost) return;
      const el = document.createElement('div');
      el.className = 'bu-toast';
      el.textContent = msg;
      elToastHost.appendChild(el);
      while (elToastHost.children.length > 3) {
        elToastHost.firstElementChild.remove();
      }
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(6px)';
        el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
        setTimeout(() => el.remove(), 220);
      }, 2500);
    }

    function setMobilePane(pane) {
      if (!['tools', 'editor', 'preview'].includes(pane)) return;
      activeMobPane = pane;
      if (elWorkspace) elWorkspace.dataset.mobPane = pane;
      if (elMobileNav) {
        elMobileNav.querySelectorAll('[data-mob-target]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.mobTarget === pane);
        });
      }
      if (window.innerWidth <= 900) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }

    if (elMobileNav) {
      elMobileNav.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-mob-target]');
        if (btn) setMobilePane(btn.dataset.mobTarget);
      });
    }

    // =======================================================================
    // 4. RENDEROWANIE GÓRNEGO PASKA, NAGŁÓWKA HID, PALETY I BIBLIOTEKI
    // =======================================================================
    function renderTopControls() {
      document.querySelectorAll('[data-fw]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.fw === state.firmware);
      });
      document.querySelectorAll('[data-os]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.os === state.os);
      });
      document.querySelectorAll('[data-pl]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.pl === state.plMode);
      });

      const fw = D.FIRMWARES[state.firmware] || D.FIRMWARES.momentum;
      const osLabels = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
      if (elHudFwStatus) {
        elHudFwStatus.textContent = `${fw.name.split(' ')[0]} · ${fw.appName} · ${osLabels[state.os] || 'Windows'} · by Mecepy Studio`;
      }
    }

    function renderHeaderPanel() {
      const fw = D.FIRMWARES[state.firmware] || D.FIRMWARES.momentum;
      const h = state.header;

      if (elBtnModeBt) elBtnModeBt.disabled = !fw.bt;
      if (!fw.bt && h.mode === 'bt') h.mode = 'default';

      document.querySelectorAll('[data-hmode]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.hmode === h.mode);
      });

      let html = '';
      if (h.mode === 'default') {
        html += `<div class="bu-hint">Używa domyślnej tożsamości HID zapisanej w ustawieniach Flippera (brak dyrektywy <code>ID</code>/<code>BT_ID</code> w linii 1).</div>`;
      } else if (h.mode === 'usb') {
        const vpValid = S.isValidVidPid(h.vidPid);
        const presetOpts = D.USB_PRESETS.map((p, i) => `<option value="${i}">${S.escHtml(p.label)}</option>`).join('');
        html += `
          <label class="bu-field">
            Gotowy preset klawiatury USB
            <select class="bu-select" id="selUsbPreset">${presetOpts}</select>
          </label>
          <div class="bu-field-row bu-row-keep">
            <label class="bu-field">
              VID:PID (HEX)
              <input type="text" class="bu-input mono ${vpValid ? '' : 'is-invalid'}" id="inpVidPid" value="${S.escHtml(h.vidPid)}" maxlength="9" placeholder="046D:C31C" />
            </label>
            <button type="button" class="bu-btn bu-btn-sm bu-shrink" id="btnRandVidPid" title="Wylosuj VID:PID">${G.iconSvg('dice', 14)} Losuj</button>
          </div>
          ${vpValid ? '' : '<div class="bu-err-text">Wymagany format HEX: XXXX:XXXX (np. 046D:C31C)</div>'}
          <label class="bu-field">
            Producent:Produkt (opcjonalnie)
            <input type="text" class="bu-input mono" id="inpUsbDesc" value="${S.escHtml(h.usbDesc)}" placeholder="Logitech:USB Keyboard" />
          </label>
        `;
      } else if (h.mode === 'bt') {
        const macValid = S.isValidMac(h.mac);
        const presetOpts = D.BT_PRESETS.map((p, i) => `<option value="${i}">${S.escHtml(p.label)}</option>`).join('');
        html += `
          <label class="bu-field">
            Gotowy preset klawiatury Bluetooth
            <select class="bu-select" id="selBtPreset">${presetOpts}</select>
          </label>
          <div class="bu-field-row bu-row-keep">
            <label class="bu-field" style="flex:0 0 96px;">
              Dyrektywa
              <select class="bu-select mono" id="selBtCmd">
                <option value="BT_ID" ${h.btCmd === 'BT_ID' ? 'selected' : ''}>BT_ID</option>
                <option value="BLE_ID" ${h.btCmd === 'BLE_ID' ? 'selected' : ''}>BLE_ID</option>
              </select>
            </label>
            <label class="bu-field">
              Adres MAC
              <input type="text" class="bu-input mono ${macValid ? '' : 'is-invalid'}" id="inpMac" value="${S.escHtml(h.mac)}" maxlength="17" placeholder="D4:6A:6A:12:34:56" />
            </label>
            <button type="button" class="bu-btn bu-btn-sm bu-shrink" id="btnRandMac" title="Wylosuj poprawny adres MAC">${G.iconSvg('dice', 14)}</button>
          </div>
          ${macValid ? '' : '<div class="bu-err-text">Wymagany format MAC: AA:BB:CC:DD:EE:FF</div>'}
          <label class="bu-field">
            Nazwa urządzenia Bluetooth
            <input type="text" class="bu-input mono" id="inpBtName" value="${S.escHtml(h.btName)}" placeholder="Logitech MX Keys" />
          </label>
        `;
      }

      if (fw.duckyLang) {
        const langOpts = D.DUCKY_LANGS.map((l) => `<option value="${S.escHtml(l.code)}" ${h.duckyLang === l.code ? 'selected' : ''}>${S.escHtml(l.label)}</option>`).join('');
        html += `
          <label class="bu-field">
            DUCKY_LANG (Unleashed)
            <select class="bu-select mono" id="selDuckyLang">${langOpts}</select>
          </label>
        `;
      }

      elHeaderFields.innerHTML = html;
      if (elInpInitDelay) elInpInitDelay.value = h.initDelay || '';
      if (elInpGlobalDelay) elInpGlobalDelay.value = h.defaultDelay || '';
      if (elHeaderHint) elHeaderHint.textContent = fw.hint;

      bindDynamicHeaderInputs();
    }

    function bindDynamicHeaderInputs() {
      const selUsb = $('selUsbPreset');
      if (selUsb) {
        selUsb.addEventListener('change', () => {
          const p = D.USB_PRESETS[Number(selUsb.value)];
          if (p && p.vidPid) {
            pushHistory(true);
            state.header.vidPid = p.vidPid;
            state.header.usbDesc = p.desc;
            persistState();
            renderHeaderPanel();
            renderOutputs(false);
          }
        });
      }

      const inpVp = $('inpVidPid');
      if (inpVp) {
        inpVp.addEventListener('input', () => {
          pushHistory(false);
          state.header.vidPid = inpVp.value.toUpperCase();
          inpVp.classList.toggle('is-invalid', !S.isValidVidPid(state.header.vidPid));
          persistState();
          renderOutputs(false);
        });
      }

      const btnRandVp = $('btnRandVidPid');
      if (btnRandVp) {
        btnRandVp.addEventListener('click', () => {
          pushHistory(true);
          state.header.vidPid = S.randomVidPid();
          persistState();
          renderHeaderPanel();
          renderOutputs(false);
        });
      }

      const inpDesc = $('inpUsbDesc');
      if (inpDesc) {
        inpDesc.addEventListener('input', () => {
          pushHistory(false);
          state.header.usbDesc = inpDesc.value;
          persistState();
          renderOutputs(false);
        });
      }

      const selBt = $('selBtPreset');
      if (selBt) {
        selBt.addEventListener('change', () => {
          const p = D.BT_PRESETS[Number(selBt.value)];
          if (p && p.mac) {
            pushHistory(true);
            state.header.mac = p.mac;
            state.header.btName = p.name;
            persistState();
            renderHeaderPanel();
            renderOutputs(false);
          }
        });
      }

      const selBtCmd = $('selBtCmd');
      if (selBtCmd) {
        selBtCmd.addEventListener('change', () => {
          pushHistory(true);
          state.header.btCmd = selBtCmd.value;
          persistState();
          renderOutputs(false);
        });
      }

      const inpMac = $('inpMac');
      if (inpMac) {
        inpMac.addEventListener('input', () => {
          pushHistory(false);
          state.header.mac = inpMac.value.toUpperCase();
          inpMac.classList.toggle('is-invalid', !S.isValidMac(state.header.mac));
          persistState();
          renderOutputs(false);
        });
      }

      const btnRandMac = $('btnRandMac');
      if (btnRandMac) {
        btnRandMac.addEventListener('click', () => {
          pushHistory(true);
          state.header.mac = S.randomMac();
          persistState();
          renderHeaderPanel();
          renderOutputs(false);
        });
      }

      const inpBtName = $('inpBtName');
      if (inpBtName) {
        inpBtName.addEventListener('input', () => {
          pushHistory(false);
          state.header.btName = inpBtName.value;
          persistState();
          renderOutputs(false);
        });
      }

      const selLang = $('selDuckyLang');
      if (selLang) {
        selLang.addEventListener('change', () => {
          pushHistory(true);
          state.header.duckyLang = selLang.value;
          persistState();
          renderOutputs(false);
        });
      }
    }

    function renderPalette() {
      if (elPaletteCatTabs) {
        elPaletteCatTabs.querySelectorAll('[data-palcat]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.palcat === activePalCat);
        });
      }
      if (!elPalette) return;

      const filtered = D.COMMAND_DEFS.filter((cmd) => cmd.cat === activePalCat);
      elPalette.innerHTML = filtered.map((cmd) => {
        const supported = S.isStepSupportedByFw({ type: cmd.type }, state.firmware);
        const tag = cmd.smart
          ? '<span class="bu-tag-smart">SMART</span>'
          : (cmd.badkb ? '<span class="bu-tag-badkb">HID</span>' : '');
        return `
          <button type="button" class="bu-cmd-btn ${cmd.smart ? 'is-smart-btn' : ''}" data-add-cmd="${S.escHtml(cmd.type)}" ${supported ? '' : 'disabled'} title="Dodaj: ${S.escHtml(cmd.label)}">
            <span class="bu-cmd-top">
              <span class="bu-cmd-left">
                ${G.iconSvg(cmd.icon, 14)}
                <span>${S.escHtml(cmd.label)}</span>
              </span>
              ${tag}
            </span>
            <span class="bu-cmd-sub">${S.escHtml(cmd.sub || cmd.code)}</span>
          </button>
        `;
      }).join('');
    }

    function renderLibrary() {
      const osNames = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
      if (elMacroOsLabel) elMacroOsLabel.textContent = osNames[state.os] || 'Windows';

      document.querySelectorAll('[data-libtab]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.libtab === activeLibTab);
      });

      const q = (elMacroSearch ? elMacroSearch.value : '').trim().toLowerCase();

      if (activeLibTab === 'macros') {
        const list = (D.OS_MACROS[state.os] || []).filter((m) => {
          if (!q) return true;
          return `${m.title} ${m.desc}`.toLowerCase().includes(q);
        });
        if (list.length === 0) {
          elMacroList.innerHTML = '<div class="bu-hint" style="text-align:center;padding:12px;">Brak pasujących makr.</div>';
          return;
        }
        elMacroList.innerHTML = list.map((m) => `
          <button type="button" class="bu-macro-btn" data-add-macro="${S.escHtml(m.id)}">
            <div class="bu-macro-top">
              <strong>+ ${S.escHtml(m.title)}</strong>
              <span class="bu-macro-steps-tag">${m.steps.length} kr.</span>
            </div>
            <span>${S.escHtml(m.desc)}</span>
          </button>
        `).join('');
      } else {
        const list = D.TEMPLATES.filter((t) => {
          if (!q) return true;
          return `${t.title} ${t.desc} ${t.os}`.toLowerCase().includes(q);
        });
        if (list.length === 0) {
          elMacroList.innerHTML = '<div class="bu-hint" style="text-align:center;padding:12px;">Brak pasujących szablonów.</div>';
          return;
        }
        elMacroList.innerHTML = list.map((t) => `
          <button type="button" class="bu-macro-btn" data-load-tpl="${S.escHtml(t.id)}">
            <div class="bu-macro-top">
              <strong>${S.escHtml(t.title)}</strong>
              <span class="bu-macro-steps-tag">${S.escHtml(t.os.toUpperCase())}</span>
            </div>
            <span>${S.escHtml(t.desc)}</span>
          </button>
        `).join('');
      }
    }

    // =======================================================================
    // 5. FORMULARZE WSZYSTKICH 30 TYPÓW BLOKÓW + PANEL USTAWIEŃ KAFELKA
    // =======================================================================
    function buildStepBodyHtml(step) {
      switch (step.type) {
        // --- 12 SMART BLOCKS ---
        case 'SMART_RUN_APP': {
          const presets = D.SMART_APP_PRESETS[state.os] || D.SMART_APP_PRESETS.windows;
          const opts = presets.map((p) => `<option value="${S.escHtml(p.value)}" ${step.app === p.value ? 'selected' : ''}>${S.escHtml(p.label)}</option>`).join('');
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Program / ścieżka (np. notepad, C:\\app.exe)
                <input type="text" class="bu-input mono" data-prop="app" value="${S.escHtml(step.app)}" placeholder="notepad" />
              </label>
              <label class="bu-field" style="flex:0 0 185px;">
                Szybki wybór (${S.escHtml(state.os)})
                <select class="bu-select" data-prop-sel="app">
                  <option value="">(wybierz z listy...)</option>
                  ${opts}
                </select>
              </label>
            </div>
            <div class="bu-field-row">
              <label class="bu-field">
                Argumenty startowe (opcjonalnie)
                <input type="text" class="bu-input mono" data-prop="args" value="${S.escHtml(step.args)}" placeholder="np. --incognito lub plik.txt" />
              </label>
              <label class="bu-field" style="flex:0 0 120px;">
                Czekaj po starcie (ms)
                <input type="number" class="bu-input mono" data-prop="waitMs" min="0" max="30000" step="100" value="${Number(step.waitMs) || 800}" />
              </label>
            </div>
            <label class="bu-check-inline">
              <input type="checkbox" data-prop-chk="asAdmin" ${step.asAdmin ? 'checked' : ''} />
              <span>Uruchom jako Administrator (${state.os === 'windows' ? 'Ctrl+Shift+Enter + UAC' : 'sudo'})</span>
            </label>
          `;
        }

        case 'SMART_OPEN_FOLDER': {
          const presets = D.SMART_FOLDER_PRESETS[state.os] || D.SMART_FOLDER_PRESETS.windows;
          const opts = presets.map((p) => `<option value="${S.escHtml(p.value)}" ${step.path === p.value ? 'selected' : ''}>${S.escHtml(p.label)}</option>`).join('');
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Ścieżka folderu do otwarcia
                <input type="text" class="bu-input mono" data-prop="path" value="${S.escHtml(step.path)}" placeholder="%USERPROFILE%\\Desktop" />
              </label>
              <label class="bu-field" style="flex:0 0 190px;">
                Gotowy katalog (${S.escHtml(state.os)})
                <select class="bu-select" data-prop-sel="path">
                  <option value="">(wybierz folder...)</option>
                  ${opts}
                </select>
              </label>
            </div>
            <label class="bu-field" style="max-width:160px;">
              Pauza na otwarcie (ms)
              <input type="number" class="bu-input mono" data-prop="waitMs" min="0" max="30000" step="100" value="${Number(step.waitMs) || 700}" />
            </label>
          `;
        }

        case 'SMART_OPEN_URL':
          return `
            <label class="bu-field">
              Adres strony WWW (URL)
              <input type="text" class="bu-input mono" data-prop="url" value="${S.escHtml(step.url)}" placeholder="https://mecepy.github.io/" />
            </label>
            <div class="bu-field-row">
              <label class="bu-field">
                Przeglądarka
                <select class="bu-select" data-prop="browser">
                  <option value="default" ${step.browser === 'default' ? 'selected' : ''}>Domyślna systemowa</option>
                  <option value="chrome" ${step.browser === 'chrome' ? 'selected' : ''}>Google Chrome</option>
                  <option value="edge" ${step.browser === 'edge' ? 'selected' : ''}>Microsoft Edge</option>
                  <option value="firefox" ${step.browser === 'firefox' ? 'selected' : ''}>Mozilla Firefox</option>
                  <option value="brave" ${step.browser === 'brave' ? 'selected' : ''}>Brave</option>
                </select>
              </label>
              <label class="bu-field" style="flex:0 0 120px;">
                Pauza po (ms)
                <input type="number" class="bu-input mono" data-prop="waitMs" min="0" max="30000" step="100" value="${Number(step.waitMs) || 700}" />
              </label>
            </div>
            <label class="bu-check-inline">
              <input type="checkbox" data-prop-chk="incognito" ${step.incognito ? 'checked' : ''} />
              <span>Otwórz w trybie prywatnym / Incognito</span>
            </label>
          `;

        case 'SMART_SHELL_CMD':
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Powłoka (${S.escHtml(state.os)})
                <select class="bu-select" data-prop="shell">
                  ${state.os === 'windows' ? `
                    <option value="powershell" ${step.shell === 'powershell' ? 'selected' : ''}>Windows PowerShell</option>
                    <option value="cmd" ${step.shell === 'cmd' ? 'selected' : ''}>Wiersz poleceń (CMD)</option>
                    <option value="wt" ${step.shell === 'wt' ? 'selected' : ''}>Windows Terminal (wt)</option>
                  ` : `
                    <option value="terminal" selected>Terminal systemowy (${S.escHtml(state.os)})</option>
                  `}
                </select>
              </label>
              <label class="bu-field" style="flex:0 0 130px;">
                Start konsoli (ms)
                <input type="number" class="bu-input mono" data-prop="waitMs" min="200" max="30000" step="100" value="${Number(step.waitMs) || 900}" />
              </label>
            </div>
            <label class="bu-field">
              Polecenie do wykonania
              <textarea class="bu-textarea mono" data-prop="command" placeholder="np. ipconfig /all">${S.escHtml(step.command)}</textarea>
            </label>
            <div class="bu-btn-row" style="gap:12px;">
              <label class="bu-check-inline">
                <input type="checkbox" data-prop-chk="keepOpen" ${step.keepOpen !== false ? 'checked' : ''} />
                <span>Zostaw okno otwarte</span>
              </label>
              <label class="bu-check-inline">
                <input type="checkbox" data-prop-chk="asAdmin" ${step.asAdmin ? 'checked' : ''} />
                <span>Jako Administrator</span>
              </label>
              ${state.os === 'windows' ? `
                <label class="bu-check-inline">
                  <input type="checkbox" data-prop-chk="minimized" ${step.minimized ? 'checked' : ''} />
                  <span>Zminimalizowane</span>
                </label>
              ` : ''}
            </div>
          `;

        case 'SMART_CREATE_FILE':
          return `
            <label class="bu-field">
              Ścieżka docelowa pliku (${state.os === 'windows' ? 'np. %USERPROFILE%\\Desktop\\notatka.txt' : 'np. ~/Desktop/notatka.txt'})
              <input type="text" class="bu-input mono" data-prop="path" value="${S.escHtml(step.path)}" />
            </label>
            <label class="bu-field">
              Zawartość pliku (obsługuje wiele linii)
              <textarea class="bu-textarea mono" data-prop="content">${S.escHtml(step.content)}</textarea>
            </label>
            <div class="bu-field-row" style="align-items:center;">
              <label class="bu-check-inline">
                <input type="checkbox" data-prop-chk="openAfter" ${step.openAfter ? 'checked' : ''} />
                <span>Otwórz plik zaraz po utworzeniu</span>
              </label>
              <label class="bu-field" style="flex:0 0 120px;">
                Pauza po (ms)
                <input type="number" class="bu-input mono" data-prop="waitMs" min="200" max="15000" step="100" value="${Number(step.waitMs) || 600}" />
              </label>
            </div>
          `;

        case 'SMART_CLIPBOARD':
          return `
            <label class="bu-field">
              Tekst do umieszczenia w schowku systemowym
              <textarea class="bu-textarea mono" data-prop="text">${S.escHtml(step.text)}</textarea>
            </label>
            <div class="bu-btn-row" style="gap:12px;">
              <label class="bu-check-inline">
                <input type="checkbox" data-prop-chk="pasteNow" ${step.pasteNow !== false ? 'checked' : ''} />
                <span>Od razu wklej (${state.os === 'macos' ? 'Cmd+V' : 'Ctrl+V'})</span>
              </label>
              <label class="bu-check-inline">
                <input type="checkbox" data-prop-chk="pressEnter" ${step.pressEnter ? 'checked' : ''} />
                <span>Wciśnij ENTER po wklejeniu</span>
              </label>
            </div>
          `;

        case 'SMART_POPUP':
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Tytuł okna
                <input type="text" class="bu-input" data-prop="title" value="${S.escHtml(step.title)}" placeholder="MECEPY BadUSB" />
              </label>
              <label class="bu-field" style="flex:0 0 140px;">
                Typ ikony
                <select class="bu-select" data-prop="iconType">
                  <option value="info" ${step.iconType === 'info' ? 'selected' : ''}>Informacja</option>
                  <option value="warn" ${step.iconType === 'warn' ? 'selected' : ''}>Ostrzeżenie</option>
                  <option value="error" ${step.iconType === 'error' ? 'selected' : ''}>Błąd</option>
                </select>
              </label>
            </div>
            <label class="bu-field">
              Treść komunikatu
              <input type="text" class="bu-input" data-prop="message" value="${S.escHtml(step.message)}" placeholder="Skrypt zakończony!" />
            </label>
          `;

        case 'SMART_DOWNLOAD':
          return `
            <label class="bu-field">
              Adres URL pliku do pobrania
              <input type="text" class="bu-input mono" data-prop="url" value="${S.escHtml(step.url)}" placeholder="https://example.com/plik.txt" />
            </label>
            <label class="bu-field">
              Ścieżka zapisu na dysku
              <input type="text" class="bu-input mono" data-prop="dest" value="${S.escHtml(step.dest)}" placeholder="%USERPROFILE%\\Downloads\\plik.txt" />
            </label>
            <div class="bu-field-row" style="align-items:center;">
              <label class="bu-check-inline">
                <input type="checkbox" data-prop-chk="openAfter" ${step.openAfter ? 'checked' : ''} />
                <span>Otwórz plik po pobraniu</span>
              </label>
              <label class="bu-field" style="flex:0 0 130px;">
                Czas na pobr. (ms)
                <input type="number" class="bu-input mono" data-prop="waitMs" min="300" max="30000" step="200" value="${Number(step.waitMs) || 1200}" />
              </label>
            </div>
          `;

        case 'SMART_SYSTEM': {
          const opts = D.SMART_SYSTEM_ACTIONS.map((a) => `<option value="${S.escHtml(a.code)}" ${step.action === a.code ? 'selected' : ''}>${S.escHtml(a.label)}</option>`).join('');
          return `
            <label class="bu-field">
              Akcja systemowa (automatycznie dopasowana do ${S.escHtml(state.os)})
              <select class="bu-select" data-prop="action">${opts}</select>
            </label>
          `;
        }

        case 'SMART_WINDOW': {
          const opts = D.SMART_WINDOW_ACTIONS.map((a) => `<option value="${S.escHtml(a.code)}" ${step.action === a.code ? 'selected' : ''}>${S.escHtml(a.label)}</option>`).join('');
          return `
            <label class="bu-field">
              Akcja na aktywnym oknie (${S.escHtml(state.os)})
              <select class="bu-select" data-prop="action">${opts}</select>
            </label>
          `;
        }

        case 'SMART_AUTO_LOGIN':
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Pole 1 (np. login / e-mail)
                <input type="text" class="bu-input mono" data-prop="field1" value="${S.escHtml(step.field1)}" />
              </label>
              <label class="bu-field">
                Pole 2 (np. hasło / kod)
                <input type="text" class="bu-input mono" data-prop="field2" value="${S.escHtml(step.field2)}" />
              </label>
            </div>
            <div class="bu-field-row" style="align-items:center;">
              <label class="bu-field" style="flex:0 0 110px;">
                Liczba TAB
                <input type="number" class="bu-input mono" data-prop="tabCount" min="1" max="10" value="${Number(step.tabCount) || 1}" />
              </label>
              <label class="bu-field" style="flex:0 0 120px;">
                Pauza (ms)
                <input type="number" class="bu-input mono" data-prop="stepDelay" min="0" max="5000" step="50" value="${Number(step.stepDelay) || 150}" />
              </label>
              <label class="bu-check-inline">
                <input type="checkbox" data-prop-chk="pressEnter" ${step.pressEnter !== false ? 'checked' : ''} />
                <span>Wyślij ENTER</span>
              </label>
            </div>
          `;

        case 'SMART_NET_DIAG': {
          const opts = D.SMART_DIAG_MODES.map((m) => `<option value="${S.escHtml(m.code)}" ${step.mode === m.code ? 'selected' : ''}>${S.escHtml(m.label)}</option>`).join('');
          return `
            <label class="bu-field">
              Zakres diagnostyki własnego komputera (${S.escHtml(state.os)})
              <select class="bu-select" data-prop="mode">${opts}</select>
            </label>
            <label class="bu-check-inline">
              <input type="checkbox" data-prop-chk="saveToFile" ${step.saveToFile ? 'checked' : ''} />
              <span>Zapisz wynik do pliku raport_pc.txt na Pulpicie i otwórz</span>
            </label>
          `;
        }

        // --- 18 BLOKÓW PODSTAWOWYCH (BEZPIECZNE 40 ms) ---
        case 'DELAY':
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Czas oczekiwania (ms)
                <input type="number" class="bu-input mono" data-prop="ms" min="0" max="600000" step="50" value="${Number(step.ms) || 0}" />
              </label>
              <div class="bu-shrink bu-btn-row">
                <button type="button" class="bu-btn bu-btn-xs" data-quick-ms="300">300</button>
                <button type="button" class="bu-btn bu-btn-xs" data-quick-ms="600">600</button>
                <button type="button" class="bu-btn bu-btn-xs" data-quick-ms="1000">1s</button>
                <button type="button" class="bu-btn bu-btn-xs" data-quick-ms="2000">2s</button>
              </div>
            </div>
          `;

        case 'DEFAULT_DELAY':
          return `
            <label class="bu-field">
              Stała przerwa po każdej kolejnej komendzie (ms, zalecane ≥ 40)
              <input type="number" class="bu-input mono" data-prop="ms" min="0" max="60000" step="10" value="${Number(step.ms) || 0}" />
            </label>
          `;

        case 'DEFAULT_STRING_DELAY':
          return `
            <label class="bu-field">
              Globalne opóźnienie między znakami w STRING / STRINGLN (ms, zalecane ≥ 40)
              <input type="number" class="bu-input mono" data-prop="ms" min="0" max="5000" step="5" value="${Number(step.ms) || 40}" />
            </label>
          `;

        case 'STRING':
        case 'STRINGLN':
          return `
            <label class="bu-field">
              ${step.type === 'STRINGLN' ? 'Tekst do wpisania + automatyczny ENTER (obsługuje wiele linii)' : 'Tekst do wpisania (bez ENTER na końcu)'}
              <textarea class="bu-textarea mono" data-prop="text" placeholder="Wpisz komendę lub tekst...">${S.escHtml(step.text)}</textarea>
            </label>
          `;

        case 'STRING_DELAY':
          return `
            <div class="bu-field-row">
              <label class="bu-field" style="flex:0 0 140px;">
                Pauza / znak (ms, ≥40)
                <input type="number" class="bu-input mono" data-prop="delay" min="1" max="5000" step="5" value="${Number(step.delay) || 40}" />
              </label>
              <label class="bu-field">
                Tekst
                <input type="text" class="bu-input mono" data-prop="text" value="${S.escHtml(step.text)}" />
              </label>
            </div>
            <label class="bu-check-inline">
              <input type="checkbox" data-prop-chk="pressEnter" ${step.pressEnter ? 'checked' : ''} />
              <span>Wciśnij ENTER po wpisaniu tekstu (STRINGLN)</span>
            </label>
          `;

        case 'HOTKEY': {
          const mods = Array.isArray(step.mods) ? step.mods : [];
          const modsHtml = ['CTRL', 'ALT', 'SHIFT', 'GUI'].map((m) => `
            <label class="bu-mod-pill ${mods.includes(m) ? 'is-checked' : ''}">
              <input type="checkbox" data-mod="${m}" ${mods.includes(m) ? 'checked' : ''} />
              <span>${m}</span>
            </label>
          `).join('');
          const keyOpts = D.SPECIAL_KEYS.map((k) => `<option value="${k}" ${step.key === k ? 'selected' : ''}>${k}</option>`).join('');
          return `
            <div class="bu-mod-checks">${modsHtml}</div>
            <div class="bu-field-row">
              <label class="bu-field">
                Klawisz z listy
                <select class="bu-select mono" data-prop-sel="key">
                  <option value="">(sam modyfikator / własny)</option>
                  ${keyOpts}
                </select>
              </label>
              <label class="bu-field" style="flex:0 0 140px;">
                Lub wpisz ręcznie
                <input type="text" class="bu-input mono" data-prop="key" value="${S.escHtml(step.key)}" placeholder="np. r, F4, SPACE" />
              </label>
            </div>
          `;
        }

        case 'ENTER':
          return `<div class="bu-hint">Wysyła pojedyncze naciśnięcie klawisza <code>ENTER</code> (możesz go powtórzyć w ustawieniach tego kafelka).</div>`;

        case 'MEDIA': {
          const opts = D.MEDIA_KEYS.map((m) => `<option value="${S.escHtml(m.code)}" ${step.mediaKey === m.code ? 'selected' : ''}>${S.escHtml(m.label)}</option>`).join('');
          return `
            <label class="bu-field">
              Klawisz multimedialny / systemowy (MEDIA)
              <select class="bu-select mono" data-prop="mediaKey">${opts}</select>
            </label>
          `;
        }

        case 'MOUSEMOVE':
          return `
            <div class="bu-field-row" style="align-items:center;">
              <div style="display:flex;gap:8px;flex:1;width:100%;">
                <label class="bu-field">
                  Oś X (-127..127)
                  <input type="number" class="bu-input mono" data-prop="x" min="-127" max="127" value="${Number(step.x) || 0}" />
                </label>
                <label class="bu-field">
                  Oś Y (-127..127)
                  <input type="number" class="bu-input mono" data-prop="y" min="-127" max="127" value="${Number(step.y) || 0}" />
                </label>
              </div>
              <div class="bu-mouse-pad bu-shrink" title="Klikaj, aby przesunąć X/Y o ±20 (z Shift o ±50)">
                <button type="button" data-mpad="-1,-1">↖</button>
                <button type="button" data-mpad="0,-1">↑</button>
                <button type="button" data-mpad="1,-1">↗</button>
                <button type="button" data-mpad="-1,0">←</button>
                <button type="button" data-mpad="0,0" title="Wyzeruj">0</button>
                <button type="button" data-mpad="1,0">→</button>
                <button type="button" data-mpad="-1,1">↙</button>
                <button type="button" data-mpad="0,1">↓</button>
                <button type="button" data-mpad="1,1">↘</button>
              </div>
            </div>
          `;

        case 'MOUSEACTION':
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Akcja przycisku / kółka myszy
                <select class="bu-select mono" data-prop="action">
                  <option value="LEFTCLICK" ${step.action === 'LEFTCLICK' ? 'selected' : ''}>LEFTCLICK (Lewy klik)</option>
                  <option value="RIGHTCLICK" ${step.action === 'RIGHTCLICK' ? 'selected' : ''}>RIGHTCLICK (Prawy klik)</option>
                  <option value="MIDDLECLICK" ${step.action === 'MIDDLECLICK' ? 'selected' : ''}>MIDDLECLICK (Środkowy klik)</option>
                  <option value="MOUSESCROLL" ${step.action === 'MOUSESCROLL' ? 'selected' : ''}>MOUSESCROLL (Przewijanie)</option>
                </select>
              </label>
              ${step.action === 'MOUSESCROLL' ? `
                <label class="bu-field" style="flex:0 0 120px;">
                  Kierunek (-127..127)
                  <input type="number" class="bu-input mono" data-prop="scroll" min="-127" max="127" value="${Number(step.scroll) || -3}" />
                </label>
              ` : ''}
            </div>
          `;

        case 'HOLD_RELEASE': {
          const opts = D.HOLDABLE_KEYS.map((k) => `<option value="${k}" ${step.key === k ? 'selected' : ''}>${k}</option>`).join('');
          return `
            <div class="bu-field-row">
              <label class="bu-field" style="flex:0 0 140px;">
                Akcja
                <select class="bu-select mono" data-prop="mode">
                  <option value="HOLD" ${step.mode === 'HOLD' ? 'selected' : ''}>HOLD (Wciśnij)</option>
                  <option value="RELEASE" ${step.mode === 'RELEASE' ? 'selected' : ''}>RELEASE (Puść)</option>
                </select>
              </label>
              <label class="bu-field">
                Klawisz / przycisk myszy (maks. 5 jednocześnie)
                <select class="bu-select mono" data-prop="key">${opts}</select>
              </label>
            </div>
          `;
        }

        case 'REPEAT':
          return `
            <label class="bu-field">
              Ile razy powtórzyć poprzednią linię skryptu
              <input type="number" class="bu-input mono" data-prop="count" min="1" max="9999" value="${Number(step.count) || 1}" />
            </label>
          `;

        case 'WAIT_FOR_BUTTON_PRESS':
          return `<div class="bu-hint">Wstrzymuje skrypt aż do ręcznego naciśnięcia środkowego przycisku <strong>OK</strong> na obudowie Flipper Zero.</div>`;

        case 'ALTCHAR': {
          const preOpts = D.ALTCHAR_PRESETS.map((p) => `<option value="${p.code}" ${step.code === p.code ? 'selected' : ''}>${S.escHtml(p.label)}</option>`).join('');
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Gotowy symbol (Alt+Numpad, Windows)
                <select class="bu-select mono" data-prop-sel="code">
                  <option value="">(własny kod liczbowy)</option>
                  ${preOpts}
                </select>
              </label>
              <label class="bu-field" style="flex:0 0 120px;">
                Kod liczbowy
                <input type="text" class="bu-input mono" data-prop="code" value="${S.escHtml(step.code)}" placeholder="0169" />
              </label>
            </div>
          `;
        }

        case 'GLOBE': {
          const gOpts = D.GLOBE_SHORTCUTS.map((g) => `<option value="${g.key}" ${step.key === g.key ? 'selected' : ''}>${S.escHtml(g.label)}</option>`).join('');
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Skrót macOS / iPadOS z klawiszem GLOBE (Fn)
                <select class="bu-select mono" data-prop-sel="key">
                  <option value="">(własny klawisz)</option>
                  ${gOpts}
                </select>
              </label>
              <label class="bu-field" style="flex:0 0 110px;">
                Klawisz
                <input type="text" class="bu-input mono" data-prop="key" value="${S.escHtml(step.key)}" placeholder="SPACE" />
              </label>
            </div>
          `;
        }

        case 'SYSRQ': {
          const sOpts = D.SYSRQ_KEYS.map((k) => `<option value="${k.key}" ${step.key === k.key ? 'selected' : ''}>${S.escHtml(k.label)}</option>`).join('');
          return `
            <label class="bu-field">
              Komenda jądra Linux (Alt + SysRq + klawisz)
              <select class="bu-select mono" data-prop="key">${sOpts}</select>
            </label>
          `;
        }

        case 'REM':
          return `
            <label class="bu-field">
              Treść komentarza (ignorowane podczas uruchamiania)
              <input type="text" class="bu-input mono" data-prop="text" value="${S.escHtml(step.text)}" placeholder="Opis sekcji..." />
            </label>
          `;

        default:
          return '';
      }
    }

    function buildStepSettingsHtml(step) {
      const o = S.getStepOpts(step);
      return `
        <div class="bu-step-settings">
          <div class="bu-step-settings-head">
            <span>Ustawienia tego kroku</span>
            <button type="button" class="bu-mini-btn" data-act="reset-opts">Resetuj opcje</button>
          </div>
          <div class="bu-step-settings-grid">
            <label class="bu-field">
              Powtórz ten krok (razy, 1–99)
              <input type="number" class="bu-input mono" data-opt="repeat" min="1" max="99" value="${o.repeat}" />
            </label>
            <label class="bu-field">
              Tempo pisania (ms/zn, 0=domyślne, min. 40)
              <input type="number" class="bu-input mono" data-opt="charDelay" min="0" max="5000" step="5" value="${o.charDelay}" />
            </label>
            <label class="bu-field">
              Opóźnienie PRZED krokiem (ms)
              <input type="number" class="bu-input mono" data-opt="delayBefore" min="0" max="60000" step="100" value="${o.delayBefore}" />
            </label>
            <label class="bu-field">
              Opóźnienie PO kroku / powtórzeniu (ms)
              <input type="number" class="bu-input mono" data-opt="delayAfter" min="0" max="60000" step="100" value="${o.delayAfter}" />
            </label>
            <label class="bu-field">
              Polskie znaki w tym kroku
              <select class="bu-select" data-opt="plMode">
                <option value="inherit" ${o.plMode === 'inherit' ? 'selected' : ''}>Globalne (z górnego paska)</option>
                <option value="ascii" ${o.plMode === 'ascii' ? 'selected' : ''}>Wymuś ASCII (bez ogonków)</option>
                <option value="altstring" ${o.plMode === 'altstring' ? 'selected' : ''}>Wymuś ALTSTRING (Windows)</option>
                <option value="raw" ${o.plMode === 'raw' ? 'selected' : ''}>Wymuś oryginał UTF-8</option>
              </select>
            </label>
            <label class="bu-field">
              Komentarz REM nad krokiem
              <input type="text" class="bu-input mono" data-opt="note" value="${S.escHtml(o.note)}" placeholder="opcjonalna etykieta..." />
            </label>
          </div>
        </div>
      `;
    }

    function buildMetaChipsHtml(step) {
      const badges = S.getStepOptBadges(step);
      if (badges.length === 0) return '';
      return badges.map((b) => `<span class="bu-meta-chip ${b.kind === 'time' ? 'is-time' : ''}">${S.escHtml(b.text)}</span>`).join('');
    }

    function renderSteps(stepWarningsMap = {}) {
      if (elStepCount) elStepCount.textContent = String(state.steps.length);
      if (elMobStepBadge) elMobStepBadge.textContent = String(state.steps.length);

      if (state.steps.length === 0) {
        elStepsList.innerHTML = `
          <div class="bu-steps-empty">
            <strong>Lista kroków jest pusta</strong>
            Wybierz inteligentne narzędzie, pojedynczy blok albo makro w panelu <strong>Narzędzia</strong>, lub użyj <strong>Importuj</strong>, aby wczytać plik <code>.txt</code> z Flippera.
          </div>
        `;
        return;
      }

      elStepsList.innerHTML = state.steps.map((step, idx) => {
        const def = D.COMMAND_MAP.get(step.type) || { code: step.type, badge: 'b-rem', smart: false };
        const enabled = step.enabled !== false;
        const warns = stepWarningsMap[step.id] || [];
        const isSimHere = simState.running && simState.activeStepId === step.id;
        const settingsOpen = openSettingsIds.has(step.id);
        const hasOpts = S.hasCustomOpts(step);

        const classes = ['bu-step-card'];
        if (def.smart) classes.push('is-smart');
        if (!enabled) classes.push('is-disabled');
        if (warns.length > 0 && enabled) classes.push('has-warn');
        if (isSimHere) classes.push('is-sim-active');

        return `
          <article class="${classes.join(' ')}" data-step-id="${step.id}" data-idx="${idx}">
            <div class="bu-step-head">
              <div class="bu-step-head-left">
                <span class="bu-drag-handle" title="Chwyć i przeciągnij, aby zmienić kolejność" aria-label="Przeciągnij">
                  ${G.iconSvg('drag', 15)}
                </span>
                <span class="bu-step-num">#${idx + 1}</span>
                <span class="bu-step-badge ${def.badge}">${S.escHtml(def.code)}</span>
                <span class="bu-step-meta-chips" data-meta-chips="${step.id}">${buildMetaChipsHtml(step)}</span>
                ${!enabled ? '<span class="bu-hint">(wyłączony)</span>' : ''}
              </div>
              <div class="bu-step-actions">
                <button type="button" class="bu-icon-btn ${settingsOpen ? 'is-active' : ''} ${hasOpts ? 'has-custom-opts' : ''}" data-act="settings" title="Ustawienia kroku (powtórzenia, opóźnienia, tempo, znaki PL)">
                  ${G.iconSvg('sliders', 14)}
                </button>
                <button type="button" class="bu-icon-btn" data-act="toggle" title="${enabled ? 'Wyłącz tymczasowo (zakomentuj jako REM)' : 'Włącz ponownie'}">
                  ${G.iconSvg(enabled ? 'eye' : 'eyeOff', 14)}
                </button>
                <button type="button" class="bu-icon-btn" data-act="up" ${idx === 0 ? 'disabled' : ''} title="Przesuń w górę">
                  ${G.iconSvg('up', 14)}
                </button>
                <button type="button" class="bu-icon-btn" data-act="down" ${idx === state.steps.length - 1 ? 'disabled' : ''} title="Przesuń w dół">
                  ${G.iconSvg('down', 14)}
                </button>
                <button type="button" class="bu-icon-btn" data-act="dup" title="Duplikuj blok">
                  ${G.iconSvg('duplicate', 14)}
                </button>
                <button type="button" class="bu-icon-btn bu-btn-danger" data-act="del" title="Usuń blok">
                  ${G.iconSvg('trash', 14)}
                </button>
              </div>
            </div>
            ${buildStepBodyHtml(step)}
            ${settingsOpen ? buildStepSettingsHtml(step) : ''}
            ${warns.length > 0 && enabled ? `<div class="bu-step-warn">${warns.map((w) => S.escHtml(w)).join('<br />')}</div>` : ''}
          </article>
        `;
      }).join('');
    }

    function updateStepDecorationsInPlace(stepWarningsMap) {
      elStepsList.querySelectorAll('.bu-step-card').forEach((card) => {
        const id = Number(card.dataset.stepId);
        const step = state.steps.find((x) => x.id === id);
        if (!step) return;
        const enabled = step.enabled !== false;
        const warns = enabled ? (stepWarningsMap[id] || []) : [];

        card.classList.toggle('has-warn', warns.length > 0);
        card.classList.toggle('is-sim-active', simState.running && simState.activeStepId === id);

        const chipsHost = card.querySelector(`[data-meta-chips="${id}"]`);
        if (chipsHost) chipsHost.innerHTML = buildMetaChipsHtml(step);

        const setBtn = card.querySelector('[data-act="settings"]');
        if (setBtn) setBtn.classList.toggle('has-custom-opts', S.hasCustomOpts(step));

        let warnBox = card.querySelector('.bu-step-warn');
        if (warns.length > 0) {
          if (!warnBox) {
            warnBox = document.createElement('div');
            warnBox.className = 'bu-step-warn';
            card.appendChild(warnBox);
          }
          warnBox.innerHTML = warns.map((w) => S.escHtml(w)).join('<br />');
        } else if (warnBox) {
          warnBox.remove();
        }
      });
    }

    // =======================================================================
    // 6. KOMPILACJA, PODGLĄD FLIPPERA, AUDYTOR I KOD DUCKYSCRIPT
    // =======================================================================
    function renderOutputs(rebuildSteps = false) {
      const compiled = S.compileScript(state);
      lastCompiled = compiled;

      if (rebuildSteps) renderSteps(compiled.stepWarnings);
      else updateStepDecorationsInPlace(compiled.stepWarnings);

      if (elMobErrBadge) {
        const errCnt = compiled.errors.length;
        elMobErrBadge.style.display = errCnt > 0 ? '' : 'none';
        elMobErrBadge.textContent = String(errCnt);
      }

      // W podglądzie na ekranie wyświetlany jest czysty kod roboczy (ukryty znak wodny dodawany przy eksporcie)
      if (elCodeOut) elCodeOut.innerHTML = S.highlightDuckyHtml(compiled.text);
      if (elLineNums) {
        const n = Math.max(1, compiled.lineCount);
        const arr = [];
        for (let i = 1; i <= n; i++) arr.push(i);
        elLineNums.textContent = arr.join('\n');
      }

      if (elStatsBar) {
        const sec = (compiled.totalMs / 1000).toFixed(1);
        elStatsBar.innerHTML = `
          <span class="bu-stat-pill">Linie: <strong>${compiled.lineCount}</strong></span>
          <span class="bu-stat-pill">Czas: <strong>~${sec}s${compiled.hasWaitButton ? '+OK' : ''}</strong></span>
          <span class="bu-stat-pill">Rozmiar: <strong>${compiled.bytes} B</strong></span>
          <span class="bu-stat-pill" style="border-color:var(--bu-accent-border);color:var(--bu-accent);"><strong>by Mecepy Studio</strong></span>
        `;
      }

      if (elAuditList) {
        const items = [];
        compiled.errors.forEach((err) => {
          items.push(`<div class="bu-audit-item is-err">${S.escHtml(err)}</div>`);
        });
        compiled.warnings.forEach((w) => {
          items.push(`<div class="bu-audit-item is-warn">${S.escHtml(w)}</div>`);
        });
        if (items.length === 0 && compiled.lineCount > 0) {
          items.push('<div class="bu-audit-item is-ok">Audyt OK — skrypt gotowy do pobrania lub wgrania po USB (UTF-8 bez BOM, LF · by Mecepy Studio).</div>');
        }
        elAuditList.innerHTML = items.join('');
      }

      if (elBtnUsbUploadLbl) {
        elBtnUsbUploadLbl.textContent = `Wgraj ${S.sanitizeFilename(state.filename)}.txt do /ext/badusb/`;
      }

      const usbConn = Boolean(USB && USB.isConnected());
      const visualInfo = {
        firmware: state.firmware,
        headerMode: state.header.mode,
        btCmd: state.header.btCmd,
        filename: S.sanitizeFilename(state.filename),
        deviceLabel: compiled.deviceLabel,
        os: state.os,
        plMode: state.plMode,
        lineCount: compiled.lineCount,
        stepCount: state.steps.filter((s) => s.enabled !== false).length,
        totalMs: compiled.totalMs,
        errorCount: compiled.errors.length,
        warnCount: compiled.warnings.length,
        usbConnected: usbConn,
        simRunning: simState.running,
        simLine: simState.line,
        simPct: simState.pct,
        simStepIndex: simState.stepIndex
      };

      G.renderFlipperVisual(elFlipperMount, visualInfo);
      G.renderConnectionDiagram(elConnMount, visualInfo);
      bindFlipperOkClick();
    }

    function bindFlipperOkClick() {
      if (!elFlipperMount) return;
      const okBtn = elFlipperMount.querySelector('.flp-ok-btn');
      if (okBtn && !okBtn.dataset.boundOk) {
        okBtn.dataset.boundOk = '1';
        okBtn.style.cursor = 'pointer';
        okBtn.addEventListener('click', () => {
          if (simState.running) stopSimulation();
          else startSimulation();
        });
      }
    }

    // =======================================================================
    // 7. SYMULATOR WYKONANIA NA ŻYWO
    // =======================================================================
    function startSimulation() {
      stopSimulation();
      const compiled = S.compileScript(state);
      lastCompiled = compiled;

      if (compiled.errors.length > 0) {
        showToast('Popraw błędy walidacji przed uruchomieniem symulacji.');
        return;
      }
      if (compiled.simTimeline.length === 0) {
        showToast('Brak aktywnych kroków do zasymulowania.');
        return;
      }

      simState.running = true;
      simState.activeStepId = null;
      simState.stepIndex = 0;
      simState.line = 'START';
      simState.pct = 0;

      if (elBtnSimPlay) elBtnSimPlay.style.display = 'none';
      if (elBtnSimStop) elBtnSimStop.style.display = '';
      if (elSimBox) elSimBox.style.display = '';
      if (elSimOutput) elSimOutput.textContent = '';
      if (elSimPct) elSimPct.textContent = '0%';
      if (elSimStatusText) elSimStatusText.textContent = 'Uruchamianie skryptu...';

      simController = S.createSimulator(compiled, {
        onStep(ev) {
          simState.activeStepId = ev.stepId;
          simState.stepIndex = ev.stepIndex;
          simState.line = ev.line;
          simState.pct = ev.pct;

          if (elSimStatusText) {
            elSimStatusText.textContent = `Krok ${ev.stepIndex}/${ev.totalSteps}: ${ev.line}${ev.accelerated ? ' (przyspieszone)' : ''}`;
          }
          if (elSimPct) elSimPct.textContent = `${ev.pct}%`;
          if (elSimOutput) {
            elSimOutput.textContent = ev.output || '(oczekiwanie...)';
            elSimOutput.scrollTop = elSimOutput.scrollHeight;
          }

          renderOutputs(false);

          if (ev.stepId && window.innerWidth > 900) {
            const card = elStepsList.querySelector(`[data-step-id="${ev.stepId}"]`);
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        },
        onDone(completed) {
          simController = null;
          simState.running = false;
          simState.activeStepId = null;
          if (elBtnSimPlay) elBtnSimPlay.style.display = '';
          if (elBtnSimStop) elBtnSimStop.style.display = 'none';
          if (elSimStatusText) {
            elSimStatusText.textContent = completed ? 'Symulacja zakończona pomyślnie.' : 'Symulacja zatrzymana.';
          }
          renderOutputs(false);
          if (completed) showToast('Symulacja skryptu zakończona.');
        }
      });
    }

    function stopSimulation() {
      if (simController) {
        simController.stop();
        simController = null;
      }
      simState.running = false;
      simState.activeStepId = null;
      if (elBtnSimPlay) elBtnSimPlay.style.display = '';
      if (elBtnSimStop) elBtnSimStop.style.display = 'none';
    }

    // =======================================================================
    // 8. MODAL WEB SERIAL API (BEZPOŚREDNIE WGRYWANIE PO USB Z ZNAKIEM WODNYM)
    // =======================================================================
    const usbLogLines = [];

    function appendUsbLog(line) {
      usbLogLines.push(line);
      while (usbLogLines.length > 80) usbLogLines.shift();
      if (elUsbLogOutput) {
        elUsbLogOutput.textContent = usbLogLines.join('\n');
        elUsbLogOutput.scrollTop = elUsbLogOutput.scrollHeight;
      }
    }

    function updateUsbUi(st) {
      const sup = USB ? USB.isSupported() : { ok: false, reason: 'Moduł badusb-serial.js nie został załadowany.' };
      const isConn = Boolean(st && st.connected);
      const isBusy = Boolean(st && st.busy);
      const info = st && st.deviceInfo;

      if (elUsbSupportWarn) {
        if (!sup.ok) {
          elUsbSupportWarn.style.display = '';
          elUsbSupportWarn.textContent = sup.reason;
        } else {
          elUsbSupportWarn.style.display = 'none';
        }
      }

      if (elBtnHudUsb) elBtnHudUsb.classList.toggle('is-connected', isConn);
      if (elHudUsbLabel) elHudUsbLabel.textContent = isConn ? (info && info.name ? info.name : 'Flipper') : 'USB';

      if (elUsbStatusDot) {
        elUsbStatusDot.className = 'bu-usb-dot';
        if (st && st.error) elUsbStatusDot.classList.add('is-err');
        else if (isBusy) elUsbStatusDot.classList.add('is-busy');
        else if (isConn) elUsbStatusDot.classList.add('is-connected');
      }

      if (elUsbConnBadge) {
        elUsbConnBadge.textContent = isBusy
          ? 'Trwa transmisja USB...'
          : (isConn ? `Połączono: ${info ? info.name : 'Flipper Zero'}` : 'Rozłączono');
      }

      if (elUsbDeviceInfo) {
        if (isConn && info) {
          elUsbDeviceInfo.textContent = `Firmware: ${info.firmware}${info.version ? ' · ' + info.version : ''} · Katalog: /ext/badusb/`;
        } else {
          elUsbDeviceInfo.textContent = 'Podłącz Flipper Zero kablem USB-C i zamknij qFlipper przed połączeniem.';
        }
      }

      if (elBtnUsbConnect) {
        elBtnUsbConnect.style.display = isConn ? 'none' : '';
        elBtnUsbConnect.disabled = !sup.ok || isBusy;
      }
      if (elBtnUsbDisconn) {
        elBtnUsbDisconn.style.display = isConn ? '' : 'none';
        elBtnUsbDisconn.disabled = isBusy;
      }
      if (elBtnUsbUpload) elBtnUsbUpload.disabled = !isConn || isBusy;
      if (elBtnUsbListFiles) elBtnUsbListFiles.disabled = !isConn || isBusy;

      if (!isConn && elUsbSdFilesList) {
        elUsbSdFilesList.innerHTML = '<div class="bu-hint" style="text-align:center;padding:12px;">Połącz urządzenie, aby przeglądać, wczytywać do edytora lub usuwać skrypty z karty SD.</div>';
      }

      renderOutputs(false);
    }

    function renderUsbSdFiles(files) {
      if (!elUsbSdFilesList) return;
      if (!Array.isArray(files) || files.length === 0) {
        elUsbSdFilesList.innerHTML = '<div class="bu-hint" style="text-align:center;padding:12px;">Katalog /ext/badusb/ na karcie SD jest pusty.</div>';
        return;
      }

      elUsbSdFilesList.innerHTML = files.map((f) => `
        <div class="bu-slot-row" data-sd-file="${S.escHtml(f.name)}">
          <div class="bu-slot-meta">
            <strong>${S.escHtml(f.name)}</strong>
            <span>${S.escHtml(f.path)} · ${f.size} B</span>
          </div>
          <div class="bu-btn-row">
            <button type="button" class="bu-btn bu-btn-xs bu-btn-accent" data-sd-act="load">Wczytaj</button>
            <button type="button" class="bu-btn bu-btn-xs bu-btn-danger" data-sd-act="del">Usuń</button>
          </div>
        </div>
      `).join('');
    }

    async function refreshUsbFilesList() {
      if (!USB || !USB.isConnected()) return;
      try {
        const files = await USB.listBadUsbFiles();
        renderUsbSdFiles(files);
      } catch (err) {
        showToast(err && err.message ? err.message : 'Błąd odczytu plików z karty SD.');
      }
    }

    function openUsbModal() {
      if (!elUsbModal) return;
      updateUsbUi(USB ? {
        connected: USB.isConnected(),
        busy: USB.isBusy(),
        deviceInfo: USB.getDeviceInfo()
      } : {});
      elUsbModal.classList.add('is-open');
    }

    function closeUsbModal() {
      if (elUsbModal) elUsbModal.classList.remove('is-open');
    }

    function initUsbBridge() {
      if (elBtnWebSerial) elBtnWebSerial.addEventListener('click', openUsbModal);
      if (elBtnHudUsb) elBtnHudUsb.addEventListener('click', openUsbModal);
      if (elBtnCloseUsb) elBtnCloseUsb.addEventListener('click', closeUsbModal);
      if (elUsbModal) {
        elUsbModal.addEventListener('click', (e) => {
          if (e.target === elUsbModal) closeUsbModal();
        });
      }

      if (!USB) return;

      USB.onStatusChange((st) => updateUsbUi(st));
      USB.onLog((line) => appendUsbLog(line));

      if (elBtnUsbConnect) {
        elBtnUsbConnect.addEventListener('click', async () => {
          try {
            await USB.connect();
            showToast('Połączono z Flipper Zero po USB!');
            await refreshUsbFilesList();
          } catch (err) {
            if (err && err.message) showToast(err.message);
          }
        });
      }

      if (elBtnUsbDisconn) {
        elBtnUsbDisconn.addEventListener('click', async () => {
          await USB.disconnect();
          showToast('Rozłączono Flipper Zero.');
        });
      }

      if (elBtnUsbListFiles) {
        elBtnUsbListFiles.addEventListener('click', refreshUsbFilesList);
      }

      if (elBtnUsbUpload) {
        elBtnUsbUpload.addEventListener('click', async () => {
          const compiled = lastCompiled || S.compileScript(state);
          if (compiled.errors.length > 0) {
            showToast('Popraw błędy walidacji przed wgraniem na Flippera.');
            return;
          }
          if (!compiled.text.trim()) {
            showToast('Skrypt jest pusty.');
            return;
          }
          try {
            const exportPayload = S.buildExportScript(state, compiled);
            const res = await USB.uploadScript(state.filename, exportPayload);
            showToast(`Wgrano ${res.name} (${res.bytes} B) do /ext/badusb/!`);
            await refreshUsbFilesList();
          } catch (err) {
            showToast(err && err.message ? err.message : 'Błąd wgrywania skryptu.');
          }
        });
      }

      if (elUsbSdFilesList) {
        elUsbSdFilesList.addEventListener('click', async (e) => {
          const row = e.target.closest('[data-sd-file]');
          const btn = e.target.closest('[data-sd-act]');
          if (!row || !btn) return;
          const fname = row.dataset.sdFile;
          const act = btn.dataset.sdAct;

          if (act === 'load') {
            try {
              const res = await USB.readScript(fname);
              pushHistory(true);
              stopSimulation();
              const parsed = S.parseDuckyTxt(res.content, buildDefaultState().header);
              if (parsed.detectedFw && D.FIRMWARES[parsed.detectedFw]) {
                state.firmware = parsed.detectedFw;
              }
              state.filename = S.sanitizeFilename(res.name);
              state.header = parsed.header;
              state.steps = assignStepIds(parsed.steps);
              persistState();
              renderAll();
              closeUsbModal();
              setMobilePane('editor');
              showToast(`Wczytano z Flippera: ${res.name} (${state.steps.length} kroków).`);
            } catch (err) {
              showToast(err && err.message ? err.message : 'Nie udało się wczytać pliku z SD.');
            }
          } else if (act === 'del') {
            if (!window.confirm(`Usunąć plik ${fname} z karty SD Flipper Zero?`)) return;
            try {
              await USB.deleteScript(fname);
              showToast(`Usunięto z SD: ${fname}`);
              await refreshUsbFilesList();
            } catch (err) {
              showToast(err && err.message ? err.message : 'Nie udało się usunąć pliku z SD.');
            }
          }
        });
      }
    }

    // =======================================================================
    // 9. MODAL ZAPISANYCH SLOTÓW PROJEKTÓW
    // =======================================================================
    function renderSlotsUi() {
      const slots = S.listSavedSlots();
      if (elSavedSlotsCount) elSavedSlotsCount.textContent = String(slots.length);
      if (!elSavedSlotsList) return;

      if (slots.length === 0) {
        elSavedSlotsList.innerHTML = '<div class="bu-hint" style="text-align:center;padding:14px;">Brak zapisanych projektów. Wpisz nazwę powyżej i kliknij „Zapisz obecny”.</div>';
        return;
      }

      elSavedSlotsList.innerHTML = slots.map((sl) => {
        const dt = sl.savedAt ? new Date(sl.savedAt).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
        return `
          <div class="bu-slot-row" data-slot-id="${S.escHtml(sl.id)}">
            <div class="bu-slot-meta">
              <strong>${S.escHtml(sl.name)}</strong>
              <span>${S.escHtml((sl.firmware || 'momentum').toUpperCase())} · ${S.escHtml((sl.os || 'windows').toUpperCase())} · ${sl.stepCount || 0} kr. · ${S.escHtml(dt)}</span>
            </div>
            <div class="bu-btn-row">
              <button type="button" class="bu-btn bu-btn-xs bu-btn-accent" data-slot-act="load">Wczytaj</button>
              <button type="button" class="bu-btn bu-btn-xs bu-btn-danger" data-slot-act="del">Usuń</button>
            </div>
          </div>
        `;
      }).join('');
    }

    function openProjectsModal() {
      if (!elProjectsModal) return;
      if (elInpNewSlotName) elInpNewSlotName.value = state.filename || 'payload';
      renderSlotsUi();
      elProjectsModal.classList.add('is-open');
    }

    function closeProjectsModal() {
      if (elProjectsModal) elProjectsModal.classList.remove('is-open');
    }

    // =======================================================================
    // 10. INTEGRACJA Z SYSTEMEM MOTYWÓW MECEPY (../motywy.js)
    // =======================================================================
    function syncThemeControlsUi() {
      const disabled = localStorage.getItem(THEMES_DISABLED_KEY) === '1';
      document.documentElement.dataset.themeSync = disabled ? 'off' : 'on';

      if (elBtnThemeSync) {
        elBtnThemeSync.classList.toggle('is-active', !disabled);
        elBtnThemeSync.setAttribute('aria-pressed', String(!disabled));
      }
      if (elThemeSyncLabel) {
        elThemeSyncLabel.textContent = disabled ? 'Motyw: WYŁ' : 'Motyw: WŁ';
      }

      const activeKey = document.documentElement.getAttribute('data-season');
      const api = window.MECEPY_THEMES;
      if (elSidebarTheme) {
        if (disabled) elSidebarTheme.textContent = 'Wyłączony (Obsidian)';
        else if (activeKey && api && api.THEMES && api.THEMES[activeKey]) elSidebarTheme.textContent = api.THEMES[activeKey].menuPL || activeKey;
        else if (activeKey === 'mini-dzien') elSidebarTheme.textContent = 'Święto nietypowe (Auto)';
        else elSidebarTheme.textContent = 'Domyślny (Obsidian)';
      }

      renderThemePickerList();
    }

    function renderThemePickerList() {
      if (!elPopThemeList) return;
      const api = window.MECEPY_THEMES;
      if (!api || !api.THEMES) {
        elPopThemeList.innerHTML = '<div class="bu-hint" style="padding:6px;">Motywy ze strony głównej (../motywy.js) działają automatycznie na domenie mecepy.github.io.</div>';
        return;
      }

      const q = (elPopThemeSearch ? elPopThemeSearch.value : '').trim().toLowerCase();
      const activeKey = document.documentElement.getAttribute('data-season') || '';
      const entries = Object.entries(api.THEMES).filter(([key, cfg]) => {
        if (!q) return true;
        return `${cfg.menuPL || ''} ${key} ${cfg.badge || ''} ${cfg.dateLabel || ''}`.toLowerCase().includes(q);
      });

      elPopThemeList.innerHTML = entries.slice(0, 60).map(([key, cfg]) => `
        <button type="button" class="bu-theme-opt ${key === activeKey ? 'is-active' : ''}" data-pick-theme="${S.escHtml(key)}">
          <span class="bu-season-dot" style="background:${S.escHtml(cfg.color || '#ff8200')};box-shadow:0 0 6px ${S.escHtml(cfg.color || '#ff8200')};"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">${S.escHtml(cfg.menuPL || key)}</span>
        </button>
      `).join('') || '<div class="bu-hint" style="padding:6px;">Brak pasujących motywów.</div>';
    }

    function initThemeBridge() {
      if (elBtnThemeSync) {
        elBtnThemeSync.addEventListener('click', () => {
          const nextDisabled = localStorage.getItem(THEMES_DISABLED_KEY) !== '1';
          try {
            if (nextDisabled) localStorage.setItem(THEMES_DISABLED_KEY, '1');
            else localStorage.removeItem(THEMES_DISABLED_KEY);
          } catch (_e) {}

          if (window.MECEPY_THEMES && !nextDisabled) window.MECEPY_THEMES.resetAuto();
          syncThemeControlsUi();
          showToast(nextDisabled ? 'Wyłączono motyw sezonowy (tryb bazowy).' : 'Włączono motywy MECEPY.');
        });
      }

      if (elBtnHudSettings && elHudPopover) {
        elBtnHudSettings.addEventListener('click', (e) => {
          e.stopPropagation();
          const open = elHudPopover.classList.toggle('is-open');
          elBtnHudSettings.setAttribute('aria-expanded', String(open));
          if (open) syncThemeControlsUi();
        });

        document.addEventListener('click', (e) => {
          if (elHudPopover.classList.contains('is-open') && !elHudPopover.contains(e.target) && !elBtnHudSettings.contains(e.target)) {
            elHudPopover.classList.remove('is-open');
            elBtnHudSettings.setAttribute('aria-expanded', 'false');
          }
        });
      }

      if (elPopThemeSearch) elPopThemeSearch.addEventListener('input', renderThemePickerList);

      if (elPopThemeList) {
        elPopThemeList.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-pick-theme]');
          if (!btn || !window.MECEPY_THEMES) return;
          try { localStorage.removeItem(THEMES_DISABLED_KEY); } catch (_e) {}
          window.MECEPY_THEMES.previewSpecial(btn.dataset.pickTheme);
          syncThemeControlsUi();
        });
      }

      if (elBtnPopThemeAuto) {
        elBtnPopThemeAuto.addEventListener('click', () => {
          try { localStorage.removeItem(THEMES_DISABLED_KEY); } catch (_e) {}
          if (window.MECEPY_THEMES) window.MECEPY_THEMES.resetAuto();
          syncThemeControlsUi();
          showToast('Przywrócono automatyczny motyw na dziś.');
        });
      }

      if (elBtnPopThemeRand) {
        elBtnPopThemeRand.addEventListener('click', () => {
          if (!window.MECEPY_THEMES || !window.MECEPY_THEMES.THEMES) {
            showToast('Biblioteka motywów ładuje się na domenie mecepy.github.io.');
            return;
          }
          const keys = Object.keys(window.MECEPY_THEMES.THEMES);
          const pick = keys[Math.floor(Math.random() * keys.length)];
          try { localStorage.removeItem(THEMES_DISABLED_KEY); } catch (_e) {}
          window.MECEPY_THEMES.previewSpecial(pick);
          syncThemeControlsUi();
          showToast(`Wylosowano motyw: ${window.MECEPY_THEMES.THEMES[pick].menuPL || pick}`);
        });
      }

      if (elBtnPopReplay) {
        elBtnPopReplay.addEventListener('click', () => {
          if (elHudPopover) elHudPopover.classList.remove('is-open');
          if (window.BadUSBIntro && typeof window.BadUSBIntro.replay === 'function') {
            window.BadUSBIntro.replay();
          } else {
            showToast('Moduł animacji startowej nie jest załadowany.');
          }
        });
      }

      syncThemeControlsUi();
      window.addEventListener('load', syncThemeControlsUi);
      setTimeout(syncThemeControlsUi, 450);
    }

    // =======================================================================
    // 11. GŁÓWNA PĘTLA RENDERU I OBSŁUGA ZDARZEŃ
    // =======================================================================
    function renderAll() {
      if (elInpFilename) elInpFilename.value = state.filename || 'payload';
      renderTopControls();
      renderHeaderPanel();
      renderPalette();
      renderLibrary();
      renderOutputs(true);
      renderSlotsUi();
      updateUndoRedoBtns();
    }

    // Przełączniki Firmware / OS / PL
    document.querySelectorAll('[data-fw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.firmware === btn.dataset.fw) return;
        pushHistory(true);
        stopSimulation();
        state.firmware = btn.dataset.fw;
        const fw = D.FIRMWARES[state.firmware];
        if (fw && state.header.mode === 'bt') state.header.btCmd = fw.btDefaultCmd || 'BT_ID';
        persistState();
        renderAll();
      });
    });

    document.querySelectorAll('[data-os]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.os === btn.dataset.os) return;
        pushHistory(true);
        state.os = btn.dataset.os;
        persistState();
        renderTopControls();
        renderLibrary();
        renderOutputs(true);
      });
    });

    document.querySelectorAll('[data-pl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.plMode === btn.dataset.pl) return;
        pushHistory(true);
        state.plMode = btn.dataset.pl;
        persistState();
        renderTopControls();
        renderOutputs(false);
      });
    });

    // Tryb nagłówka HID
    document.querySelectorAll('[data-hmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled || state.header.mode === btn.dataset.hmode) return;
        pushHistory(true);
        state.header.mode = btn.dataset.hmode;
        persistState();
        renderHeaderPanel();
        renderOutputs(false);
      });
    });

    if (elInpInitDelay) {
      elInpInitDelay.addEventListener('input', () => {
        pushHistory(false);
        state.header.initDelay = elInpInitDelay.value;
        persistState();
        renderOutputs(false);
      });
    }

    if (elInpGlobalDelay) {
      elInpGlobalDelay.addEventListener('input', () => {
        pushHistory(false);
        state.header.defaultDelay = elInpGlobalDelay.value;
        persistState();
        renderOutputs(false);
      });
    }

    if (elInpFilename) {
      elInpFilename.addEventListener('input', () => {
        state.filename = elInpFilename.value;
        persistState();
        renderOutputs(false);
      });
    }

    // Kategorie palety bloków
    if (elPaletteCatTabs) {
      elPaletteCatTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-palcat]');
        if (!btn) return;
        activePalCat = btn.dataset.palcat;
        renderPalette();
      });
    }

    // Zakładki Makra / Szablony i wyszukiwarka
    document.querySelectorAll('[data-libtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLibTab = btn.dataset.libtab;
        renderLibrary();
      });
    });

    if (elMacroSearch) elMacroSearch.addEventListener('input', renderLibrary);

    // Dodawanie bloku z palety
    if (elPalette) {
      elPalette.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-add-cmd]');
        if (!btn || btn.disabled) return;
        pushHistory(true);
        stopSimulation();
        const type = btn.dataset.addCmd;
        const newStep = makeStep(type);
        state.steps.push(newStep);
        persistState();
        renderOutputs(true);

        const def = D.COMMAND_MAP.get(type);
        if (window.innerWidth <= 900) {
          showToast(`Dodano: ${def ? def.label : type} (krok #${state.steps.length})`);
        } else if (elStepsList.lastElementChild) {
          elStepsList.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    // Dodawanie makr i ładowanie pełnych szablonów
    if (elMacroList) {
      elMacroList.addEventListener('click', (e) => {
        const macroBtn = e.target.closest('[data-add-macro]');
        if (macroBtn) {
          const macro = (D.OS_MACROS[state.os] || []).find((m) => m.id === macroBtn.dataset.addMacro);
          if (!macro) return;
          pushHistory(true);
          stopSimulation();
          macro.steps.forEach((st) => state.steps.push(makeStep(st.type, st)));
          persistState();
          renderOutputs(true);
          showToast(`Dodano makro: ${macro.title}`);
          if (window.innerWidth > 900 && elStepsList.lastElementChild) {
            elStepsList.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
          return;
        }

        const tplBtn = e.target.closest('[data-load-tpl]');
        if (tplBtn) {
          const tpl = D.TEMPLATES.find((t) => t.id === tplBtn.dataset.loadTpl);
          if (!tpl) return;
          if (state.steps.length > 0 && !window.confirm(`Załadować szablon „${tpl.title}”? Zastąpi to obecne kroki (możesz cofnąć przez Ctrl+Z).`)) {
            return;
          }
          pushHistory(true);
          stopSimulation();
          openSettingsIds.clear();
          state.os = tpl.os || state.os;
          state.filename = tpl.filename || 'payload';
          state.header = Object.assign(buildDefaultState().header, tpl.header || {});
          state.steps = tpl.steps.map((st) => makeStep(st.type, st));
          persistState();
          renderAll();
          if (window.innerWidth <= 900) setMobilePane('editor');
          showToast(`Załadowano szablon: ${tpl.title}`);
        }
      });
    }

    // Delegacja zdarzeń w edytorze kroków
    if (elStepsList) {
      elStepsList.addEventListener('click', (e) => {
        const card = e.target.closest('.bu-step-card');
        if (!card) return;
        const idx = Number(card.dataset.idx);
        const step = state.steps[idx];
        if (!step) return;

        // Szybkie opóźnienie DELAY
        const qMs = e.target.closest('[data-quick-ms]');
        if (qMs) {
          pushHistory(true);
          step.ms = Number(qMs.dataset.quickMs);
          persistState();
          renderOutputs(true);
          return;
        }

        // Pad kierunkowy myszy
        const mPad = e.target.closest('[data-mpad]');
        if (mPad) {
          pushHistory(true);
          const [dx, dy] = mPad.dataset.mpad.split(',').map(Number);
          if (dx === 0 && dy === 0) {
            step.x = 0;
            step.y = 0;
          } else {
            const mult = e.shiftKey ? 50 : 20;
            step.x = Math.max(-127, Math.min(127, (Number(step.x) || 0) + dx * mult));
            step.y = Math.max(-127, Math.min(127, (Number(step.y) || 0) + dy * mult));
          }
          persistState();
          renderOutputs(true);
          return;
        }

        const actBtn = e.target.closest('[data-act]');
        if (!actBtn || actBtn.disabled) return;
        const act = actBtn.dataset.act;

        if (act === 'settings') {
          if (openSettingsIds.has(step.id)) openSettingsIds.delete(step.id);
          else openSettingsIds.add(step.id);
          renderOutputs(true);
          return;
        }

        if (act === 'reset-opts') {
          pushHistory(true);
          step.opts = D.normalizeStepOpts({});
          persistState();
          renderOutputs(true);
          showToast('Zresetowano ustawienia tego kroku.');
          return;
        }

        pushHistory(true);
        stopSimulation();

        if (act === 'del') {
          openSettingsIds.delete(step.id);
          state.steps.splice(idx, 1);
        } else if (act === 'up' && idx > 0) {
          [state.steps[idx - 1], state.steps[idx]] = [state.steps[idx], state.steps[idx - 1]];
        } else if (act === 'down' && idx < state.steps.length - 1) {
          [state.steps[idx + 1], state.steps[idx]] = [state.steps[idx], state.steps[idx + 1]];
        } else if (act === 'dup') {
          const clone = JSON.parse(JSON.stringify(step));
          clone.id = nextStepId++;
          state.steps.splice(idx + 1, 0, clone);
        } else if (act === 'toggle') {
          step.enabled = step.enabled === false;
        }

        persistState();
        renderOutputs(true);
      });

      elStepsList.addEventListener('input', (e) => {
        const card = e.target.closest('.bu-step-card');
        if (!card) return;
        const step = state.steps[Number(card.dataset.idx)];
        if (!step) return;

        // Edycja ustawień kafelka (opts)
        const optKey = e.target.dataset.opt;
        if (optKey) {
          pushHistory(false);
          step.opts = D.normalizeStepOpts(step.opts);
          step.opts[optKey] = e.target.type === 'number' ? Number(e.target.value) : e.target.value;
          step.opts = D.normalizeStepOpts(step.opts);
          persistState();
          renderOutputs(false);
          return;
        }

        const prop = e.target.dataset.prop;
        if (prop) {
          pushHistory(false);
          step[prop] = e.target.type === 'number' ? Number(e.target.value) : e.target.value;
          persistState();
          renderOutputs(false);
        }
      });

      elStepsList.addEventListener('change', (e) => {
        const card = e.target.closest('.bu-step-card');
        if (!card) return;
        const step = state.steps[Number(card.dataset.idx)];
        if (!step) return;

        const optKey = e.target.dataset.opt;
        if (optKey) {
          pushHistory(true);
          step.opts = D.normalizeStepOpts(step.opts);
          step.opts[optKey] = e.target.type === 'number' ? Number(e.target.value) : e.target.value;
          step.opts = D.normalizeStepOpts(step.opts);
          persistState();
          renderOutputs(false);
          return;
        }

        if (e.target.dataset.mod) {
          pushHistory(true);
          const mod = e.target.dataset.mod;
          const set = new Set(Array.isArray(step.mods) ? step.mods : []);
          if (e.target.checked) set.add(mod);
          else set.delete(mod);
          step.mods = Array.from(set);
          const pill = e.target.closest('.bu-mod-pill');
          if (pill) pill.classList.toggle('is-checked', e.target.checked);
          persistState();
          renderOutputs(false);
          return;
        }

        if (e.target.dataset.propChk) {
          pushHistory(true);
          step[e.target.dataset.propChk] = e.target.checked;
          persistState();
          renderOutputs(false);
          return;
        }

        if (e.target.dataset.propSel) {
          const val = e.target.value;
          if (!val) return;
          pushHistory(true);
          const targetProp = e.target.dataset.propSel;
          step[targetProp] = val;
          const mirrorInp = card.querySelector(`[data-prop="${targetProp}"]`);
          if (mirrorInp) mirrorInp.value = val;
          persistState();
          renderOutputs(false);
          return;
        }

        if (e.target.dataset.prop === 'action' && step.type === 'MOUSEACTION') {
          pushHistory(true);
          step.action = e.target.value;
          persistState();
          renderOutputs(true);
          return;
        }

        if (e.target.dataset.prop) {
          pushHistory(true);
          step[e.target.dataset.prop] = e.target.value;
          persistState();
          renderOutputs(false);
        }
      });

      // Drag & Drop przez uchwyt .bu-drag-handle
      let dragIdx = null;

      elStepsList.addEventListener('pointerdown', (e) => {
        const card = e.target.closest('.bu-step-card');
        if (card) card.draggable = Boolean(e.target.closest('.bu-drag-handle'));
      });

      elStepsList.addEventListener('dragstart', (e) => {
        const card = e.target.closest('.bu-step-card');
        if (!card || !card.draggable) { e.preventDefault(); return; }
        dragIdx = Number(card.dataset.idx);
        card.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(dragIdx));
      });

      elStepsList.addEventListener('dragover', (e) => {
        if (dragIdx === null) return;
        e.preventDefault();
        const card = e.target.closest('.bu-step-card');
        elStepsList.querySelectorAll('.bu-step-card.is-drag-over').forEach((c) => c.classList.remove('is-drag-over'));
        if (card && Number(card.dataset.idx) !== dragIdx) {
          card.classList.add('is-drag-over');
        }
      });

      elStepsList.addEventListener('drop', (e) => {
        if (dragIdx === null) return;
        e.preventDefault();
        const card = e.target.closest('.bu-step-card');
        if (!card) return;
        const toIdx = Number(card.dataset.idx);
        if (Number.isInteger(toIdx) && toIdx !== dragIdx) {
          pushHistory(true);
          stopSimulation();
          const [moved] = state.steps.splice(dragIdx, 1);
          state.steps.splice(toIdx, 0, moved);
          persistState();
          renderOutputs(true);
        }
      });

      elStepsList.addEventListener('dragend', () => {
        dragIdx = null;
        elStepsList.querySelectorAll('.bu-step-card').forEach((c) => {
          c.draggable = false;
          c.classList.remove('is-dragging', 'is-drag-over');
        });
      });
    }

    // Pasek edytora, symulator i eksport
    if (elBtnUndo) elBtnUndo.addEventListener('click', doUndo);
    if (elBtnRedo) elBtnRedo.addEventListener('click', doRedo);
    if (elBtnSimPlay) elBtnSimPlay.addEventListener('click', startSimulation);
    if (elBtnSimStop) elBtnSimStop.addEventListener('click', stopSimulation);

    if (elBtnClearSteps) {
      elBtnClearSteps.addEventListener('click', () => {
        if (state.steps.length === 0) return;
        if (!window.confirm('Wyczyścić wszystkie kroki? (Możesz cofnąć przez Ctrl+Z)')) return;
        pushHistory(true);
        stopSimulation();
        openSettingsIds.clear();
        state.steps = [];
        persistState();
        renderOutputs(true);
        showToast('Wyczyszczono listę kroków.');
      });
    }

    // Import .txt / .json
    const triggerFilePick = () => { if (elFileImport) elFileImport.click(); };
    if (elBtnImportTxt) elBtnImportTxt.addEventListener('click', triggerFilePick);
    if (elBtnPopImport) elBtnPopImport.addEventListener('click', () => {
      if (elHudPopover) elHudPopover.classList.remove('is-open');
      triggerFilePick();
    });

    if (elFileImport) {
      elFileImport.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const content = String(reader.result || '');
          pushHistory(true);
          stopSimulation();
          openSettingsIds.clear();

          if (/\.json$/i.test(file.name) || content.trim().startsWith('{')) {
            const parsed = S.parseProjectJson(content);
            if (!parsed.ok) {
              showToast(parsed.reason || 'Nie udało się wczytać pliku JSON.');
              return;
            }
            const d = parsed.data;
            state.firmware = D.FIRMWARES[d.firmware] ? d.firmware : 'momentum';
            state.os = D.OS_MACROS[d.os] ? d.os : 'windows';
            state.plMode = ['ascii', 'altstring', 'raw'].includes(d.plMode) ? d.plMode : 'ascii';
            state.filename = d.filename || S.sanitizeFilename(file.name.replace(/\.badusb\.json$/i, ''));
            state.header = Object.assign(buildDefaultState().header, d.header || {});
            state.steps = assignStepIds(d.steps);
            persistState();
            renderAll();
            showToast(`Wczytano projekt JSON (${state.steps.length} kroków).`);
          } else {
            const parsed = S.parseDuckyTxt(content, buildDefaultState().header);
            if (parsed.detectedFw && D.FIRMWARES[parsed.detectedFw]) {
              state.firmware = parsed.detectedFw;
            }
            state.filename = S.sanitizeFilename(file.name);
            state.header = parsed.header;
            state.steps = assignStepIds(parsed.steps);
            persistState();
            renderAll();
            showToast(`Zaimportowano ${file.name} (${state.steps.length} kroków).`);
          }
        };
        reader.readAsText(file, 'utf-8');
        elFileImport.value = '';
      });
    }

    if (elBtnPopExport) {
      elBtnPopExport.addEventListener('click', () => {
        const fname = S.downloadJsonFile(state, state.filename);
        if (elHudPopover) elHudPopover.classList.remove('is-open');
        showToast(`Zapisano kopię projektu: ${fname}`);
      });
    }

    if (elBtnPopReset) {
      elBtnPopReset.addEventListener('click', () => {
        if (!window.confirm('Przywrócić domyślny projekt startowy?')) return;
        pushHistory(true);
        stopSimulation();
        openSettingsIds.clear();
        state = buildDefaultState();
        persistState();
        if (elHudPopover) elHudPopover.classList.remove('is-open');
        renderAll();
        showToast('Przywrócono projekt startowy.');
      });
    }

    // Kopiowanie gotowego skryptu (z sygnaturą i ukrytym znakiem wodnym)
    if (elBtnCopy) {
      elBtnCopy.addEventListener('click', async () => {
        const compiled = lastCompiled || S.compileScript(state);
        if (!compiled.text.trim()) {
          showToast('Skrypt jest pusty — dodaj najpierw kroki.');
          return;
        }
        const exportPayload = S.buildExportScript(state, compiled);
        try {
          await navigator.clipboard.writeText(exportPayload);
          showToast('Skopiowano kod DuckyScript do schowka.');
        } catch (_e) {
          const ta = document.createElement('textarea');
          ta.value = exportPayload;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          showToast('Skopiowano kod DuckyScript do schowka.');
        }
      });
    }

    // Pobieranie pliku .txt (z sygnaturą i ukrytym znakiem wodnym)
    if (elBtnDownload) {
      elBtnDownload.addEventListener('click', () => {
        const compiled = lastCompiled || S.compileScript(state);
        if (compiled.errors.length > 0) {
          showToast('Popraw błędy walidacji (czerwony komunikat) przed pobraniem.');
          return;
        }
        if (!compiled.text.trim()) {
          showToast('Skrypt jest pusty — dodaj najpierw kroki.');
          return;
        }
        const exportPayload = S.buildExportScript(state, compiled);
        const fname = S.downloadTxtFile(exportPayload, state.filename);
        showToast(`Pobrano ${fname} (UTF-8 bez BOM, LF).`);
      });
    }

    // Sloty projektów
    if (elBtnOpenProjects) elBtnOpenProjects.addEventListener('click', openProjectsModal);
    if (elBtnSaveSlot) elBtnSaveSlot.addEventListener('click', openProjectsModal);
    if (elBtnCloseProj) elBtnCloseProj.addEventListener('click', closeProjectsModal);
    if (elProjectsModal) {
      elProjectsModal.addEventListener('click', (e) => {
        if (e.target === elProjectsModal) closeProjectsModal();
      });
    }

    if (elBtnConfirmSlot) {
      elBtnConfirmSlot.addEventListener('click', () => {
        const name = (elInpNewSlotName ? elInpNewSlotName.value : '') || state.filename || 'payload';
        const res = S.saveSlot(name, state);
        renderSlotsUi();
        showToast(`Zapisano projekt: ${res.entry.name}`);
      });
    }

    if (elSavedSlotsList) {
      elSavedSlotsList.addEventListener('click', (e) => {
        const row = e.target.closest('[data-slot-id]');
        const btn = e.target.closest('[data-slot-act]');
        if (!row || !btn) return;
        const id = row.dataset.slotId;
        const act = btn.dataset.slotAct;

        if (act === 'del') {
          S.deleteSlot(id);
          renderSlotsUi();
          showToast('Usunięto zapisany projekt.');
        } else if (act === 'load') {
          const slot = S.listSavedSlots().find((s) => s.id === id);
          if (!slot || !slot.snapshot) return;
          pushHistory(true);
          stopSimulation();
          openSettingsIds.clear();
          restoreFromSnapshot(JSON.stringify(slot.snapshot));
          closeProjectsModal();
          setMobilePane('editor');
          showToast(`Wczytano projekt: ${slot.name}`);
        }
      });
    }

    // Skróty klawiszowe (Ctrl+Z / Ctrl+Y / Esc)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (elUsbModal && elUsbModal.classList.contains('is-open')) {
          closeUsbModal();
          return;
        }
        if (elProjectsModal && elProjectsModal.classList.contains('is-open')) {
          closeProjectsModal();
          return;
        }
        if (elHudPopover && elHudPopover.classList.contains('is-open')) {
          elHudPopover.classList.remove('is-open');
          if (elBtnHudSettings) elBtnHudSettings.setAttribute('aria-expanded', 'false');
          return;
        }
        if (simState.running) {
          stopSimulation();
          return;
        }
      }

      const inEditable = e.target && e.target.closest('input, textarea, select');
      if (inEditable) return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        doUndo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        doRedo();
      }
    });

    // Start
    initThemeBridge();
    initUsbBridge();
    setMobilePane(activeMobPane);
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
