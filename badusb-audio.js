/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v3.0 — Proceduralny Silnik Audio (Web Audio API)
   Plik: badusb-audio.js (Etap 1/11 — 100% offline, 0 plików zewnętrznych:
   muzyka synthwave/cyberpunk dla intro, analizator FFT na żywo, efekty SFX
   Flippera oraz dyskretne mikro-dźwięki interfejsu w edytorze)
   Autor: Mecepy / by Mecepy Studio (https://mecepy.github.io/)
   Eksport globalny: window.BadUSBAudio
   ========================================================================== */
(function () {
  'use strict';

  const MUTE_KEY = 'mecepy_badusb_audio_muted';
  const UI_SFX_KEY = 'mecepy_badusb_ui_sfx';

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let delayNode = null;
  let delayFeedback = null;
  let delayWet = null;
  let analyser = null;
  let freqData = null;
  let waveData = null;

  let muted = false;
  let uiSfxEnabled = true;

  // Stan aktywnego utworu intro (lookahead scheduler — idealny rytm niezależnie od FPS)
  let trackActive = false;
  let trackTimer = null;
  let trackStartCtxTime = 0;
  let trackDurationSec = 10;
  let nextStepTime = 0;
  let currentStep = 0;
  let droneNodes = [];
  let lastTickMs = 0;

  const stateListeners = new Set();

  // Odczyt zapisanych preferencji
  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
    const rawUi = localStorage.getItem(UI_SFX_KEY);
    if (rawUi === '0') uiSfxEnabled = false;
  } catch (_e) {}

  function notifyListeners() {
    const snap = {
      muted,
      uiSfxEnabled,
      unlocked: isUnlocked(),
      supported: isSupported()
    };
    stateListeners.forEach((fn) => {
      try { fn(snap); } catch (_e) {}
    });
  }

  function isSupported() {
    return Boolean(window.AudioContext || window.webkitAudioContext);
  }

  function isUnlocked() {
    return Boolean(ctx && ctx.state === 'running');
  }

  // =========================================================================
  // 1. INICJALIZACJA GRAFÓW AUDIO (MASTER -> ANALYSER -> DESTINATION)
  // =========================================================================
  function ensureContext() {
    if (!isSupported()) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();

      // Kompresor na wyjściu chroni przed przesterem przy nakładaniu SFX + basu
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 18;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.14;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0.0001 : 0.72;

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.62;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.85;

      // Subtelne echo (ping-pong / slapback delay) dla arpeggiatora i tonów SFX
      delayNode = ctx.createDelay(0.6);
      delayNode.delayTime.value = 0.234; // ~16-tka z kropką przy 128 BPM

      delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.32;

      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2600;

      delayWet = ctx.createGain();
      delayWet.gain.value = 0.28;

      delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayFilter.connect(delayWet);

      // Analizator FFT dla oscyloskopu i wykresu widma w intro
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      waveData = new Uint8Array(analyser.fftSize);

      musicGain.connect(masterGain);
      musicGain.connect(delayNode);
      sfxGain.connect(masterGain);
      delayWet.connect(masterGain);

      masterGain.connect(limiter);
      limiter.connect(analyser);
      analyser.connect(ctx.destination);
    }
    return ctx;
  }

  async function unlock() {
    const c = ensureContext();
    if (!c) return false;
    if (c.state === 'suspended') {
      try {
        await c.resume();
      } catch (_e) {
        notifyListeners();
        return false;
      }
    }
    const ok = c.state === 'running';
    notifyListeners();
    return ok;
  }

  function applyMasterMute(smooth = true) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const target = muted ? 0.0001 : 0.72;
    masterGain.gain.cancelScheduledValues(now);
    if (smooth) {
      masterGain.gain.setTargetAtTime(target, now, 0.03);
    } else {
      masterGain.gain.setValueAtTime(target, now);
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_e) {}
    applyMasterMute(true);
    notifyListeners();
    return muted;
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    if (!next) unlock();
    return next;
  }

  function setUiSfxEnabled(next) {
    uiSfxEnabled = Boolean(next);
    try { localStorage.setItem(UI_SFX_KEY, uiSfxEnabled ? '1' : '0'); } catch (_e) {}
    notifyListeners();
    return uiSfxEnabled;
  }

  function toggleUiSfx() {
    return setUiSfxEnabled(!uiSfxEnabled);
  }

  function onChange(fn) {
    if (typeof fn === 'function') stateListeners.add(fn);
    return () => stateListeners.delete(fn);
  }

  // =========================================================================
  // 2. POZIOMY FFT NA ŻYWO DLA OSCYLOSKOPU W INTRO
  // =========================================================================
  function getAudioLevels() {
    if (!analyser || !isUnlocked() || muted) {
      return { active: false, bass: 0, mid: 0, treble: 0, rms: 0, freq: null, wave: null };
    }
    analyser.getByteFrequencyData(freqData);
    analyser.getByteTimeDomainData(waveData);

    let b = 0, m = 0, t = 0;
    for (let i = 0; i < 8; i++) b += freqData[i];
    for (let i = 8; i < 36; i++) m += freqData[i];
    for (let i = 36; i < 96; i++) t += freqData[i];

    const bass = b / (8 * 255);
    const mid = m / (28 * 255);
    const treble = t / (60 * 255);
    const rms = (bass * 0.5 + mid * 0.35 + treble * 0.15);

    return { active: true, bass, mid, treble, rms, freq: freqData, wave: waveData };
  }

  // =========================================================================
  // 3. POMOCNIKI SYNTEZY (TONY, SZUM FILTROWANY)
  // =========================================================================
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function createNoiseBuffer(c, durationSec = 0.5) {
    const len = Math.max(1, Math.floor(c.sampleRate * durationSec));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function playTone(opts) {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = opts.time != null ? opts.time : c.currentTime;
    const dur = Math.max(0.015, opts.dur || 0.12);

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = opts.type || 'triangle';
    osc.frequency.setValueAtTime(opts.freq || 440, now);
    if (opts.freqEnd && opts.freqEnd !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);
    }

    const peak = Math.max(0.001, opts.gain || 0.16);
    const attack = Math.min(dur * 0.4, opts.attack || 0.006);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    let dest = opts.bus === 'music' ? musicGain : sfxGain;
    if (opts.filterFreq) {
      const flt = c.createBiquadFilter();
      flt.type = opts.filterType || 'lowpass';
      flt.frequency.setValueAtTime(opts.filterFreq, now);
      if (opts.filterQ) flt.Q.value = opts.filterQ;
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function playNoiseBurst(opts) {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = opts.time != null ? opts.time : c.currentTime;
    const dur = Math.max(0.015, opts.dur || 0.08);

    const src = c.createBufferSource();
    src.buffer = createNoiseBuffer(c, dur + 0.04);

    const flt = c.createBiquadFilter();
    flt.type = opts.filterType || 'bandpass';
    flt.frequency.setValueAtTime(opts.freq || 1400, now);
    if (opts.freqEnd) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + dur);
    }
    flt.Q.value = opts.q || 1.8;

    const gain = c.createGain();
    const peak = Math.max(0.001, opts.gain || 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt);
    flt.connect(gain);
    gain.connect(opts.bus === 'music' ? musicGain : sfxGain);
    src.start(now);
    src.stop(now + dur + 0.04);
  }

  // =========================================================================
  // 4. ŚCIEŻKA MUZYCZNA INTRO (SYNTHWAVE / CYBERPUNK SEQUENCER 128 BPM)
  // =========================================================================
  // Skala D-moll / D-dorycka — mroczne, epickie brzmienie hardware/cyberpunk
  const ARP_PATTERN = [
    50, 57, 62, 65, 69, 65, 62, 57,
    48, 55, 60, 64, 67, 64, 60, 55,
    46, 53, 58, 62, 65, 62, 58, 53,
    45, 52, 57, 61, 64, 61, 57, 52
  ];

  const BASS_ROOTS = [38, 36, 34, 33]; // D2, C2, Bb1, A1
  const STEP_SEC = 60 / 128 / 4; // 16-tka przy 128 BPM (~0.1172 s)

  function scheduleMusicStep(stepIdx, time) {
    const progress = Math.min(1, Math.max(0, (time - trackStartCtxTime) / Math.max(2, trackDurationSec)));
    const bar = Math.floor(stepIdx / 8) % 4;
    const posInBar = stepIdx % 8;

    // 1. Głęboki pulsujący Synthwave Bass (ósemki z akcentem)
    if (stepIdx % 2 === 0) {
      const rootMidi = BASS_ROOTS[bar];
      const octaveBoost = (posInBar === 6 && progress > 0.35) ? 12 : 0;
      const bassFreq = midiToFreq(rootMidi + octaveBoost);
      playTone({
        bus: 'music',
        time,
        type: 'sawtooth',
        freq: bassFreq,
        dur: STEP_SEC * 1.75,
        gain: 0.14 + progress * 0.07,
        attack: 0.005,
        filterType: 'lowpass',
        filterFreq: 240 + progress * 760,
        filterQ: 2.8
      });
    }

    // 2. Krystaliczny Arpeggiator (wchodzi płynnie od 10% trwania intro)
    if (progress > 0.08) {
      const arpMidi = ARP_PATTERN[stepIdx % ARP_PATTERN.length];
      const arpFreq = midiToFreq(arpMidi + (progress > 0.65 && stepIdx % 4 === 0 ? 12 : 0));
      playTone({
        bus: 'music',
        time,
        type: stepIdx % 2 === 0 ? 'triangle' : 'square',
        freq: arpFreq,
        dur: STEP_SEC * 1.35,
        gain: (0.045 + progress * 0.055) * (stepIdx % 4 === 0 ? 1.2 : 0.85),
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 900 + progress * 2600,
        filterQ: 1.8
      });
    }

    // 3. Kinowy Kick (stopa) co 4 kroki (wchodzi po 22% postępu)
    if (progress > 0.22 && stepIdx % 4 === 0) {
      playTone({
        bus: 'music',
        time,
        type: 'sine',
        freq: 135,
        freqEnd: 36,
        dur: 0.16,
        gain: 0.26 + progress * 0.1,
        attack: 0.002
      });
    }

    // 4. Elektroniczny hi-hat na nieparzystych szesnastkach (od 42% postępu)
    if (progress > 0.42 && stepIdx % 2 === 1) {
      playNoiseBurst({
        bus: 'music',
        time,
        dur: 0.032,
        freq: 7800,
        filterType: 'highpass',
        q: 1.2,
        gain: 0.028 + progress * 0.02
      });
    }

    // 5. Cyber-snare / impuls na bicie 2 i 4 (od 52% postępu)
    if (progress > 0.52 && stepIdx % 8 === 4) {
      playNoiseBurst({
        bus: 'music',
        time,
        dur: 0.11,
        freq: 1900,
        freqEnd: 750,
        filterType: 'bandpass',
        q: 1.1,
        gain: 0.085
      });
    }
  }

  function startAmbientDrone(c, durationSec) {
    stopAmbientDrone();
    const now = c.currentTime;
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const flt = c.createBiquadFilter();
    const gain = c.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(midiToFreq(38), now);       // D2 (73.4 Hz)
    osc2.frequency.setValueAtTime(midiToFreq(45) * 1.003, now); // A2 lekko odstrojone

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(160, now);
    flt.frequency.exponentialRampToValueAtTime(1350, now + Math.max(3, durationSec * 0.88));
    flt.Q.value = 3.2;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.9);
    gain.gain.setValueAtTime(0.12, now + Math.max(2, durationSec * 0.84));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.2);

    osc1.connect(flt);
    osc2.connect(flt);
    flt.connect(gain);
    gain.connect(musicGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.35);
    osc2.stop(now + durationSec + 0.35);

    droneNodes = [osc1, osc2, gain];
  }

  function stopAmbientDrone() {
    if (!ctx || droneNodes.length === 0) {
      droneNodes = [];
      return;
    }
    const now = ctx.currentTime;
    const [osc1, osc2, gain] = droneNodes;
    try {
      if (gain) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      if (osc1) osc1.stop(now + 0.25);
      if (osc2) osc2.stop(now + 0.25);
    } catch (_e) {}
    droneNodes = [];
  }

  async function startIntroTrack(totalDurationMs = 9500) {
    stopIntroTrack(0);
    const ok = await unlock();
    if (!ok || !ctx) return false;

    trackActive = true;
    trackDurationSec = Math.max(4, totalDurationMs / 1000);
    trackStartCtxTime = ctx.currentTime;
    nextStepTime = ctx.currentTime + 0.06;
    currentStep = 0;

    // Upewnij się, że szyna muzyczna ma pełny poziom
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setValueAtTime(0.62, ctx.currentTime);

    startAmbientDrone(ctx, trackDurationSec);

    // Zaplanuj delikatny szumowy riser tuż przed finałem (od ~76% do ~90%)
    const riserStart = trackStartCtxTime + trackDurationSec * 0.75;
    const riserDur = Math.max(0.8, trackDurationSec * 0.16);
    playNoiseBurst({
      bus: 'music',
      time: riserStart,
      dur: riserDur,
      freq: 260,
      freqEnd: 4600,
      filterType: 'bandpass',
      q: 2.6,
      gain: 0.11
    });

    // Pętla lookahead (planuje 160 ms w przód)
    trackTimer = setInterval(() => {
      if (!trackActive || !ctx) return;
      const stopBefore = trackStartCtxTime + trackDurationSec * 0.905;
      while (nextStepTime < ctx.currentTime + 0.16 && nextStepTime < stopBefore) {
        scheduleMusicStep(currentStep, nextStepTime);
        nextStepTime += STEP_SEC;
        currentStep += 1;
      }
    }, 55);

    return true;
  }

  function stopIntroTrack(fadeOutMs = 280) {
    trackActive = false;
    if (trackTimer !== null) {
      clearInterval(trackTimer);
      trackTimer = null;
    }
    stopAmbientDrone();

    if (ctx && musicGain) {
      const now = ctx.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      if (fadeOutMs > 0) {
        musicGain.gain.setTargetAtTime(0.0001, now, fadeOutMs / 3000);
      } else {
        musicGain.gain.setValueAtTime(0.62, now);
      }
    }
  }

  // =========================================================================
  // 5. EFEKTY DŹWIĘKOWE SPRZĘTU FLIPPER ZERO (INTRO SFX)
  // =========================================================================
  function playUsbPlug() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;
    // Mechaniczny stuk wtyku USB-C + 2-tonowy sygnał podłączenia
    playNoiseBurst({ time: now, dur: 0.035, freq: 950, filterType: 'bandpass', q: 2.2, gain: 0.16 });
    playTone({ time: now + 0.04, type: 'triangle', freq: 587.33, dur: 0.085, gain: 0.14 });
    playTone({ time: now + 0.125, type: 'triangle', freq: 880, dur: 0.13, gain: 0.16 });
  }

  function playBootBeep() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;
    playTone({ time: now, type: 'square', freq: 1046.5, dur: 0.055, gain: 0.075, filterFreq: 3200 });
    playTone({ time: now + 0.075, type: 'square', freq: 1318.5, dur: 0.085, gain: 0.085, filterFreq: 3600 });
  }

  function playDpadClick() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;
    playTone({ time: now, type: 'triangle', freq: 720, freqEnd: 240, dur: 0.028, gain: 0.09 });
    playNoiseBurst({ time: now, dur: 0.016, freq: 3400, filterType: 'highpass', q: 1.5, gain: 0.05 });
  }

  function playModuleOk(stepIdx = 0) {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;
    const scale = [587.33, 659.25, 698.46, 880.0, 1046.5, 1174.66];
    const base = scale[Math.min(scale.length - 1, Math.max(0, stepIdx))];
    playTone({ time: now, type: 'sine', freq: base, dur: 0.11, gain: 0.11 });
    playTone({ time: now + 0.05, type: 'triangle', freq: base * 1.5, dur: 0.15, gain: 0.08 });
  }

  function playTypeTick() {
    const nowMs = performance.now();
    if (nowMs - lastTickMs < 46) return;
    lastTickMs = nowMs;
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    playTone({
      type: 'square',
      freq: 1450 + Math.random() * 420,
      dur: 0.016,
      gain: 0.024,
      filterFreq: 2800
    });
  }

  function playReadyDrop() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;

    // Głęboki kinowy sub-drop (110 Hz -> 34 Hz)
    playTone({ time: now, type: 'sine', freq: 112, freqEnd: 34, dur: 0.85, gain: 0.34, attack: 0.005 });

    // Jasny, epicki akord D-add9 (D4, F#4, A4, E5, D5)
    const chord = [293.66, 369.99, 440.0, 587.33, 659.25];
    chord.forEach((f, idx) => {
      playTone({
        time: now + idx * 0.025,
        type: idx % 2 === 0 ? 'triangle' : 'sawtooth',
        freq: f,
        dur: 0.95,
        gain: 0.075,
        attack: 0.018,
        filterType: 'lowpass',
        filterFreq: 3400
      });
    });
  }

  // =========================================================================
  // 6. DYSKRETNE MIKRO-DŹWIĘKI INTERFEJSU W EDYTORZE (UI SFX)
  // =========================================================================
  function playUi(kind = 'click') {
    if (muted || !uiSfxEnabled) return;
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
      return;
    }
    const now = c.currentTime;

    switch (kind) {
      case 'add':
        playTone({ time: now, type: 'triangle', freq: 520, freqEnd: 780, dur: 0.065, gain: 0.075 });
        break;
      case 'delete':
        playTone({ time: now, type: 'triangle', freq: 340, freqEnd: 170, dur: 0.075, gain: 0.08 });
        break;
      case 'toggle':
        playTone({ time: now, type: 'sine', freq: 620, freqEnd: 460, dur: 0.045, gain: 0.065 });
        break;
      case 'move':
        playTone({ time: now, type: 'sine', freq: 440, freqEnd: 560, dur: 0.04, gain: 0.055 });
        break;
      case 'success':
        playTone({ time: now, type: 'sine', freq: 659.25, dur: 0.08, gain: 0.085 });
        playTone({ time: now + 0.065, type: 'sine', freq: 987.77, dur: 0.14, gain: 0.095 });
        break;
      case 'usb':
        playTone({ time: now, type: 'triangle', freq: 587.33, dur: 0.07, gain: 0.09 });
        playTone({ time: now + 0.06, type: 'triangle', freq: 880, dur: 0.09, gain: 0.095 });
        playTone({ time: now + 0.13, type: 'triangle', freq: 1174.66, dur: 0.15, gain: 0.1 });
        break;
      case 'error':
        playTone({ time: now, type: 'sawtooth', freq: 210, freqEnd: 145, dur: 0.12, gain: 0.085, filterFreq: 950 });
        break;
      case 'hover':
        playTone({ time: now, type: 'sine', freq: 920, dur: 0.02, gain: 0.02 });
        break;
      case 'click':
      default:
        playTone({ time: now, type: 'triangle', freq: 660, freqEnd: 420, dur: 0.026, gain: 0.05 });
        break;
    }
  }

  window.BadUSBAudio = Object.freeze({
    isSupported,
    isUnlocked,
    isMuted: () => muted,
    isUiSfxEnabled: () => uiSfxEnabled,
    unlock,
    setMuted,
    toggleMute,
    setUiSfxEnabled,
    toggleUiSfx,
    onChange,
    getAnalyser: () => analyser,
    getAudioLevels,
    startIntroTrack,
    stopIntroTrack,
    playUsbPlug,
    playBootBeep,
    playDpadClick,
    playModuleOk,
    playTypeTick,
    playReadyDrop,
    playUi
  });
})();
