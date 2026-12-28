/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v4.0 — Główny Kontroler Interfejsu (UI)
   Plik: badusb-ui.js (Etap 8/9 v4.0 — Pełnoekranowy Virtual Flipper OS
   Desk Mode + zrzut PNG, 1-Click Auto-Fix, Smart Paste, kontekstowe
   podpowiedzi kroków, Profile czasowe, Paleta Komend Ctrl+K, Kreator Celu,
   dwukierunkowy Tryb PRO, Oś czasu, Własne Makra, Zen Mode, Web Serial
   Quick Flash + telemetria baterii/SD, QR & Share URL, Weryfikator CRC)
   Wymaga: badusb-grafika.js, badusb-dane.js, badusb-silnik.js,
           badusb-narzedzia.js, badusb-flipper-os.js, badusb-serial.js,
           badusb-audio.js
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   ========================================================================== */
(function () {
  'use strict';

  const STATE_KEY = 'mecepy_badusb_state_v1';
  const ZEN_KEY = 'mecepy_badusb_zen_v4';
  const THEMES_DISABLED_KEY = 'mecepy_themes_disabled';
  const MAX_HISTORY = 60;

  function boot() {
    const G   = window.BadUSBGrafika;
    const D   = window.BadUSBDane;
    const S   = window.BadUSBSilnik;
    const N   = window.BadUSBNarzedzia || null;
    const FOS = window.BadUSBFlipperOS || null;
    const USB = window.BadUSBSerial || null;
    const AUD = window.BadUSBAudio || null;

    if (!G || !D || !S) {
      console.error('[MECEPY BadUSB] Brak wymaganych modułów bazowych (grafika/dane/silnik).');
      return;
    }

    G.hydrateStaticIcons(document);
    if (N && typeof N.initTooltips === 'function') N.initTooltips();

    const sfx = (kind) => {
      if (AUD && typeof AUD.playUi === 'function') AUD.playUi(kind);
    };
    const grantXp = (pts) => {
      if (FOS && typeof FOS.addXp === 'function') FOS.addXp(pts);
    };

    // =======================================================================
    // 1. REFERENCJE DO ELEMENTÓW DOM
    // =======================================================================
    const $ = (id) => document.getElementById(id);

    const elHudFwStatus       = $('hudFwStatus');
    const elBtnCmdPalette     = $('btnCmdPalette');
    const elBtnOpenWizard     = $('btnOpenWizard');
    const elBtnHudQuickFlash  = $('btnHudQuickFlash');
    const elBtnHudUsb         = $('btnHudUsb');
    const elHudUsbLabel       = $('hudUsbLabel');
    const elBtnZenMode        = $('btnZenMode');
    const elBtnHudAudio       = $('btnHudAudio');
    const elHudAudioIco       = $('hudAudioIco');
    const elBtnThemeSync      = $('btnThemeSync');
    const elThemeSyncLabel    = $('themeSyncLabel');
    const elBtnHudSettings    = $('btnHudSettings');
    const elHudPopover        = $('hudSettingsPopover');
    const elBtnPopThemeAuto   = $('btnPopThemeAuto');
    const elBtnPopThemeRand   = $('btnPopThemeRandom');
    const elSidebarTheme      = $('sidebarThemeName');
    const elPopThemeSearch    = $('popThemeSearch');
    const elPopThemeList      = $('popThemeList');
    const elChkPopAudio       = $('chkPopAudioEnabled');
    const elChkPopUiSfx       = $('chkPopUiSfx');
    const elBtnPopOpenQr      = $('btnPopOpenQr');
    const elBtnPopOpenCrc     = $('btnPopOpenCrc');
    const elBtnPopExport      = $('btnPopExportJson');
    const elBtnPopImport      = $('btnPopImportFile');
    const elBtnPopDocsLink    = $('btnPopDocsLink');
    const elBtnPopReplay      = $('btnPopReplayIntro');
    const elBtnPopReset       = $('btnPopResetDefault');

    const elWorkspace         = $('buWorkspace');
    const elMobileNav         = $('buMobileNav');
    const elMobStepBadge      = $('mobStepBadge');
    const elMobErrBadge       = $('mobErrBadge');

    // Lewa kolumna
    const elBtnModeBt         = $('btnModeBt');
    const elHeaderFields      = $('headerFields');
    const elInpInitDelay      = $('inpInitDelay');
    const elInpGlobalDelay    = $('inpGlobalDelay');
    const elHeaderHint        = $('headerHint');
    const elPaletteCatTabs    = $('paletteCatTabs');
    const elPalette           = $('commandPalette');
    const elMacroOsLabel      = $('macroOsLabel');
    const elMacroSearch       = $('macroSearch');
    const elBtnSaveCustomMac  = $('btnSaveCustomMacro');
    const elMacroList         = $('macroList');

    // Smart Assist + Zmienne globalne + Edytor kroków
    const elInpSmartPaste     = $('inpSmartPaste');
    const elBtnSmartPasteAdd  = $('btnSmartPasteAdd');
    const elTimingPresetsBar  = $('timingPresetsBar');
    const elBtnToggleVars     = $('btnToggleVars');
    const elVarsCountLabel    = $('varsCountLabel');
    const elBtnAddVar         = $('btnAddVar');
    const elVarsBody          = $('varsBody');
    const elVarsList          = $('varsList');

    const elStepCount         = $('stepCountLabel');
    const elBtnUndo           = $('btnUndo');
    const elBtnRedo           = $('btnRedo');
    const elBtnToggleCompact  = $('btnToggleCompact');
    const elBtnOpenProjects   = $('btnOpenProjects');
    const elSavedSlotsCount   = $('savedSlotsCount');
    const elBtnImportTxt      = $('btnImportTxt');
    const elBtnClearSteps     = $('btnClearSteps');
    const elStepsList         = $('stepsList');
    const elNextSuggestList   = $('nextStepSuggestList');

    // Virtual Flipper OS + Desk Mode + Symulator
    const elBtnFlipperHome    = $('btnFlipperHome');
    const elBtnFlipperZoom    = $('btnFlipperZoom');
    const elBtnSimPlay        = $('btnSimPlay');
    const elBtnSimStop        = $('btnSimStop');
    const elFlipperMount      = $('flipperVisualMount');
    const elConnMount         = $('connectionVisualMount');
    const elSimBox            = $('simScreenBox');
    const elSimStatusText     = $('simStatusText');
    const elSimPct            = $('simProgressPct');
    const elBtnSimPause       = $('btnSimPause');
    const elBtnSimStep        = $('btnSimStep');
    const elBtnSimWaitOk      = $('btnSimWaitOk');
    const elSelSimSpeed       = $('selSimSpeed');
    const elSimLiveKeys       = $('simLiveKeys');
    const elSimMouseDot       = $('simMouseDot');
    const elSimMouseCoords    = $('simMouseCoords');
    const elSimOutput         = $('simOutput');

    // Warstwa Pełnoekranowa Flippera (Desk Mode)
    const elFlpFsOverlay      = $('flipperFsOverlay');
    const elFlpFsHwBadge      = $('flpFsHwBadge');
    const elBtnFlpFsHome      = $('btnFlpFsHome');
    const elBtnFlpFsTheme     = $('btnFlpFsTheme');
    const elBtnFlpFsShot      = $('btnFlpFsShot');
    const elBtnFlpFsClose     = $('btnFlpFsClose');
    const elFlpFsStage        = $('flipperFsStage');

    // Kod, Oś czasu, Tryb PRO, Inspektor, Auto-Fix i Eksport
    const elBtnToggleProCode  = $('btnToggleProCode');
    const elStatsBar          = $('statsBar');
    const elTimelineMeta      = $('timelineMeta');
    const elTimelineBar       = $('timelineBar');
    const elSelKbdInspect     = $('selKbdInspect');
    const elKbdInspectResult  = $('kbdInspectResult');
    const elAuditList         = $('auditList');
    const elCodePreviewWrap   = $('codePreviewWrap');
    const elLineNums          = $('lineNums');
    const elCodeOut           = $('codeOut');
    const elProCodeWrap       = $('proCodeWrap');
    const elTxtProCode        = $('txtProCode');
    const elBtnProCancel      = $('btnProCancel');
    const elBtnProApply       = $('btnProApply');
    const elInpFilename       = $('inpFilename');
    const elBtnCopy           = $('btnCopy');
    const elBtnDownload       = $('btnDownload');
    const elBtnWebSerial      = $('btnWebSerial');
    const elBtnOpenQrShare    = $('btnOpenQrShare');
    const elBtnSaveSlot       = $('btnSaveSlot');
    const elBtnExportMultiOs  = $('btnExportMultiOs');
    const elBtnOpenCrcModal   = $('btnOpenCrcModal');

    // Modal 1: Zapisane projekty
    const elProjectsModal     = $('projectsModal');
    const elBtnCloseProj      = $('btnCloseProjectsModal');
    const elInpNewSlotName    = $('inpNewSlotName');
    const elBtnConfirmSlot    = $('btnConfirmSaveSlot');
    const elSavedSlotsList    = $('savedSlotsList');

    // Modal 2: USB Web Serial + Telemetria baterii i microSD
    const elUsbModal          = $('usbModal');
    const elBtnCloseUsb       = $('btnCloseUsbModal');
    const elUsbSupportWarn    = $('usbSupportWarn');
    const elUsbStatusDot      = $('usbStatusDot');
    const elUsbConnBadge      = $('usbConnBadge');
    const elUsbDeviceInfo     = $('usbDeviceInfo');
    const elBtnUsbConnect     = $('btnUsbConnect');
    const elBtnUsbDisconn     = $('btnUsbDisconnect');
    const elUsbHwTelemetry    = $('usbHwTelemetry');
    const elUsbBatPct         = $('usbBatPct');
    const elUsbBatBar         = $('usbBatBar');
    const elUsbBatSub         = $('usbBatSub');
    const elUsbSdFree         = $('usbSdFree');
    const elUsbSdBar          = $('usbSdBar');
    const elUsbSdSub          = $('usbSdSub');
    const elBtnUsbUpload      = $('btnUsbUpload');
    const elBtnUsbUploadLbl   = $('btnUsbUploadLabel');
    const elBtnUsbListFiles   = $('btnUsbListFiles');
    const elUsbSdFilesList    = $('usbSdFilesList');
    const elUsbLogOutput      = $('usbLogOutput');

    // Modal 3: QR & Share URL
    const elQrModal           = $('qrModal');
    const elBtnCloseQr        = $('btnCloseQrModal');
    const elQrCanvas          = $('qrCanvas');
    const elQrMetaInfo        = $('qrMetaInfo');
    const elInpShareUrl       = $('inpShareUrl');
    const elBtnCopyShareUrl   = $('btnCopyShareUrl');
    const elBtnDownloadQrPng  = $('btnDownloadQrPng');
    const elBtnShareNative    = $('btnShareNative');

    // Modal 4: Weryfikator CRC
    const elCrcModal          = $('crcModal');
    const elBtnCloseCrc       = $('btnCloseCrcModal');
    const elBtnCrcPickFile    = $('btnCrcPickFile');
    const elBtnCrcUseCurrent  = $('btnCrcUseCurrent');
    const elBtnCrcCheck       = $('btnCrcCheck');
    const elTxtCrcInput       = $('txtCrcInput');
    const elCrcResultBox      = $('crcResultBox');

    // Modal 5: Paleta Komend (Ctrl + K)
    const elCmdModal          = $('cmdPaletteModal');
    const elInpCmdSearch      = $('inpCmdSearch');
    const elCmdList           = $('cmdPaletteList');

    // Modal 6: Kreator Celu (Wizard)
    const elWizModal          = $('wizardModal');
    const elBtnCloseWiz       = $('btnCloseWizardModal');
    const elWizScenarioGrid   = $('wizScenarioGrid');
    const elWizFields         = $('wizFields');
    const elChkWizAppend      = $('chkWizAppend');
    const elBtnWizGenerate    = $('btnWizGenerate');

    const elFileImport        = $('fileImportInput');
    const elFileCrcInput      = $('fileCrcInput');
    const elToastHost         = $('toastHost');

    // =======================================================================
    // 2. STAN APLIKACJI, HISTORIA UNDO/REDO, ZEN MODE, TRYB PRO I SYMULATOR
    // =======================================================================
    let nextStepId = 1;
    let activePalCat = 'smart';
    let activeLibTab = 'macros';
    let activeMobPane = 'editor';
    let activeQrMode = 'project';
    let activeTimingPreset = 'safe';
    let kbdInspectLayout = 'en-US';
    let varsPanelOpen = false;
    let compactMode = false;
    let proCodeMode = false;
    let zenMode = false;
    let lastCompiled = null;
    let currentSuggestions = [];

    // Stan Palety Komend Ctrl+K i Kreatora Celu
    let cmdFilteredItems = [];
    let cmdSelectedIdx = 0;
    let activeWizScenarioId = (S.WIZARD_SCENARIOS && S.WIZARD_SCENARIOS[0]) ? S.WIZARD_SCENARIOS[0].id : 'url_popup';

    const openSettingsIds = new Set();
    const expandedCompactIds = new Set();

    let simController = null;
    let simState = {
      running: false,
      paused: false,
      waitingOk: false,
      activeStepId: null,
      stepIndex: 0,
      line: '',
      pct: 0
    };

    const undoStack = [];
    const redoStack = [];
    let typingSnapshotTimer = null;

    try {
      zenMode = localStorage.getItem(ZEN_KEY) === '1';
    } catch (_e) {}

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
        variables: firstTpl && Array.isArray(firstTpl.variables) ? S.normalizeVariables(firstTpl.variables) : [],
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
        merged.variables = S.normalizeVariables(raw.variables);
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
        variables: src.variables,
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

    function applyImportedStateObject(parsed) {
      if (!parsed || !Array.isArray(parsed.steps)) return;
      state.firmware = D.FIRMWARES[parsed.firmware] ? parsed.firmware : 'momentum';
      state.os = D.OS_MACROS[parsed.os] ? parsed.os : 'windows';
      state.plMode = ['ascii', 'altstring', 'raw'].includes(parsed.plMode) ? parsed.plMode : 'ascii';
      state.filename = parsed.filename || 'payload';
      state.header = Object.assign(buildDefaultState().header, parsed.header || {});
      state.variables = S.normalizeVariables(parsed.variables);
      state.steps = assignStepIds(parsed.steps);
      if (state.variables.length > 0) setVarsPanelOpen(true);
      persistState();
      renderAll();
    }

    function restoreFromSnapshot(snapStr) {
      try {
        applyImportedStateObject(JSON.parse(snapStr));
      } catch (_e) {}
    }

    function doUndo() {
      if (undoStack.length === 0) return;
      stopSimulation();
      redoStack.push(cloneStateSnapshot(state));
      restoreFromSnapshot(undoStack.pop());
      updateUndoRedoBtns();
      sfx('move');
      showToast('Cofnięto ostatnią zmianę.');
    }

    function doRedo() {
      if (redoStack.length === 0) return;
      stopSimulation();
      undoStack.push(cloneStateSnapshot(state));
      restoreFromSnapshot(redoStack.pop());
      updateUndoRedoBtns();
      sfx('move');
      showToast('Ponowiono zmianę.');
    }

    function updateUndoRedoBtns() {
      if (elBtnUndo) elBtnUndo.disabled = undoStack.length === 0;
      if (elBtnRedo) elBtnRedo.disabled = redoStack.length === 0;
    }

    // =======================================================================
    // 3. TOASTY, SCHOWEK, AUDIO HUD, ZEN MODE I NAWIGACJA MOBILNA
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
      }, 2700);
    }

    async function copyToClipboard(text) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_e) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      }
    }

    function applyZenModeUi() {
      if (elWorkspace) elWorkspace.classList.toggle('is-zen', zenMode);
      if (elBtnZenMode) {
        elBtnZenMode.classList.toggle('is-active', zenMode);
        elBtnZenMode.setAttribute('aria-pressed', String(zenMode));
      }
    }

    function toggleZenMode() {
      zenMode = !zenMode;
      try { localStorage.setItem(ZEN_KEY, zenMode ? '1' : '0'); } catch (_e) {}
      applyZenModeUi();
      sfx('toggle');
      showToast(zenMode ? 'Tryb Skupienia (Zen Mode): ukryto lewy panel (używaj Ctrl+K / Smart Paste).' : 'Przywrócono pełny układ 3-kolumnowy.');
    }

    if (elBtnZenMode) {
      elBtnZenMode.addEventListener('click', toggleZenMode);
    }

    function syncAudioControlsUi() {
      const muted = AUD ? AUD.isMuted() : true;
      const uiOn = AUD ? AUD.isUiSfxEnabled() : false;

      if (elBtnHudAudio) {
        elBtnHudAudio.classList.toggle('is-active', !muted);
        elBtnHudAudio.setAttribute('aria-pressed', String(!muted));
      }
      if (elHudAudioIco) {
        elHudAudioIco.innerHTML = G.iconSvg(muted ? 'volumeOff' : 'volumeOn', 16);
      }
      if (elChkPopAudio) elChkPopAudio.checked = !muted;
      if (elChkPopUiSfx) {
        elChkPopUiSfx.checked = uiOn;
        elChkPopUiSfx.disabled = muted;
      }
    }

    function initAudioControls() {
      syncAudioControlsUi();
      if (!AUD) return;

      AUD.onChange(syncAudioControlsUi);

      if (elBtnHudAudio) {
        elBtnHudAudio.addEventListener('click', () => {
          const nextMuted = AUD.toggleMute();
          syncAudioControlsUi();
          if (!nextMuted) AUD.playUi('toggle');
          showToast(nextMuted ? 'Wyciszono dźwięk studio.' : 'Włączono dźwięk studio.');
        });
      }

      if (elChkPopAudio) {
        elChkPopAudio.addEventListener('change', () => {
          AUD.setMuted(!elChkPopAudio.checked);
          syncAudioControlsUi();
          if (elChkPopAudio.checked) AUD.playUi('toggle');
        });
      }

      if (elChkPopUiSfx) {
        elChkPopUiSfx.addEventListener('change', () => {
          AUD.setUiSfxEnabled(elChkPopUiSfx.checked);
          syncAudioControlsUi();
          if (elChkPopUiSfx.checked) AUD.playUi('click');
        });
      }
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
        if (btn) {
          sfx('click');
          setMobilePane(btn.dataset.mobTarget);
        }
      });
    }

    // =======================================================================
    // 4. PEŁNOEKRANOWY VIRTUAL FLIPPER OS (ZOOM / DESK MODE)
    // =======================================================================
    function syncFlipperFsChrome() {
      if (elBtnFlpFsTheme && FOS && typeof FOS.getThemeInfo === 'function') {
        const th = FOS.getThemeInfo();
        elBtnFlpFsTheme.textContent = `LCD: ${th.name}`;
      }
      if (elFlpFsHwBadge) {
        const usbConn = Boolean(USB && USB.isConnected());
        if (usbConn) {
          const dev = USB.getDeviceInfo();
          const tel = typeof USB.getTelemetry === 'function' ? USB.getTelemetry() : null;
          const bat = tel && tel.battery && tel.battery.charge != null ? ` · BAT ${tel.battery.charge}%` : '';
          const sd = tel && tel.storage && tel.storage.mounted ? ` · SD ${tel.storage.freeLabel}` : '';
          elFlpFsHwBadge.textContent = `USB LIVE: ${(dev && dev.name) || 'Flipper'}${bat}${sd}`;
        } else {
          const lv = FOS && typeof FOS.getLevelInfo === 'function' ? FOS.getLevelInfo() : null;
          elFlpFsHwBadge.textContent = lv ? `LOCAL OS · LVL ${lv.lvl} (${lv.xp} XP)` : 'LOCAL OS';
        }
      }
    }

    function openFlipperFullscreen() {
      if (!elFlpFsOverlay || !elFlpFsStage) return;
      if (N && typeof N.hideTooltip === 'function') N.hideTooltip(true);
      if (G.enterFullscreen(elFlpFsOverlay, elFlpFsStage)) {
        syncFlipperFsChrome();
        sfx('toggle');
      }
    }

    function closeFlipperFullscreen() {
      if (G.exitFullscreen()) {
        sfx('click');
      }
    }

    function initFlipperFullscreen() {
      if (elBtnFlipperZoom) {
        elBtnFlipperZoom.addEventListener('click', openFlipperFullscreen);
      }
      if (elBtnFlpFsClose) {
        elBtnFlpFsClose.addEventListener('click', closeFlipperFullscreen);
      }
      if (elBtnFlpFsHome) {
        elBtnFlpFsHome.addEventListener('click', () => {
          sfx('click');
          if (FOS && typeof FOS.goHome === 'function') FOS.goHome();
        });
      }
      if (elBtnFlpFsTheme) {
        elBtnFlpFsTheme.addEventListener('click', () => {
          if (FOS && typeof FOS.cycleTheme === 'function') {
            const next = FOS.cycleTheme(1);
            syncFlipperFsChrome();
            sfx('click');
            showToast(`Podświetlenie LCD: ${next.name}`);
          }
        });
      }
      if (elBtnFlpFsShot) {
        elBtnFlpFsShot.addEventListener('click', () => {
          const fname = FOS && typeof FOS.exportScreenshot === 'function'
            ? FOS.exportScreenshot()
            : G.exportLcdPng(elFlpFsStage, `flipper_${S.sanitizeFilename(state.filename)}`);
          if (fname) {
            sfx('success');
            showToast(`Zapisano zrzut ekranu LCD: ${fname}`);
          }
        });
      }

      // Kliknięcie obudowy lub ekranu LCD (poza przyciskami) powiększa Flippera na cały ekran
      if (typeof G.onShellClick === 'function') {
        G.onShellClick((_ev, isFs) => {
          if (!isFs) openFlipperFullscreen();
        });
      }

      // Kliknięcie pustego tła wokół obudowy w pełnym ekranie zamyka Desk Mode
      if (elFlpFsOverlay) {
        elFlpFsOverlay.addEventListener('click', (e) => {
          if (e.target === elFlpFsOverlay || e.target === elFlpFsStage) {
            closeFlipperFullscreen();
          }
        });
      }

      if (typeof G.onFullscreenChange === 'function') {
        G.onFullscreenChange((isFs) => {
          if (isFs) syncFlipperFsChrome();
        });
      }
    }

    // =======================================================================
    // 5. SMART ASSIST: SMART PASTE, PROFILE CZASOWE I PODPOWIEDZI KROKÓW
    // =======================================================================
    function handleSmartPasteSubmit() {
      if (!elInpSmartPaste) return;
      const raw = elInpSmartPaste.value.trim();
      if (!raw) {
        elInpSmartPaste.focus();
        return;
      }

      const res = S.parseSmartPaste(raw, state.os);
      if (!res.ok || !Array.isArray(res.steps) || res.steps.length === 0) {
        sfx('error');
        showToast(res.summary || 'Nie udało się rozpoznać polecenia.');
        return;
      }

      pushHistory(true);
      stopSimulation();
      const added = assignStepIds(res.steps);
      added.forEach((st) => {
        state.steps.push(st);
        if (compactMode) expandedCompactIds.add(st.id);
      });
      elInpSmartPaste.value = '';
      persistState();
      renderOutputs(true);
      sfx('add');
      grantXp(6);
      showToast(res.summary);

      if (window.innerWidth > 900 && elStepsList && elStepsList.lastElementChild) {
        elStepsList.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    if (elBtnSmartPasteAdd) {
      elBtnSmartPasteAdd.addEventListener('click', handleSmartPasteSubmit);
    }
    if (elInpSmartPaste) {
      elInpSmartPaste.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSmartPasteSubmit();
        }
      });
    }

    function syncTimingButtonsUi() {
      if (!elTimingPresetsBar) return;
      elTimingPresetsBar.querySelectorAll('[data-timing]').forEach((b) => {
        b.classList.toggle('is-accent', b.dataset.timing === activeTimingPreset);
      });
    }

    if (elTimingPresetsBar) {
      elTimingPresetsBar.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-timing]');
        if (!btn) return;
        const presetId = btn.dataset.timing;
        pushHistory(true);
        stopSimulation();
        const res = S.applyTimingPreset(state, presetId);
        activeTimingPreset = presetId;
        syncTimingButtonsUi();
        persistState();
        renderHeaderPanel();
        renderOutputs(true);
        sfx('toggle');
        if (res && res.message) showToast(res.message);
      });
    }

    function renderNextStepSuggestions() {
      if (!elNextSuggestList || typeof S.getNextStepSuggestions !== 'function') return;
      currentSuggestions = S.getNextStepSuggestions(state);
      elNextSuggestList.innerHTML = currentSuggestions.map((sug, idx) => `
        <button type="button" class="bu-ns-chip" data-suggest-idx="${idx}">${S.escHtml(sug.label)}</button>
      `).join('');
    }

    if (elNextSuggestList) {
      elNextSuggestList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-suggest-idx]');
        if (!btn) return;
        const sug = currentSuggestions[Number(btn.dataset.suggestIdx)];
        if (!sug || !sug.step) return;

        pushHistory(true);
        stopSimulation();
        const [newStep] = assignStepIds([JSON.parse(JSON.stringify(sug.step))]);
        state.steps.push(newStep);
        if (compactMode) expandedCompactIds.add(newStep.id);
        persistState();
        renderOutputs(true);
        sfx('add');
        grantXp(3);
        if (window.innerWidth > 900 && elStepsList && elStepsList.lastElementChild) {
          elStepsList.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    // =======================================================================
    // 6. PANEL ZMIENNYCH GLOBALNYCH {{NAZWA}}
    // =======================================================================
    function setVarsPanelOpen(open) {
      varsPanelOpen = Boolean(open);
      if (elVarsBody) elVarsBody.style.display = varsPanelOpen ? '' : 'none';
      if (elBtnToggleVars) elBtnToggleVars.setAttribute('aria-expanded', String(varsPanelOpen));
    }

    function renderVariablesPanel() {
      const vars = Array.isArray(state.variables) ? state.variables : [];
      if (elVarsCountLabel) elVarsCountLabel.textContent = String(vars.length);
      if (!elVarsList) return;

      if (vars.length === 0) {
        elVarsList.innerHTML = '<div class="bu-hint" style="text-align:center;padding:6px;">Brak zmiennych. Kliknij <strong>+ Zmienna</strong>, aby dodać np. <code>URL</code> lub <code>PLIK</code>.</div>';
        return;
      }

      elVarsList.innerHTML = vars.map((v, idx) => `
        <div class="bu-var-row" data-var-idx="${idx}">
          <input type="text" class="bu-input mono" data-var-field="name" value="${S.escHtml(v.name)}" placeholder="NAZWA" maxlength="32" aria-label="Nazwa zmiennej" />
          <input type="text" class="bu-input mono" data-var-field="value" value="${S.escHtml(v.value)}" placeholder="Wartość podstawiana..." aria-label="Wartość zmiennej" />
          <div class="bu-btn-row" style="flex-wrap:nowrap;">
            <button type="button" class="bu-icon-btn" data-var-act="copy" title="Kopiuj znacznik {{${S.escHtml(v.name || 'VAR')}}}" style="width:28px;height:28px;">${G.iconSvg('copy', 13)}</button>
            <button type="button" class="bu-icon-btn bu-btn-danger" data-var-act="del" title="Usuń zmienną" style="width:28px;height:28px;">${G.iconSvg('trash', 13)}</button>
          </div>
        </div>
      `).join('');
    }

    if (elBtnToggleVars) {
      elBtnToggleVars.addEventListener('click', () => {
        sfx('click');
        setVarsPanelOpen(!varsPanelOpen);
      });
    }

    if (elBtnAddVar) {
      elBtnAddVar.addEventListener('click', () => {
        pushHistory(true);
        if (!Array.isArray(state.variables)) state.variables = [];
        const baseNames = ['URL', 'PLIK', 'FOLDER', 'TEKST', 'HOST'];
        const used = new Set(state.variables.map((v) => String(v.name || '').toUpperCase()));
        const pick = baseNames.find((n) => !used.has(n)) || `VAR_${state.variables.length + 1}`;
        state.variables.push({ name: pick, value: '' });
        setVarsPanelOpen(true);
        persistState();
        renderVariablesPanel();
        renderOutputs(false);
        sfx('add');
      });
    }

    if (elVarsList) {
      elVarsList.addEventListener('input', (e) => {
        const row = e.target.closest('[data-var-idx]');
        const field = e.target.dataset.varField;
        if (!row || !field) return;
        const idx = Number(row.dataset.varIdx);
        if (!state.variables[idx]) return;

        pushHistory(false);
        if (field === 'name') {
          const clean = e.target.value.replace(/[^A-Za-z0-9_.-]/g, '').toUpperCase().slice(0, 32);
          state.variables[idx].name = clean;
          if (e.target.value !== clean) e.target.value = clean;
        } else {
          state.variables[idx].value = e.target.value;
        }
        persistState();
        renderOutputs(false);
      });

      elVarsList.addEventListener('click', async (e) => {
        const row = e.target.closest('[data-var-idx]');
        const btn = e.target.closest('[data-var-act]');
        if (!row || !btn) return;
        const idx = Number(row.dataset.varIdx);
        const item = state.variables[idx];
        if (!item) return;

        if (btn.dataset.varAct === 'del') {
          pushHistory(true);
          state.variables.splice(idx, 1);
          persistState();
          renderVariablesPanel();
          renderOutputs(false);
          sfx('delete');
        } else if (btn.dataset.varAct === 'copy') {
          const token = `{{${item.name || 'VAR'}}}`;
          await copyToClipboard(token);
          sfx('click');
          showToast(`Skopiowano ${token} — wklej w dowolne pole kroku.`);
        }
      });
    }

    // =======================================================================
    // 7. GÓRNY PASEK, NAGŁÓWEK HID, PALETA I BIBLIOTEKA (W TYM WŁASNE MAKRA)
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
            sfx('click');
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
          sfx('click');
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
            sfx('click');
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
          sfx('click');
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
          <button type="button" class="bu-cmd-btn ${cmd.smart ? 'is-smart-btn' : ''}" data-add-cmd="${S.escHtml(cmd.type)}" data-help-key="${S.escHtml(cmd.type)}" ${supported ? '' : 'disabled'}>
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

    function saveCurrentAsCustomMacro() {
      if (state.steps.length === 0) {
        sfx('error');
        showToast('Dodaj najpierw kroki do edytora, zanim zapiszesz własne makro.');
        return;
      }
      const proposed = state.filename && state.filename !== 'payload' ? state.filename : `Makro_${state.os}`;
      const name = window.prompt('Nazwa własnego makra (zapisze obecne kroki z edytora):', proposed);
      if (!name || !name.trim()) return;

      const res = S.saveCustomMacro(name.trim(), state.steps, state.os);
      if (res.ok) {
        activeLibTab = 'custom';
        renderLibrary();
        sfx('success');
        grantXp(8);
        showToast(`Zapisano własne makro: „${res.entry.title}” (${res.entry.steps.length} kr.).`);
      }
    }

    if (elBtnSaveCustomMac) {
      elBtnSaveCustomMac.addEventListener('click', saveCurrentAsCustomMacro);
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
      } else if (activeLibTab === 'templates') {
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
      } else {
        // Zakładka: Własne makra użytkownika
        const list = S.listCustomMacros().filter((cm) => {
          if (!q) return true;
          return `${cm.title} ${cm.os || ''}`.toLowerCase().includes(q);
        });
        if (list.length === 0) {
          elMacroList.innerHTML = '<div class="bu-hint" style="text-align:center;padding:12px;">Brak własnych makr. Ułóż sekwencję w edytorze i kliknij <strong>+ Własne</strong>.</div>';
          return;
        }
        elMacroList.innerHTML = list.map((cm) => `
          <div class="bu-custom-macro-row">
            <button type="button" class="bu-macro-btn" data-add-custom-macro="${S.escHtml(cm.id)}">
              <div class="bu-macro-top">
                <strong>+ ${S.escHtml(cm.title)}</strong>
                <span class="bu-macro-steps-tag">${(cm.steps || []).length} kr.</span>
              </div>
              <span>Własne makro (${S.escHtml((cm.os || 'all').toUpperCase())}) — kliknij, aby dopisać kroki</span>
            </button>
            <button type="button" class="bu-icon-btn bu-btn-danger" data-del-custom-macro="${S.escHtml(cm.id)}" title="Usuń własne makro" style="height:auto;width:30px;">${G.iconSvg('trash', 13)}</button>
          </div>
        `).join('');
      }
    }

    // =======================================================================
    // 8. FORMULARZE WSZYSTKICH 30 BLOKÓW + PODSUMOWANIE KOMPAKTOWE + OPCJE
    // =======================================================================
    function buildStepCompactSummary(step) {
      const cut = (s, n = 48) => {
        const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
        return t.length > n ? `${t.slice(0, n - 1)}…` : (t || '(puste)');
      };

      switch (step.type) {
        case 'SMART_RUN_APP':     return `${cut(step.app, 28)}${step.args ? ' ' + cut(step.args, 20) : ''}${step.asAdmin ? ' [ADMIN]' : ''} · +${step.waitMs || 800}ms`;
        case 'SMART_OPEN_FOLDER': return cut(step.path, 52);
        case 'SMART_OPEN_URL':    return `${cut(step.url, 42)}${step.incognito ? ' [INCOGNITO]' : ''}`;
        case 'SMART_SHELL_CMD':   return `[${step.shell || 'ps'}] ${cut(step.command, 44)}`;
        case 'SMART_CREATE_FILE': return `${cut(step.path, 36)} (${String(step.content || '').length} zn.)`;
        case 'SMART_CLIPBOARD':   return `"${cut(step.text, 40)}"${step.pasteNow !== false ? ' -> Wklej' : ''}`;
        case 'SMART_POPUP':       return `${cut(step.title, 20)}: "${cut(step.message, 30)}"`;
        case 'SMART_DOWNLOAD':    return `${cut(step.url, 28)} -> ${cut(step.dest, 24)}`;
        case 'SMART_SYSTEM':      return `Akcja systemu: ${step.action || 'lock'}`;
        case 'SMART_WINDOW':      return `Okno: ${step.action || 'minimize'}`;
        case 'SMART_AUTO_LOGIN':  return `${cut(step.field1, 20)} -> TAB×${step.tabCount || 1} -> ••••`;
        case 'SMART_NET_DIAG':    return `Diagnostyka: ${step.mode || 'network'}${step.saveToFile ? ' -> raport_pc.txt' : ''}`;
        case 'DELAY':             return `${Number(step.ms) || 0} ms`;
        case 'DEFAULT_DELAY':     return `DEFAULT_DELAY ${Number(step.ms) || 0} ms`;
        case 'DEFAULT_STRING_DELAY': return `Tempo: ${Number(step.ms) || 40} ms / znak`;
        case 'STRING':            return `"${cut(step.text, 48)}"`;
        case 'STRINGLN':          return `"${cut(step.text, 44)}" ↵`;
        case 'STRING_DELAY':      return `${Number(step.delay) || 40} ms · "${cut(step.text, 36)}"${step.pressEnter ? ' ↵' : ''}`;
        case 'HOTKEY':            return S.formatHotkeyLine(step.mods, step.key);
        case 'ENTER':             return 'Pojedynczy ENTER ↵';
        case 'MEDIA':             return `MEDIA ${step.mediaKey || 'PLAY_PAUSE'}`;
        case 'MOUSEMOVE':         return `X: ${Number(step.x) || 0}, Y: ${Number(step.y) || 0}`;
        case 'MOUSEACTION':       return step.action === 'MOUSESCROLL' ? `MOUSESCROLL ${Number(step.scroll) || -3}` : (step.action || 'LEFTCLICK');
        case 'HOLD_RELEASE':      return `${step.mode || 'HOLD'} ${step.key || 'SHIFT'}`;
        case 'REPEAT':            return `Powtórz poprzednią linię ×${Number(step.count) || 1}`;
        case 'WAIT_FOR_BUTTON_PRESS': return 'Czekaj na przycisk OK na Flipperze';
        case 'ALTCHAR':           return `ALTCHAR ${step.code || '0169'}`;
        case 'GLOBE':             return `GLOBE ${step.key || 'SPACE'}`;
        case 'SYSRQ':             return `SYSRQ ${step.key || 's'}`;
        case 'REM':               return `// ${cut(step.text, 48)}`;
        default:                  return step.type;
      }
    }

    function buildStepBodyHtml(step) {
      switch (step.type) {
        case 'SMART_RUN_APP': {
          const presets = D.SMART_APP_PRESETS[state.os] || D.SMART_APP_PRESETS.windows;
          const opts = presets.map((p) => `<option value="${S.escHtml(p.value)}" ${step.app === p.value ? 'selected' : ''}>${S.escHtml(p.label)}</option>`).join('');
          return `
            <div class="bu-field-row">
              <label class="bu-field">
                Program / ścieżka (obsługuje {{ZMIENNE}})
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
              Adres strony WWW (URL lub {{URL}})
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
              Zawartość pliku (obsługuje wiele linii i {{ZMIENNE}})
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
              ${step.type === 'STRINGLN' ? 'Tekst do wpisania + automatyczny ENTER (obsługuje wiele linii i {{ZMIENNE}})' : 'Tekst do wpisania (bez ENTER na końcu)'}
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
          return `<div class="bu-hint">Wstrzymuje skrypt aż do ręcznego naciśnięcia środkowego przycisku <strong>OK</strong> na obudowie Flipper Zero (działa również w <strong>Virtual Flipper OS</strong>).</div>`;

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

      if (elBtnToggleCompact) {
        elBtnToggleCompact.classList.toggle('is-active', compactMode);
        elBtnToggleCompact.setAttribute('aria-pressed', String(compactMode));
        const icoSpan = elBtnToggleCompact.querySelector('.bu-title-ico');
        if (icoSpan) icoSpan.innerHTML = G.iconSvg(compactMode ? 'maximize' : 'minimize', 15);
      }

      if (state.steps.length === 0) {
        elStepsList.innerHTML = `
          <div class="bu-steps-empty">
            <strong>Sekwencja kroków jest pusta</strong>
            Wklej link lub komendę w pasek <strong>Smart Paste</strong>, uruchom <strong>Kreator</strong>, wciśnij <strong>Ctrl+K</strong> albo wybierz blok w panelu <strong>Narzędzia</strong>.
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
        const isCollapsed = compactMode && !expandedCompactIds.has(step.id);

        const classes = ['bu-step-card'];
        if (isCollapsed) classes.push('is-compact');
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
                <span class="bu-step-badge ${def.badge}" data-help-key="${S.escHtml(step.type)}">${S.escHtml(def.code)}</span>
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
            ${isCollapsed
              ? `<div class="bu-step-compact-summary">${S.escHtml(buildStepCompactSummary(step))}</div>`
              : `${buildStepBodyHtml(step)}${settingsOpen ? buildStepSettingsHtml(step) : ''}`
            }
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

        const sumEl = card.querySelector('.bu-step-compact-summary');
        if (sumEl) sumEl.textContent = buildStepCompactSummary(step);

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
    // 9. OŚ CZASU (TIMELINE BAR), TRYB PRO, INSPEKTOR KLAWIATURY I AUTO-FIX
    // =======================================================================
    function renderTimelineBar(compiled) {
      if (!elTimelineBar) return;
      const segs = (compiled && compiled.timelineSegments) || [];
      if (elTimelineMeta) {
        const sec = ((compiled ? compiled.totalMs : 0) / 1000).toFixed(1);
        elTimelineMeta.textContent = `~${sec}s${compiled && compiled.hasWaitButton ? ' + WAIT OK' : ''}`;
      }

      if (segs.length === 0) {
        elTimelineBar.innerHTML = '';
        return;
      }

      elTimelineBar.innerHTML = segs.map((seg) => `
        <span class="bu-tl-seg bu-tl-${S.escHtml(seg.kind)}" style="flex-grow:${seg.pct};width:${seg.pct}%;" data-tl-step="${seg.stepId != null ? seg.stepId : ''}" title="${S.escHtml(seg.label)}"></span>
      `).join('');
    }

    if (elTimelineBar) {
      elTimelineBar.addEventListener('click', (e) => {
        const seg = e.target.closest('[data-tl-step]');
        if (!seg || !seg.dataset.tlStep) return;
        const targetId = Number(seg.dataset.tlStep);
        if (!targetId) return;
        if (window.innerWidth <= 900) setMobilePane('editor');
        if (compactMode && !expandedCompactIds.has(targetId)) {
          expandedCompactIds.add(targetId);
          renderOutputs(true);
        }
        const card = elStepsList.querySelector(`[data-step-id="${targetId}"]`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('is-sim-active');
          setTimeout(() => {
            if (!simState.running) card.classList.remove('is-sim-active');
          }, 950);
          sfx('click');
        }
      });
    }

    function setProCodeMode(enabled) {
      proCodeMode = Boolean(enabled);
      if (elCodePreviewWrap) elCodePreviewWrap.style.display = proCodeMode ? 'none' : '';
      if (elProCodeWrap) elProCodeWrap.style.display = proCodeMode ? '' : 'none';
      if (elBtnToggleProCode) {
        elBtnToggleProCode.classList.toggle('is-active', proCodeMode);
        elBtnToggleProCode.setAttribute('aria-pressed', String(proCodeMode));
        elBtnToggleProCode.textContent = proCodeMode ? 'Podgląd' : 'Edytuj PRO';
      }
      if (proCodeMode && elTxtProCode) {
        const compiled = lastCompiled || S.compileScript(state);
        elTxtProCode.value = compiled.text || '';
        elTxtProCode.focus();
      }
    }

    if (elBtnToggleProCode) {
      elBtnToggleProCode.addEventListener('click', () => {
        sfx('toggle');
        setProCodeMode(!proCodeMode);
      });
    }
    if (elBtnProCancel) {
      elBtnProCancel.addEventListener('click', () => {
        sfx('click');
        setProCodeMode(false);
      });
    }
    if (elBtnProApply) {
      elBtnProApply.addEventListener('click', () => {
        if (!elTxtProCode) return;
        const raw = elTxtProCode.value;
        pushHistory(true);
        stopSimulation();
        openSettingsIds.clear();
        expandedCompactIds.clear();
        const parsed = S.parseDuckyTxt(raw, buildDefaultState().header);
        if (parsed.detectedFw && D.FIRMWARES[parsed.detectedFw]) {
          state.firmware = parsed.detectedFw;
        }
        state.header = parsed.header;
        state.steps = assignStepIds(parsed.steps);
        setProCodeMode(false);
        persistState();
        renderAll();
        sfx('success');
        grantXp(8);
        showToast(`Tryb PRO zastosowany (${state.steps.length} kroków).`);
      });
    }

    function runAuditFixById(auditId) {
      if (!lastCompiled || !Array.isArray(lastCompiled.auditItems)) return;
      const item = lastCompiled.auditItems.find((a) => a.id === auditId);
      if (!item || !item.fix) return;

      pushHistory(true);
      stopSimulation();
      const res = S.applyAutoFix(state, item.fix);
      if (res.ok) {
        state.steps = assignStepIds(state.steps);
        if (item.fix.action === 'fix_missing_vars') setVarsPanelOpen(true);
        persistState();
        renderAll();
        sfx('success');
        grantXp(6);
        showToast(res.message);
      } else {
        sfx('error');
        showToast(res.message || 'Nie udało się naprawić tego elementu.');
      }
    }

    function runAllAutoFixes() {
      pushHistory(true);
      stopSimulation();
      const res = S.applyAllAutoFixes(state);
      if (res.ok) {
        state.steps = assignStepIds(state.steps);
        if (state.variables.length > 0) setVarsPanelOpen(true);
        persistState();
        renderAll();
        sfx('success');
        grantXp(12);
        showToast(res.message);
      } else {
        showToast(res.message);
      }
    }

    if (elAuditList) {
      elAuditList.addEventListener('click', (e) => {
        const allBtn = e.target.closest('[data-autofix-all]');
        if (allBtn) {
          runAllAutoFixes();
          return;
        }
        const btn = e.target.closest('[data-autofix-id]');
        if (btn) {
          runAuditFixById(btn.dataset.autofixId);
        }
      });
    }

    function renderKeyboardInspector(compiled) {
      if (!elKbdInspectResult || typeof S.inspectKeyboardLayout !== 'function') return;
      const res = S.inspectKeyboardLayout(compiled, kbdInspectLayout);
      elKbdInspectResult.className = `bu-kbd-insp-msg ${res.ok ? 'is-ok' : 'is-warn'}`;
      elKbdInspectResult.textContent = res.message;
    }

    function renderOutputs(rebuildSteps = false) {
      const compiled = S.compileScript(state);
      lastCompiled = compiled;

      if (rebuildSteps) renderSteps(compiled.stepWarnings);
      else updateStepDecorationsInPlace(compiled.stepWarnings);

      renderNextStepSuggestions();
      renderTimelineBar(compiled);

      if (elMobErrBadge) {
        const errCnt = compiled.errors.length;
        elMobErrBadge.style.display = errCnt > 0 ? '' : 'none';
        elMobErrBadge.textContent = String(errCnt);
      }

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
          <span class="bu-stat-pill">LN: <strong>${compiled.lineCount}</strong></span>
          <span class="bu-stat-pill">~<strong>${sec}s${compiled.hasWaitButton ? '+OK' : ''}</strong></span>
          <span class="bu-stat-pill"><strong>${compiled.bytes} B</strong></span>
        `;
      }

      renderKeyboardInspector(compiled);

      if (elAuditList) {
        const auditItems = Array.isArray(compiled.auditItems) ? compiled.auditItems : [];
        const fixableCount = auditItems.filter((a) => a.fix).length;
        const rows = [];

        if (fixableCount >= 2) {
          rows.push(`
            <div class="bu-audit-item is-warn" data-help-key="auto_fix">
              <span class="bu-audit-item-txt"><strong>Auto-Fix:</strong> wykryto ${fixableCount} problemy, które można naprawić jednym kliknięciem.</span>
              <button type="button" class="bu-autofix-btn" data-autofix-all="1">Napraw wszystko</button>
            </div>
          `);
        }

        auditItems.forEach((a) => {
          const cls = a.severity === 'err' ? 'is-err' : 'is-warn';
          const fixBtn = a.fix
            ? `<button type="button" class="bu-autofix-btn" data-autofix-id="${S.escHtml(a.id)}" data-help-key="auto_fix">${S.escHtml(a.fix.label || 'Napraw')}</button>`
            : '';
          rows.push(`
            <div class="bu-audit-item ${cls}">
              <span class="bu-audit-item-txt">${S.escHtml(a.message)}</span>
              ${fixBtn}
            </div>
          `);
        });

        if (auditItems.length === 0 && compiled.lineCount > 0) {
          rows.push('<div class="bu-audit-item is-ok"><span class="bu-audit-item-txt">Audyt OK — skrypt zweryfikowany (UTF-8 bez BOM, LF, ≥40 ms · by Mecepy Studio).</span></div>');
        }
        elAuditList.innerHTML = rows.join('');
      }

      if (elBtnUsbUploadLbl) {
        elBtnUsbUploadLbl.textContent = `Wgraj ${S.sanitizeFilename(state.filename)}.txt do /ext/badusb/`;
      }

      const usbConn = Boolean(USB && USB.isConnected());
      const usbDev = usbConn && USB ? USB.getDeviceInfo() : null;
      const usbTel = usbConn && USB && typeof USB.getTelemetry === 'function' ? USB.getTelemetry() : null;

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
        usbDeviceName: usbDev && usbDev.name ? usbDev.name : '',
        usbBatteryPct: usbTel && usbTel.battery ? usbTel.battery.charge : null,
        usbBatteryVolts: usbTel && usbTel.battery && usbTel.battery.voltageMv ? (usbTel.battery.voltageMv / 1000).toFixed(2) : null,
        usbSdFreeLabel: usbTel && usbTel.storage && usbTel.storage.mounted ? usbTel.storage.freeLabel : '',
        simRunning: simState.running,
        simWaitingOk: simState.waitingOk,
        simLine: simState.line,
        simPct: simState.pct,
        simStepIndex: simState.stepIndex
      };

      G.renderFlipperVisual(elFlipperMount, visualInfo);
      G.renderConnectionDiagram(elConnMount, visualInfo);
      if (G.isFullscreen()) syncFlipperFsChrome();
    }

    // =======================================================================
    // 10. PALETA KOMEND (CTRL + K)
    // =======================================================================
    function buildCommandPaletteCatalog() {
      const items = [];

      // 1. Szybkie akcje systemowe i Virtual Flipper OS
      const actions = [
        { id: 'act_autofix',  icon: 'wrench',   cat: 'AUTO-FIX', title: 'Auto-Fix: Napraw wszystkie błędy i ostrzeżenia', desc: 'Automatycznie uzupełnia DELAY, 40 ms, RELEASE i brakujące zmienne', run: runAllAutoFixes },
        { id: 'act_fs',       icon: 'maximize', cat: 'FLIPPER',  title: 'Pełny ekran Virtual Flipper OS (Desk Mode)', desc: 'Powiększa Flippera z obsługą klawiatury WASD/Strzałki i zrzutu PNG', run: openFlipperFullscreen },
        { id: 'act_tetris',   icon: 'gamepad',  cat: 'GAME',     title: 'Virtual Flipper OS: Uruchom Tetris (Blocks)', desc: 'Otwiera pełnoekranowego Flippera bezpośrednio w grze Tetris', run: () => { if (FOS) FOS.openApp('tetris'); openFlipperFullscreen(); } },
        { id: 'act_snake',    icon: 'gamepad',  cat: 'GAME',     title: 'Virtual Flipper OS: Uruchom Snake', desc: 'Otwiera pełnoekranowego Flippera bezpośrednio w grze Snake', run: () => { if (FOS) FOS.openApp('snake'); openFlipperFullscreen(); } },
        { id: 'act_wifi',     icon: 'radio',    cat: 'FLIPPER',  title: 'Virtual Flipper OS: WiFi Marauder (ESP32)', desc: 'Skaner 2.4 GHz, wykres kanałów i monitor pakietów', run: () => { if (FOS) FOS.openApp('wifi'); openFlipperFullscreen(); } },
        { id: 'act_music',    icon: 'volumeOn', cat: 'FLIPPER',  title: 'Virtual Flipper OS: Piezo Music Player', desc: 'Odtwarzacz 5 utworów (DOOM, Tetris, Dark Cyberpunk)', run: () => { if (FOS) FOS.openApp('music'); openFlipperFullscreen(); } },
        { id: 'act_wizard',   icon: 'spark',    cat: 'KREATOR',  title: 'Otwórz Kreator Celu (Wizard)', desc: 'Zbuduj gotowy skrypt w 10 sekund z 6 scenariuszy', run: openWizardModal },
        { id: 'act_sim',      icon: 'play',     cat: 'TEST',     title: 'Uruchom symulator wykonania skryptu', desc: 'Podgląd krok po kroku z klawiszami HID i myszą', run: startSimulation },
        { id: 'act_usb',      icon: 'usb',      cat: 'USB',      title: 'Wgraj po USB / Diagnostyka Flippera (Web Serial)', desc: 'Połącz Flipper Zero kablem USB-C i wgraj plik', run: openUsbModal },
        { id: 'act_qflash',   icon: 'zap',      cat: 'USB',      title: 'Quick Flash — natychmiastowe wgranie po USB', desc: 'Zapisuje obecny skrypt do /ext/badusb/ jednym kliknięciem', run: flashCurrentScriptToUsb },
        { id: 'act_qr',       icon: 'qr',       cat: 'SHARE',    title: 'Kod QR i link projektu (#p=...)', desc: 'Generuje lokalny kod QR i link do udostępnienia', run: openQrModal },
        { id: 'act_crc',      icon: 'shield',   cat: 'CRC',      title: 'Weryfikator znaku wodnego i sumy CRC', desc: 'Sprawdź autentyczność pliku .txt z MECEPY Studio', run: openCrcModal },
        { id: 'act_pro',      icon: 'edit',     cat: 'TRYB PRO', title: 'Przełącz dwukierunkowy Tryb PRO edycji kodu', desc: 'Ręczna edycja kodu DuckyScript i konwersja na bloki', run: () => setProCodeMode(!proCodeMode) },
        { id: 'act_zen',      icon: 'zen',      cat: 'WIDOK',    title: 'Przełącz Tryb Skupienia (Zen Mode)', desc: 'Ukrywa lub przywraca lewą kolumnę narzędzi', run: toggleZenMode },
        { id: 'act_multios',  icon: 'layers',   cat: 'EKSPORT',  title: 'Eksport 3× Multi-OS (Win + macOS + Linux)', desc: 'Pobiera 3 osobne warianty skryptu naraz', run: () => elBtnExportMultiOs && elBtnExportMultiOs.click() },
        { id: 'act_cmacro',   icon: 'layers',   cat: 'MAKRO',    title: 'Zapisz obecne kroki jako Własne Makro', desc: 'Dodaje powtarzalną sekwencję do zakładki Własne', run: saveCurrentAsCustomMacro },
        { id: 'act_ble',      icon: 'clock',    cat: 'CZAS',     title: 'Kalibracja czasu: Bluetooth / Starszy PC (1.5×)', desc: 'Wydłuża wszystkie pauzy skryptu o 1.5×', run: () => { pushHistory(true); const r = S.applyTimingPreset(state, 'ble'); activeTimingPreset = 'ble'; syncTimingButtonsUi(); persistState(); renderHeaderPanel(); renderOutputs(true); showToast(r.message); } },
        { id: 'act_copy',     icon: 'copy',     cat: 'EKSPORT',  title: 'Kopiuj gotowy kod DuckyScript do schowka', desc: 'Kopiowanie wraz z sygnaturą i rekordem CRC', run: () => elBtnCopy && elBtnCopy.click() },
        { id: 'act_dl',       icon: 'download', cat: 'EKSPORT',  title: 'Pobierz gotowy plik .txt na kartę SD', desc: 'UTF-8 bez BOM, LF, gotowy dla /ext/badusb/', run: () => elBtnDownload && elBtnDownload.click() }
      ];
      actions.forEach((a) => items.push(a));

      // 2. Wszystkie 30 bloków
      D.COMMAND_DEFS.forEach((cmd) => {
        items.push({
          id: `cmd_${cmd.type}`,
          icon: cmd.icon || 'blocks',
          cat: cmd.smart ? 'SMART' : 'BLOK',
          title: `Dodaj blok: ${cmd.label} (${cmd.code})`,
          desc: cmd.sub || '',
          run: () => {
            pushHistory(true);
            stopSimulation();
            const st = makeStep(cmd.type);
            state.steps.push(st);
            if (compactMode) expandedCompactIds.add(st.id);
            persistState();
            renderOutputs(true);
            sfx('add');
            grantXp(3);
            showToast(`Dodano blok: ${cmd.label}`);
          }
        });
      });

      // 3. Makra bieżącego OS + Własne makra
      (D.OS_MACROS[state.os] || []).forEach((m) => {
        items.push({
          id: `mac_${m.id}`,
          icon: 'zap',
          cat: 'MAKRO',
          title: `Wstaw makro: ${m.title}`,
          desc: m.desc,
          run: () => {
            pushHistory(true);
            stopSimulation();
            m.steps.forEach((st) => state.steps.push(makeStep(st.type, st)));
            persistState();
            renderOutputs(true);
            sfx('add');
            showToast(`Dodano makro: ${m.title}`);
          }
        });
      });

      S.listCustomMacros().forEach((cm) => {
        items.push({
          id: `cmac_${cm.id}`,
          icon: 'layers',
          cat: 'WŁASNE',
          title: `Wstaw własne makro: ${cm.title}`,
          desc: `${(cm.steps || []).length} kroków`,
          run: () => {
            pushHistory(true);
            stopSimulation();
            assignStepIds(JSON.parse(JSON.stringify(cm.steps || []))).forEach((st) => state.steps.push(st));
            persistState();
            renderOutputs(true);
            sfx('add');
            showToast(`Dodano własne makro: ${cm.title}`);
          }
        });
      });

      // 4. Szablony
      D.TEMPLATES.forEach((t) => {
        items.push({
          id: `tpl_${t.id}`,
          icon: 'code',
          cat: 'SZABLON',
          title: `Załaduj szablon: ${t.title}`,
          desc: `${t.os.toUpperCase()} · ${t.desc}`,
          run: () => {
            pushHistory(true);
            stopSimulation();
            openSettingsIds.clear();
            expandedCompactIds.clear();
            state.os = t.os || state.os;
            state.filename = t.filename || 'payload';
            state.header = Object.assign(buildDefaultState().header, t.header || {});
            state.variables = S.normalizeVariables(t.variables);
            state.steps = t.steps.map((st) => makeStep(st.type, st));
            if (state.variables.length > 0) setVarsPanelOpen(true);
            persistState();
            renderAll();
            sfx('success');
            showToast(`Załadowano szablon: ${t.title}`);
          }
        });
      });

      return items;
    }

    function renderCommandPaletteList() {
      if (!elCmdList) return;
      const q = (elInpCmdSearch ? elInpCmdSearch.value : '').trim().toLowerCase();
      const all = buildCommandPaletteCatalog();

      cmdFilteredItems = all.filter((it) => {
        if (!q) return true;
        return `${it.title} ${it.desc} ${it.cat}`.toLowerCase().includes(q);
      }).slice(0, 32);

      if (cmdSelectedIdx >= cmdFilteredItems.length) cmdSelectedIdx = 0;

      if (cmdFilteredItems.length === 0) {
        elCmdList.innerHTML = '<div class="bu-hint" style="text-align:center;padding:18px;">Brak pasujących poleceń lub bloków.</div>';
        return;
      }

      elCmdList.innerHTML = cmdFilteredItems.map((it, idx) => `
        <button type="button" class="bu-cmdk-item ${idx === cmdSelectedIdx ? 'is-selected' : ''}" data-cmdk-idx="${idx}">
          <span class="bu-cmdk-left">
            ${G.iconSvg(it.icon, 15)}
            <span class="bu-cmdk-text">
              <strong>${S.escHtml(it.title)}</strong>
              <span>${S.escHtml(it.desc)}</span>
            </span>
          </span>
          <span class="bu-cmdk-cat">${S.escHtml(it.cat)}</span>
        </button>
      `).join('');

      const selEl = elCmdList.querySelector('.is-selected');
      if (selEl) selEl.scrollIntoView({ block: 'nearest' });
    }

    function openCommandPalette() {
      if (!elCmdModal) return;
      if (N && typeof N.hideTooltip === 'function') N.hideTooltip(true);
      if (elHudPopover) elHudPopover.classList.remove('is-open');
      cmdSelectedIdx = 0;
      if (elInpCmdSearch) elInpCmdSearch.value = '';
      elCmdModal.classList.add('is-open');
      renderCommandPaletteList();
      if (elInpCmdSearch) elInpCmdSearch.focus();
    }

    function closeCommandPalette() {
      if (elCmdModal) elCmdModal.classList.remove('is-open');
    }

    function executeSelectedCmdItem(idx) {
      const item = cmdFilteredItems[idx];
      if (!item || typeof item.run !== 'function') return;
      closeCommandPalette();
      item.run();
    }

    function initCommandPalette() {
      if (elBtnCmdPalette) elBtnCmdPalette.addEventListener('click', openCommandPalette);
      if (elCmdModal) {
        elCmdModal.addEventListener('click', (e) => {
          if (e.target === elCmdModal) closeCommandPalette();
        });
      }
      if (elInpCmdSearch) {
        elInpCmdSearch.addEventListener('input', () => {
          cmdSelectedIdx = 0;
          renderCommandPaletteList();
        });
        elInpCmdSearch.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (cmdFilteredItems.length > 0) {
              cmdSelectedIdx = (cmdSelectedIdx + 1) % cmdFilteredItems.length;
              renderCommandPaletteList();
            }
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (cmdFilteredItems.length > 0) {
              cmdSelectedIdx = (cmdSelectedIdx - 1 + cmdFilteredItems.length) % cmdFilteredItems.length;
              renderCommandPaletteList();
            }
          } else if (e.key === 'Enter') {
            e.preventDefault();
            executeSelectedCmdItem(cmdSelectedIdx);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            closeCommandPalette();
          }
        });
      }
      if (elCmdList) {
        elCmdList.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-cmdk-idx]');
          if (btn) executeSelectedCmdItem(Number(btn.dataset.cmdkIdx));
        });
      }
    }

    // =======================================================================
    // 11. KREATOR CELU (QUICK WIZARD)
    // =======================================================================
    function renderWizardModal() {
      if (!elWizScenarioGrid || !elWizFields) return;
      const list = S.WIZARD_SCENARIOS || [];

      elWizScenarioGrid.innerHTML = list.map((sc) => `
        <button type="button" class="bu-wiz-card ${sc.id === activeWizScenarioId ? 'is-active' : ''}" data-wiz-id="${S.escHtml(sc.id)}">
          <span class="bu-wiz-card-ico">${G.iconSvg(sc.icon || 'spark', 16)}</span>
          <span>
            <strong>${S.escHtml(sc.title)}</strong>
            <span>${S.escHtml(sc.desc)}</span>
          </span>
        </button>
      `).join('');

      const activeSc = list.find((s) => s.id === activeWizScenarioId) || list[0];
      if (!activeSc) return;

      elWizFields.innerHTML = activeSc.fields.map((f) => `
        <label class="bu-field">
          ${S.escHtml(f.label)}
          <input type="text" class="bu-input mono" data-wiz-field="${S.escHtml(f.key)}" value="${S.escHtml(f.def || '')}" placeholder="${S.escHtml(f.placeholder || '')}" />
        </label>
      `).join('');
    }

    function openWizardModal() {
      if (!elWizModal) return;
      if (N && typeof N.hideTooltip === 'function') N.hideTooltip(true);
      renderWizardModal();
      elWizModal.classList.add('is-open');
    }

    function closeWizardModal() {
      if (elWizModal) elWizModal.classList.remove('is-open');
    }

    function initWizardModal() {
      if (elBtnOpenWizard) elBtnOpenWizard.addEventListener('click', openWizardModal);
      if (elBtnCloseWiz) elBtnCloseWiz.addEventListener('click', closeWizardModal);
      if (elWizModal) {
        elWizModal.addEventListener('click', (e) => {
          if (e.target === elWizModal) closeWizardModal();
        });
      }
      if (elWizScenarioGrid) {
        elWizScenarioGrid.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-wiz-id]');
          if (!btn) return;
          activeWizScenarioId = btn.dataset.wizId;
          sfx('click');
          renderWizardModal();
        });
      }
      if (elBtnWizGenerate) {
        elBtnWizGenerate.addEventListener('click', () => {
          const params = {};
          if (elWizFields) {
            elWizFields.querySelectorAll('[data-wiz-field]').forEach((inp) => {
              params[inp.dataset.wizField] = inp.value;
            });
          }

          const built = S.buildWizardScript(activeWizScenarioId, params, state.os);
          const append = Boolean(elChkWizAppend && elChkWizAppend.checked);

          pushHistory(true);
          stopSimulation();
          if (built.headerPatch) {
            state.header = Object.assign(state.header, built.headerPatch);
          }

          const prepared = assignStepIds(built.steps);
          if (append) {
            prepared.forEach((st) => state.steps.push(st));
          } else {
            openSettingsIds.clear();
            expandedCompactIds.clear();
            state.filename = built.filename || state.filename;
            state.steps = prepared;
          }

          closeWizardModal();
          persistState();
          renderAll();
          if (window.innerWidth <= 900) setMobilePane('editor');
          sfx('success');
          grantXp(15);
          showToast(append ? `Kreator dopisał ${prepared.length} krok(i).` : `Kreator zbudował gotowy skrypt (${prepared.length} kr.).`);
        });
      }
    }

    // =======================================================================
    // 12. ZAAWANSOWANY SYMULATOR (PRĘDKOŚĆ, PAUZA, KROK +1, KLAWISZE I MYSZ)
    // =======================================================================
    function updateSimToolbarUi() {
      if (elBtnSimPause) {
        elBtnSimPause.textContent = simState.paused ? 'Wznów' : 'Pauza';
        elBtnSimPause.classList.toggle('is-accent', simState.paused);
      }
      if (elBtnSimWaitOk) {
        elBtnSimWaitOk.style.display = simState.waitingOk ? '' : 'none';
      }
    }

    function updateSimHidVisuals(ev) {
      if (elSimLiveKeys) {
        const keys = Array.isArray(ev.keys) ? ev.keys : [];
        if (keys.length === 0) {
          elSimLiveKeys.innerHTML = '<span class="bu-hint">Klawisze HID...</span>';
        } else {
          elSimLiveKeys.innerHTML = keys.map((k) => `<span class="bu-sim-key-cap">${S.escHtml(k)}</span>`).join('');
        }
      }

      if (ev.mouse && elSimMouseDot && elSimMouseCoords) {
        const pctX = Math.max(10, Math.min(90, 50 + (ev.mouse.x / 100) * 40));
        const pctY = Math.max(12, Math.min(88, 50 + (ev.mouse.y / 100) * 38));
        elSimMouseDot.style.left = `${pctX.toFixed(1)}%`;
        elSimMouseDot.style.top = `${pctY.toFixed(1)}%`;
        elSimMouseCoords.textContent = `${ev.mouse.x},${ev.mouse.y}`;

        if (ev.mouse.click) {
          elSimMouseDot.classList.add('is-click');
          setTimeout(() => elSimMouseDot.classList.remove('is-click'), 220);
        }
      }
    }

    function startSimulation() {
      stopSimulation();
      const compiled = S.compileScript(state);
      lastCompiled = compiled;

      if (compiled.errors.length > 0) {
        sfx('error');
        showToast('Popraw błędy walidacji (możesz użyć Auto-Fix) przed uruchomieniem symulacji.');
        return;
      }
      if (compiled.simTimeline.length === 0) {
        sfx('error');
        showToast('Brak aktywnych kroków do zasymulowania.');
        return;
      }

      const speed = elSelSimSpeed ? Number(elSelSimSpeed.value) || 1 : 1;
      simState = {
        running: true,
        paused: false,
        waitingOk: false,
        activeStepId: null,
        stepIndex: 0,
        line: 'START',
        pct: 0
      };

      if (elBtnSimPlay) elBtnSimPlay.style.display = 'none';
      if (elBtnSimStop) elBtnSimStop.style.display = '';
      if (elSimBox) elSimBox.style.display = '';
      if (elSimOutput) elSimOutput.textContent = '';
      if (elSimPct) elSimPct.textContent = '0%';
      if (elSimStatusText) elSimStatusText.textContent = 'Uruchamianie skryptu...';
      if (elSimMouseDot) {
        elSimMouseDot.style.left = '50%';
        elSimMouseDot.style.top = '50%';
      }
      if (elSimMouseCoords) elSimMouseCoords.textContent = '0,0';
      updateSimToolbarUi();

      sfx('toggle');

      simController = S.createSimulator(compiled, {
        speed,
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

          updateSimHidVisuals(ev);
          renderOutputs(false);

          if (ev.stepId && window.innerWidth > 900 && !G.isFullscreen()) {
            const card = elStepsList.querySelector(`[data-step-id="${ev.stepId}"]`);
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        },
        onWaitButton() {
          simState.waitingOk = true;
          updateSimToolbarUi();
          if (elSimStatusText) {
            elSimStatusText.textContent = 'PAUZA: wciśnij przycisk OK na Virtual Flipper OS (lub „Wciśnij OK”)...';
          }
          sfx('click');
          renderOutputs(false);
        },
        onStateChange(st) {
          simState.paused = Boolean(st.paused);
          simState.waitingOk = Boolean(st.waitingOk);
          updateSimToolbarUi();
          renderOutputs(false);
        },
        onDone(completed) {
          simController = null;
          simState.running = false;
          simState.paused = false;
          simState.waitingOk = false;
          simState.activeStepId = null;
          if (elBtnSimPlay) elBtnSimPlay.style.display = '';
          if (elBtnSimStop) elBtnSimStop.style.display = 'none';
          updateSimToolbarUi();
          if (elSimStatusText) {
            elSimStatusText.textContent = completed ? 'Symulacja zakończona pomyślnie.' : 'Symulacja zatrzymana.';
          }
          renderOutputs(false);
          if (completed) {
            grantXp(15);
            sfx('success');
            showToast('Symulacja skryptu zakończona.');
          }
        }
      });
    }

    function stopSimulation() {
      if (simController) {
        simController.stop();
        simController = null;
      }
      simState.running = false;
      simState.paused = false;
      simState.waitingOk = false;
      simState.activeStepId = null;
      if (elBtnSimPlay) elBtnSimPlay.style.display = '';
      if (elBtnSimStop) elBtnSimStop.style.display = 'none';
      updateSimToolbarUi();
    }

    if (elBtnSimPause) {
      elBtnSimPause.addEventListener('click', () => {
        if (simController) {
          sfx('click');
          simController.togglePause();
        }
      });
    }
    if (elBtnSimStep) {
      elBtnSimStep.addEventListener('click', () => {
        if (simController) {
          sfx('click');
          simController.stepOnce();
        }
      });
    }
    if (elBtnSimWaitOk) {
      elBtnSimWaitOk.addEventListener('click', () => {
        if (simController) {
          sfx('toggle');
          simController.confirmWaitOk();
        }
      });
    }
    if (elSelSimSpeed) {
      elSelSimSpeed.addEventListener('change', () => {
        if (simController) simController.setSpeed(Number(elSelSimSpeed.value) || 1);
      });
    }

    // =======================================================================
    // 13. INTEGRACJA VIRTUAL FLIPPER OS Z EDYTOREM, SLOTAMI I USB
    // =======================================================================
    function initFlipperOsBridge() {
      if (elBtnFlipperHome) {
        elBtnFlipperHome.addEventListener('click', () => {
          sfx('click');
          if (FOS && typeof FOS.goHome === 'function') FOS.goHome();
        });
      }

      if (!FOS || typeof FOS.setCallbacks !== 'function') return;

      FOS.setCallbacks({
        onRunSimulation: () => startSimulation(),
        onStopSimulation: () => stopSimulation(),
        onConfirmWaitOk: () => {
          if (simController) simController.confirmWaitOk();
        },
        onSwitchFw: (nextFw) => {
          if (!D.FIRMWARES[nextFw] || state.firmware === nextFw) return;
          pushHistory(true);
          stopSimulation();
          state.firmware = nextFw;
          const fw = D.FIRMWARES[nextFw];
          if (fw && state.header.mode === 'bt') state.header.btCmd = fw.btDefaultCmd || 'BT_ID';
          persistState();
          renderAll();
        },
        onToggleHeaderBt: () => {
          pushHistory(true);
          state.header.mode = state.header.mode === 'bt' ? 'usb' : 'bt';
          persistState();
          renderHeaderPanel();
          renderOutputs(false);
        },
        onToggleMute: () => {
          if (AUD) {
            AUD.toggleMute();
            syncAudioControlsUi();
          }
        },
        onLoadSlot: (slotId) => {
          const slot = S.listSavedSlots().find((sl) => sl.id === slotId);
          if (!slot || !slot.snapshot) return;
          pushHistory(true);
          stopSimulation();
          openSettingsIds.clear();
          applyImportedStateObject(slot.snapshot);
          showToast(`Virtual Flipper OS wczytał slot: ${slot.name}`);
        },
        onLoadSdFile: async (fname) => {
          if (!USB || !USB.isConnected()) {
            showToast('Najpierw połącz Flippera po USB.');
            return;
          }
          try {
            const res = await USB.readScript(fname);
            pushHistory(true);
            stopSimulation();
            const parsed = S.parseDuckyTxt(res.content, buildDefaultState().header);
            if (parsed.detectedFw && D.FIRMWARES[parsed.detectedFw]) state.firmware = parsed.detectedFw;
            state.filename = S.sanitizeFilename(res.name);
            state.header = parsed.header;
            state.steps = assignStepIds(parsed.steps);
            persistState();
            renderAll();
            showToast(`Wczytano z SD Flippera: ${res.name}`);
          } catch (err) {
            showToast(err && err.message ? err.message : 'Błąd odczytu pliku z SD.');
          }
        },
        getSlots: () => S.listSavedSlots(),
        getSdFiles: () => (USB && typeof USB.getLastSdFiles === 'function' ? USB.getLastSdFiles() : [])
      });
    }

    // =======================================================================
    // 14. MODAL WEB SERIAL API + TELEMETRIA BATERII/SD + QUICK FLASH
    // =======================================================================
    const usbLogLines = [];

    function appendUsbLog(line) {
      usbLogLines.push(line);
      while (usbLogLines.length > 90) usbLogLines.shift();
      if (elUsbLogOutput) {
        elUsbLogOutput.textContent = usbLogLines.join('\n');
        elUsbLogOutput.scrollTop = elUsbLogOutput.scrollHeight;
      }
    }

    function renderUsbHardwareTelemetry(tel, isConn) {
      if (!elUsbHwTelemetry) return;
      if (!isConn) {
        elUsbHwTelemetry.style.display = 'none';
        return;
      }

      elUsbHwTelemetry.style.display = '';
      const bat = tel && tel.battery;
      const sd = tel && tel.storage;

      if (bat && bat.charge != null) {
        if (elUsbBatPct) elUsbBatPct.textContent = `${bat.charge}%`;
        if (elUsbBatBar) {
          elUsbBatBar.style.width = `${bat.charge}%`;
          elUsbBatBar.style.background = bat.charge <= 20
            ? 'linear-gradient(90deg, #ef4444, #f97316)'
            : 'linear-gradient(90deg, #22c55e, #4ade80)';
        }
        const parts = [bat.stateLabel];
        if (bat.voltageMv) parts.push(`${(bat.voltageMv / 1000).toFixed(2)} V`);
        if (bat.tempC != null) parts.push(`${bat.tempC}°C`);
        if (bat.healthPct != null) parts.push(`Cond: ${bat.healthPct}%`);
        if (elUsbBatSub) elUsbBatSub.textContent = parts.join(' · ');
      } else {
        if (elUsbBatPct) elUsbBatPct.textContent = '--%';
        if (elUsbBatBar) elUsbBatBar.style.width = '0%';
        if (elUsbBatSub) elUsbBatSub.textContent = 'Odczyt power info...';
      }

      if (sd && sd.mounted) {
        if (elUsbSdFree) elUsbSdFree.textContent = `${sd.freeLabel} wolne`;
        if (elUsbSdBar) elUsbSdBar.style.width = `${sd.usedPct}%`;
        if (elUsbSdSub) elUsbSdSub.textContent = `${sd.fsType} · Zajęte ${sd.usedPct}% (${sd.usedLabel} / ${sd.totalLabel})`;
      } else if (sd && !sd.mounted) {
        if (elUsbSdFree) elUsbSdFree.textContent = 'Brak SD';
        if (elUsbSdBar) elUsbSdBar.style.width = '0%';
        if (elUsbSdSub) elUsbSdSub.textContent = 'Włóż kartę microSD do Flippera.';
      } else {
        if (elUsbSdFree) elUsbSdFree.textContent = '--';
        if (elUsbSdBar) elUsbSdBar.style.width = '0%';
        if (elUsbSdSub) elUsbSdSub.textContent = 'Odczyt storage info /ext...';
      }
    }

    function updateUsbUi(st) {
      const sup = USB ? USB.isSupported() : { ok: false, reason: 'Moduł badusb-serial.js nie został załadowany.' };
      const isConn = Boolean(st && st.connected);
      const isBusy = Boolean(st && st.busy);
      const info = st && st.deviceInfo;
      const tel = (st && st.telemetry) || (USB && typeof USB.getTelemetry === 'function' ? USB.getTelemetry() : null);

      if (elUsbSupportWarn) {
        if (!sup.ok) {
          elUsbSupportWarn.style.display = '';
          elUsbSupportWarn.textContent = sup.reason;
        } else {
          elUsbSupportWarn.style.display = 'none';
        }
      }

      if (elBtnHudQuickFlash) {
        elBtnHudQuickFlash.style.display = isConn ? '' : 'none';
        elBtnHudQuickFlash.disabled = isBusy;
      }

      if (elBtnHudUsb) elBtnHudUsb.classList.toggle('is-connected', isConn);
      if (elHudUsbLabel) {
        const batTxt = tel && tel.battery && tel.battery.charge != null ? ` ${tel.battery.charge}%` : '';
        elHudUsbLabel.textContent = isConn ? `${info && info.name ? info.name : 'Flipper'}${batTxt}` : 'USB';
      }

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

      renderUsbHardwareTelemetry(tel, isConn);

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

    async function refreshUsbFilesAndState() {
      if (!USB || !USB.isConnected()) return;
      try {
        if (typeof USB.readHwTelemetry === 'function') await USB.readHwTelemetry();
        const files = await USB.listBadUsbFiles();
        renderUsbSdFiles(files);
      } catch (err) {
        showToast(err && err.message ? err.message : 'Błąd odczytu stanu karty SD.');
      }
    }

    async function flashCurrentScriptToUsb() {
      if (!USB || !USB.isConnected()) {
        openUsbModal();
        return;
      }
      const compiled = lastCompiled || S.compileScript(state);
      if (compiled.errors.length > 0) {
        sfx('error');
        showToast('Popraw błędy walidacji przed wgraniem na Flippera.');
        return;
      }
      if (!compiled.text.trim()) {
        sfx('error');
        showToast('Skrypt jest pusty.');
        return;
      }
      try {
        const exportPayload = S.buildExportScript(state, compiled);
        const res = await USB.uploadScript(state.filename, exportPayload);
        grantXp(25);
        sfx('success');
        showToast(`Quick Flash OK: ${res.name} (${res.bytes} B) w /ext/badusb/!`);
        const files = await USB.listBadUsbFiles();
        renderUsbSdFiles(files);
      } catch (err) {
        sfx('error');
        showToast(err && err.message ? err.message : 'Błąd wgrywania skryptu.');
      }
    }

    function openUsbModal() {
      if (!elUsbModal) return;
      updateUsbUi(USB ? {
        connected: USB.isConnected(),
        busy: USB.isBusy(),
        deviceInfo: USB.getDeviceInfo(),
        telemetry: typeof USB.getTelemetry === 'function' ? USB.getTelemetry() : null
      } : {});
      elUsbModal.classList.add('is-open');
    }

    function closeUsbModal() {
      if (elUsbModal) elUsbModal.classList.remove('is-open');
    }

    function initUsbBridge() {
      if (elBtnWebSerial) elBtnWebSerial.addEventListener('click', openUsbModal);
      if (elBtnHudUsb) elBtnHudUsb.addEventListener('click', openUsbModal);
      if (elBtnHudQuickFlash) elBtnHudQuickFlash.addEventListener('click', flashCurrentScriptToUsb);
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
            sfx('usb');
            grantXp(20);
            showToast('Połączono z Flipper Zero po USB!');
            const files = await USB.listBadUsbFiles();
            renderUsbSdFiles(files);
          } catch (err) {
            if (err && err.message) showToast(err.message);
          }
        });
      }

      if (elBtnUsbDisconn) {
        elBtnUsbDisconn.addEventListener('click', async () => {
          await USB.disconnect();
          sfx('toggle');
          showToast('Rozłączono Flipper Zero.');
        });
      }

      if (elBtnUsbListFiles) {
        elBtnUsbListFiles.addEventListener('click', refreshUsbFilesAndState);
      }

      if (elBtnUsbUpload) {
        elBtnUsbUpload.addEventListener('click', flashCurrentScriptToUsb);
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
              if (parsed.detectedFw && D.FIRMWARES[parsed.detectedFw]) state.firmware = parsed.detectedFw;
              state.filename = S.sanitizeFilename(res.name);
              state.header = parsed.header;
              state.steps = assignStepIds(parsed.steps);
              persistState();
              renderAll();
              closeUsbModal();
              setMobilePane('editor');
              sfx('success');
              showToast(`Wczytano z Flippera: ${res.name} (${state.steps.length} kroków).`);
            } catch (err) {
              sfx('error');
              showToast(err && err.message ? err.message : 'Nie udało się wczytać pliku z SD.');
            }
          } else if (act === 'del') {
            if (!window.confirm(`Usunąć plik ${fname} z karty SD Flipper Zero?`)) return;
            try {
              await USB.deleteScript(fname);
              sfx('delete');
              showToast(`Usunięto z SD: ${fname}`);
              await refreshUsbFilesAndState();
            } catch (err) {
              sfx('error');
              showToast(err && err.message ? err.message : 'Nie udało się usunąć pliku z SD.');
            }
          }
        });
      }
    }

    // =======================================================================
    // 15. MODAL QR & SHARE URL (#p=...) + MODAL WERYFIKATORA CRC + SLOTY
    // =======================================================================
    async function refreshQrModalContent() {
      if (!N || !elQrCanvas) return;

      document.querySelectorAll('[data-qrmode]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.qrmode === activeQrMode);
      });

      let payloadText = '';
      if (activeQrMode === 'project') {
        payloadText = await N.buildShareUrl(state);
      } else {
        const compiled = lastCompiled || S.compileScript(state);
        payloadText = S.buildExportScript(state, compiled) || compiled.text || '';
      }

      if (elInpShareUrl) elInpShareUrl.value = payloadText;

      const res = N.renderQrToCanvas(elQrCanvas, payloadText, { size: 256 });
      if (elQrMetaInfo) {
        if (res && res.ok) {
          elQrMetaInfo.textContent = `QR v${res.version} (${res.size}×${res.size}) · ${res.bytes} B · 100% offline (zeskanuj telefonem)`;
        } else {
          elQrMetaInfo.textContent = (res && res.reason) || 'Za dużo danych dla kodu QR — skopiuj link ręcznie.';
        }
      }
    }

    function openQrModal() {
      if (!elQrModal) return;
      if (elHudPopover) elHudPopover.classList.remove('is-open');
      elQrModal.classList.add('is-open');
      refreshQrModalContent();
    }

    function closeQrModal() {
      if (elQrModal) elQrModal.classList.remove('is-open');
    }

    function initQrShareModal() {
      if (elBtnOpenQrShare) elBtnOpenQrShare.addEventListener('click', openQrModal);
      if (elBtnPopOpenQr) elBtnPopOpenQr.addEventListener('click', openQrModal);
      if (elBtnCloseQr) elBtnCloseQr.addEventListener('click', closeQrModal);
      if (elQrModal) {
        elQrModal.addEventListener('click', (e) => {
          if (e.target === elQrModal) closeQrModal();
        });
      }

      document.querySelectorAll('[data-qrmode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeQrMode = btn.dataset.qrmode;
          sfx('click');
          refreshQrModalContent();
        });
      });

      if (elBtnCopyShareUrl) {
        elBtnCopyShareUrl.addEventListener('click', async () => {
          const val = elInpShareUrl ? elInpShareUrl.value : '';
          if (!val) return;
          await copyToClipboard(val);
          sfx('success');
          showToast(activeQrMode === 'project' ? 'Skopiowano link projektu (#p=...).' : 'Skopiowano zawartość kodu QR.');
        });
      }

      if (elBtnDownloadQrPng) {
        elBtnDownloadQrPng.addEventListener('click', () => {
          if (!N || !elQrCanvas) return;
          const fname = N.downloadQrPng(elQrCanvas, `${S.sanitizeFilename(state.filename)}_qr`);
          sfx('success');
          showToast(`Pobrano obraz QR: ${fname}`);
        });
      }

      if (elBtnShareNative) {
        elBtnShareNative.addEventListener('click', async () => {
          const val = elInpShareUrl ? elInpShareUrl.value : '';
          if (!val) return;
          if (navigator.share) {
            try {
              await navigator.share({
                title: `MECEPY BadUSB — ${S.sanitizeFilename(state.filename)}.txt`,
                text: 'Projekt skryptu Flipper Zero (by Mecepy Studio)',
                url: activeQrMode === 'project' ? val : undefined
              });
              return;
            } catch (_e) {}
          }
          await copyToClipboard(val);
          showToast('Skopiowano link do schowka (przeglądarka nie obsługuje systemowego Share).');
        });
      }
    }

    async function tryLoadSharedHash() {
      if (!N || typeof N.readShareStateFromHash !== 'function') return;
      const shared = await N.readShareStateFromHash();
      if (!shared) return;
      pushHistory(true);
      stopSimulation();
      openSettingsIds.clear();
      applyImportedStateObject(shared);
      showToast(`Załadowano udostępniony projekt: ${state.filename} (${state.steps.length} kroków).`);
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (_e) {}
    }

    window.addEventListener('hashchange', tryLoadSharedHash);

    function runCrcVerification(rawText) {
      if (!elCrcResultBox) return;
      const res = S.verifyWatermark(rawText);

      if (!res.found) {
        elCrcResultBox.innerHTML = `<div class="bu-audit-item is-warn"><span class="bu-audit-item-txt">${S.escHtml(res.reason)}</span></div>`;
        sfx('error');
        return;
      }

      const m = res.meta || {};
      const ok = res.valid;
      sfx(ok ? 'success' : 'error');

      elCrcResultBox.innerHTML = `
        <div class="bu-crc-card ${ok ? 'is-valid' : 'is-tampered'}">
          <div class="bu-crc-head">
            <span>${ok ? 'Integralność potwierdzona' : 'Wykryto modyfikację pliku'}</span>
            <span class="bu-crc-badge ${ok ? 'is-ok' : 'is-err'}">${ok ? 'CRC OK' : 'ZMODYFIKOWANO'}</span>
          </div>
          <div class="bu-crc-grid">
            <div class="bu-crc-row"><span>Autor / Studio</span><strong>${S.escHtml(m.author || 'Mecepy')} (${S.escHtml(m.studio || 'by Mecepy Studio')})</strong></div>
            <div class="bu-crc-row"><span>Data i godzina</span><strong>${S.escHtml(m.date || '--')} ${S.escHtml(m.time || '')} (${S.escHtml(m.tz || 'LOCAL')})</strong></div>
            <div class="bu-crc-row"><span>Źródło (URL)</span><strong title="${S.escHtml(m.url || '')}">${S.escHtml(m.url || m.canonical || '--')}</strong></div>
            <div class="bu-crc-row"><span>Plik / Profil</span><strong>${S.escHtml(m.file || '--')} · ${S.escHtml(String(m.fw || '').toUpperCase())} / ${S.escHtml(String(m.os || '').toUpperCase())}</strong></div>
            <div class="bu-crc-row"><span>Wersja Studio / Kroki</span><strong>v${S.escHtml(m.ver || '?')} · ${Number(m.steps) || 0} kroków (${res.lineCount} linii)</strong></div>
            <div class="bu-crc-row"><span>CRC (zapisane / obliczone)</span><strong>${S.escHtml(res.expectedCrc)} / ${S.escHtml(res.actualCrc)}</strong></div>
          </div>
          <div style="padding:0 12px 10px;" class="bu-hint">${S.escHtml(res.reason)}</div>
        </div>
      `;
    }

    function openCrcModal() {
      if (!elCrcModal) return;
      if (elHudPopover) elHudPopover.classList.remove('is-open');
      elCrcModal.classList.add('is-open');
    }

    function closeCrcModal() {
      if (elCrcModal) elCrcModal.classList.remove('is-open');
    }

    function initCrcModal() {
      if (elBtnOpenCrcModal) elBtnOpenCrcModal.addEventListener('click', openCrcModal);
      if (elBtnPopOpenCrc) elBtnPopOpenCrc.addEventListener('click', openCrcModal);
      if (elBtnCloseCrc) elBtnCloseCrc.addEventListener('click', closeCrcModal);
      if (elCrcModal) {
        elCrcModal.addEventListener('click', (e) => {
          if (e.target === elCrcModal) closeCrcModal();
        });
      }

      if (elBtnCrcCheck) {
        elBtnCrcCheck.addEventListener('click', () => {
          runCrcVerification(elTxtCrcInput ? elTxtCrcInput.value : '');
        });
      }

      if (elBtnCrcUseCurrent) {
        elBtnCrcUseCurrent.addEventListener('click', () => {
          const compiled = lastCompiled || S.compileScript(state);
          const payload = S.buildExportScript(state, compiled);
          if (elTxtCrcInput) elTxtCrcInput.value = payload;
          runCrcVerification(payload);
        });
      }

      if (elBtnCrcPickFile && elFileCrcInput) {
        elBtnCrcPickFile.addEventListener('click', () => elFileCrcInput.click());
        elFileCrcInput.addEventListener('change', (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            const txt = String(r.result || '');
            if (elTxtCrcInput) elTxtCrcInput.value = txt;
            runCrcVerification(txt);
          };
          r.readAsText(f, 'utf-8');
          elFileCrcInput.value = '';
        });
      }
    }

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
    // 16. INTEGRACJA Z SYSTEMEM MOTYWÓW MECEPY (../motywy.js)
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
        if (disabled) elSidebarTheme.textContent = 'Wyłączony (Tactical)';
        else if (activeKey && api && api.THEMES && api.THEMES[activeKey]) elSidebarTheme.textContent = api.THEMES[activeKey].menuPL || activeKey;
        else if (activeKey === 'mini-dzien') elSidebarTheme.textContent = 'Święto nietypowe (Auto)';
        else elSidebarTheme.textContent = 'Domyślny (Tactical)';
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
          sfx('toggle');
          showToast(nextDisabled ? 'Wyłączono motyw sezonowy (tryb bazowy Tactical).' : 'Włączono motywy MECEPY.');
        });
      }

      if (elBtnHudSettings && elHudPopover) {
        elBtnHudSettings.addEventListener('click', (e) => {
          e.stopPropagation();
          const open = elHudPopover.classList.toggle('is-open');
          elBtnHudSettings.setAttribute('aria-expanded', String(open));
          if (open) {
            syncThemeControlsUi();
            syncAudioControlsUi();
          }
        });

        document.addEventListener('click', (e) => {
          if (elHudPopover.classList.contains('is-open') && !elHudPopover.contains(e.target) && !elBtnHudSettings.contains(e.target)) {
            elHudPopover.classList.remove('is-open');
            elBtnHudSettings.setAttribute('aria-expanded', 'false');
          }
        });
      }

      if (elBtnPopDocsLink) {
        elBtnPopDocsLink.addEventListener('click', () => {
          if (elHudPopover) elHudPopover.classList.remove('is-open');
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
          sfx('click');
        });
      }

      if (elBtnPopThemeAuto) {
        elBtnPopThemeAuto.addEventListener('click', () => {
          try { localStorage.removeItem(THEMES_DISABLED_KEY); } catch (_e) {}
          if (window.MECEPY_THEMES) window.MECEPY_THEMES.resetAuto();
          syncThemeControlsUi();
          sfx('click');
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
          sfx('click');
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
    // 17. GŁÓWNA PĘTLA RENDERU I OBSŁUGA ZDARZEŃ
    // =======================================================================
    function renderAll() {
      if (elInpFilename) elInpFilename.value = state.filename || 'payload';
      renderTopControls();
      renderHeaderPanel();
      renderPalette();
      renderLibrary();
      renderVariablesPanel();
      renderOutputs(true);
      renderSlotsUi();
      updateUndoRedoBtns();
      syncTimingButtonsUi();
    }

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
        sfx('toggle');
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
        sfx('toggle');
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
        sfx('toggle');
      });
    });

    document.querySelectorAll('[data-hmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled || state.header.mode === btn.dataset.hmode) return;
        pushHistory(true);
        state.header.mode = btn.dataset.hmode;
        persistState();
        renderHeaderPanel();
        renderOutputs(false);
        sfx('click');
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

    if (elSelKbdInspect) {
      elSelKbdInspect.addEventListener('change', () => {
        kbdInspectLayout = elSelKbdInspect.value || 'en-US';
        if (lastCompiled) renderKeyboardInspector(lastCompiled);
        sfx('click');
      });
    }

    if (elBtnToggleCompact) {
      elBtnToggleCompact.addEventListener('click', () => {
        compactMode = !compactMode;
        expandedCompactIds.clear();
        sfx('toggle');
        renderOutputs(true);
        showToast(compactMode ? 'Tryb kompaktowy: kliknij dowolny pasek kroku, aby go rozwinąć.' : 'Rozwinięto wszystkie kafelki kroków.');
      });
    }

    if (elPaletteCatTabs) {
      elPaletteCatTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-palcat]');
        if (!btn) return;
        activePalCat = btn.dataset.palcat;
        renderPalette();
        sfx('click');
      });
    }

    document.querySelectorAll('[data-libtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLibTab = btn.dataset.libtab;
        renderLibrary();
        sfx('click');
      });
    });

    if (elMacroSearch) elMacroSearch.addEventListener('input', renderLibrary);

    if (elPalette) {
      elPalette.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-add-cmd]');
        if (!btn || btn.disabled) return;
        if (N && typeof N.hideTooltip === 'function') N.hideTooltip(true);

        pushHistory(true);
        stopSimulation();
        const type = btn.dataset.addCmd;
        const newStep = makeStep(type);
        state.steps.push(newStep);
        if (compactMode) expandedCompactIds.add(newStep.id);
        persistState();
        renderOutputs(true);
        sfx('add');
        grantXp(3);

        const def = D.COMMAND_MAP.get(type);
        if (window.innerWidth <= 900) {
          showToast(`Dodano: ${def ? def.label : type} (krok #${state.steps.length})`);
        } else if (elStepsList.lastElementChild) {
          elStepsList.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    if (elMacroList) {
      elMacroList.addEventListener('click', (e) => {
        const delCustomBtn = e.target.closest('[data-del-custom-macro]');
        if (delCustomBtn) {
          e.stopPropagation();
          S.deleteCustomMacro(delCustomBtn.dataset.delCustomMacro);
          renderLibrary();
          sfx('delete');
          showToast('Usunięto własne makro.');
          return;
        }

        const addCustomBtn = e.target.closest('[data-add-custom-macro]');
        if (addCustomBtn) {
          const found = S.listCustomMacros().find((m) => m.id === addCustomBtn.dataset.addCustomMacro);
          if (!found) return;
          pushHistory(true);
          stopSimulation();
          assignStepIds(JSON.parse(JSON.stringify(found.steps || []))).forEach((st) => state.steps.push(st));
          persistState();
          renderOutputs(true);
          sfx('add');
          grantXp(6);
          showToast(`Dodano własne makro: ${found.title}`);
          return;
        }

        const macroBtn = e.target.closest('[data-add-macro]');
        if (macroBtn) {
          const macro = (D.OS_MACROS[state.os] || []).find((m) => m.id === macroBtn.dataset.addMacro);
          if (!macro) return;
          pushHistory(true);
          stopSimulation();
          macro.steps.forEach((st) => state.steps.push(makeStep(st.type, st)));
          persistState();
          renderOutputs(true);
          sfx('add');
          grantXp(6);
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
          expandedCompactIds.clear();
          state.os = tpl.os || state.os;
          state.filename = tpl.filename || 'payload';
          state.header = Object.assign(buildDefaultState().header, tpl.header || {});
          state.variables = S.normalizeVariables(tpl.variables);
          state.steps = tpl.steps.map((st) => makeStep(st.type, st));
          if (state.variables.length > 0) setVarsPanelOpen(true);
          persistState();
          renderAll();
          sfx('success');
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

        if (card.classList.contains('is-compact') && !e.target.closest('.bu-step-actions') && !e.target.closest('.bu-drag-handle')) {
          expandedCompactIds.add(step.id);
          sfx('click');
          renderOutputs(true);
          return;
        }

        if (compactMode && expandedCompactIds.has(step.id) && e.target.closest('.bu-step-head-left') && !e.target.closest('.bu-drag-handle')) {
          expandedCompactIds.delete(step.id);
          sfx('click');
          renderOutputs(true);
          return;
        }

        const qMs = e.target.closest('[data-quick-ms]');
        if (qMs) {
          pushHistory(true);
          step.ms = Number(qMs.dataset.quickMs);
          persistState();
          renderOutputs(true);
          sfx('click');
          return;
        }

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
          sfx('click');
          return;
        }

        const actBtn = e.target.closest('[data-act]');
        if (!actBtn || actBtn.disabled) return;
        const act = actBtn.dataset.act;

        if (act === 'settings') {
          if (compactMode && !expandedCompactIds.has(step.id)) expandedCompactIds.add(step.id);
          if (openSettingsIds.has(step.id)) openSettingsIds.delete(step.id);
          else openSettingsIds.add(step.id);
          sfx('click');
          renderOutputs(true);
          return;
        }

        if (act === 'reset-opts') {
          pushHistory(true);
          step.opts = D.normalizeStepOpts({});
          persistState();
          renderOutputs(true);
          sfx('toggle');
          showToast('Zresetowano ustawienia tego kroku.');
          return;
        }

        pushHistory(true);
        stopSimulation();

        if (act === 'del') {
          openSettingsIds.delete(step.id);
          expandedCompactIds.delete(step.id);
          state.steps.splice(idx, 1);
          sfx('delete');
        } else if (act === 'up' && idx > 0) {
          [state.steps[idx - 1], state.steps[idx]] = [state.steps[idx], state.steps[idx - 1]];
          sfx('move');
        } else if (act === 'down' && idx < state.steps.length - 1) {
          [state.steps[idx + 1], state.steps[idx]] = [state.steps[idx], state.steps[idx + 1]];
          sfx('move');
        } else if (act === 'dup') {
          const clone = JSON.parse(JSON.stringify(step));
          clone.id = nextStepId++;
          state.steps.splice(idx + 1, 0, clone);
          sfx('add');
        } else if (act === 'toggle') {
          step.enabled = step.enabled === false;
          sfx('toggle');
        }

        persistState();
        renderOutputs(true);
      });

      elStepsList.addEventListener('input', (e) => {
        const card = e.target.closest('.bu-step-card');
        if (!card) return;
        const step = state.steps[Number(card.dataset.idx)];
        if (!step) return;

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
          sfx('click');
          return;
        }

        if (e.target.dataset.propChk) {
          pushHistory(true);
          step[e.target.dataset.propChk] = e.target.checked;
          persistState();
          renderOutputs(false);
          sfx('click');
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
          sfx('click');
          return;
        }

        if (e.target.dataset.prop === 'action' && step.type === 'MOUSEACTION') {
          pushHistory(true);
          step.action = e.target.value;
          persistState();
          renderOutputs(true);
          sfx('click');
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
          sfx('move');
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
        expandedCompactIds.clear();
        state.steps = [];
        persistState();
        renderOutputs(true);
        sfx('delete');
        showToast('Wyczyszczono listę kroków.');
      });
    }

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
          expandedCompactIds.clear();

          if (/\.json$/i.test(file.name) || content.trim().startsWith('{')) {
            const parsed = S.parseProjectJson(content);
            if (!parsed.ok) {
              sfx('error');
              showToast(parsed.reason || 'Nie udało się wczytać pliku JSON.');
              return;
            }
            const d = parsed.data;
            if (!d.filename) d.filename = S.sanitizeFilename(file.name.replace(/\.badusb\.json$/i, ''));
            applyImportedStateObject(d);
            sfx('success');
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
            sfx('success');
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
        sfx('success');
        showToast(`Zapisano kopię projektu: ${fname}`);
      });
    }

    if (elBtnPopReset) {
      elBtnPopReset.addEventListener('click', () => {
        if (!window.confirm('Przywrócić domyślny projekt startowy?')) return;
        pushHistory(true);
        stopSimulation();
        openSettingsIds.clear();
        expandedCompactIds.clear();
        state = buildDefaultState();
        persistState();
        if (elHudPopover) elHudPopover.classList.remove('is-open');
        renderAll();
        sfx('toggle');
        showToast('Przywrócono projekt startowy.');
      });
    }

    if (elBtnCopy) {
      elBtnCopy.addEventListener('click', async () => {
        const compiled = lastCompiled || S.compileScript(state);
        if (!compiled.text.trim()) {
          sfx('error');
          showToast('Skrypt jest pusty — dodaj najpierw kroki.');
          return;
        }
        const exportPayload = S.buildExportScript(state, compiled);
        await copyToClipboard(exportPayload);
        sfx('success');
        grantXp(8);
        showToast('Skopiowano kod DuckyScript do schowka.');
      });
    }

    if (elBtnDownload) {
      elBtnDownload.addEventListener('click', () => {
        const compiled = lastCompiled || S.compileScript(state);
        if (compiled.errors.length > 0) {
          sfx('error');
          showToast('Popraw błędy walidacji (możesz użyć Auto-Fix) przed pobraniem.');
          return;
        }
        if (!compiled.text.trim()) {
          sfx('error');
          showToast('Skrypt jest pusty — dodaj najpierw kroki.');
          return;
        }
        const exportPayload = S.buildExportScript(state, compiled);
        const fname = S.downloadTxtFile(exportPayload, state.filename);
        sfx('success');
        grantXp(15);
        showToast(`Pobrano ${fname} (UTF-8 bez BOM, LF · CRC).`);
      });
    }

    if (elBtnExportMultiOs) {
      elBtnExportMultiOs.addEventListener('click', () => {
        const compiled = lastCompiled || S.compileScript(state);
        if (compiled.errors.length > 0) {
          sfx('error');
          showToast('Popraw błędy walidacji przed eksportem Multi-OS.');
          return;
        }
        if (!compiled.text.trim()) {
          sfx('error');
          showToast('Skrypt jest pusty — dodaj najpierw kroki.');
          return;
        }
        const files = S.downloadMultiOsBundle(state);
        sfx('success');
        grantXp(20);
        showToast(`Pobieranie 3 wariantów Multi-OS: ${files.join(', ')}`);
      });
    }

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
        sfx('success');
        grantXp(10);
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
          sfx('delete');
          showToast('Usunięto zapisany projekt.');
        } else if (act === 'load') {
          const slot = S.listSavedSlots().find((s) => s.id === id);
          if (!slot || !slot.snapshot) return;
          pushHistory(true);
          stopSimulation();
          openSettingsIds.clear();
          expandedCompactIds.clear();
          applyImportedStateObject(slot.snapshot);
          closeProjectsModal();
          setMobilePane('editor');
          sfx('success');
          showToast(`Wczytano projekt: ${slot.name}`);
        }
      });
    }

    // Skróty klawiszowe globalne (Ctrl+K / Ctrl+Z / Ctrl+Y / Esc)
    document.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (elCmdModal && elCmdModal.classList.contains('is-open')) closeCommandPalette();
        else openCommandPalette();
        return;
      }

      if (e.key === 'Escape') {
        if (elCmdModal && elCmdModal.classList.contains('is-open')) { closeCommandPalette(); return; }
        if (elWizModal && elWizModal.classList.contains('is-open')) { closeWizardModal(); return; }
        if (elCrcModal && elCrcModal.classList.contains('is-open')) { closeCrcModal(); return; }
        if (elQrModal && elQrModal.classList.contains('is-open')) { closeQrModal(); return; }
        if (elUsbModal && elUsbModal.classList.contains('is-open')) { closeUsbModal(); return; }
        if (elProjectsModal && elProjectsModal.classList.contains('is-open')) { closeProjectsModal(); return; }
        if (G.isFullscreen()) { closeFlipperFullscreen(); return; }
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

      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        doUndo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        doRedo();
      }
    });

    // Inicjalizacja wszystkich podsystemów v4.0
    applyZenModeUi();
    initAudioControls();
    initThemeBridge();
    initFlipperOsBridge();
    initFlipperFullscreen();
    initUsbBridge();
    initQrShareModal();
    initCrcModal();
    initCommandPalette();
    initWizardModal();
    setMobilePane(activeMobPane);
    if (state.variables.length > 0) setVarsPanelOpen(true);
    renderAll();
    tryLoadSharedHash();
  }

  if (document.body) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  } else {
    document.addEventListener('DOMContentLoaded', boot);
  }
})();
