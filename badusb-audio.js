/* ==========================================================================
   MECEPY BadUSB / BadKB Studio v3.1 — Dark Cyberpunk Audio Engine (Web Audio)
   Plik: badusb-audio.js (100% offline, domyślnie włączone audio z globalnym
   auto-odblokowaniem, ciężki synthwave/industrial bass + Reese drone + riser
   + kinowy finał BRAAAM z saturacją, analizator FFT 60 FPS, taktyczne SFX)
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
  let driveNode = null;
  let delayNode = null;
  let delayFeedback = null;
  let delayWet = null;
  let analyser = null;
  let freqData = null;
  let waveData = null;

  // Domyślnie dźwięk ZAWSZE włączony (wyciszenie tylko po świadomym kliknięciu)
  let muted = false;
  let uiSfxEnabled = true;

  // Stan utworu intro + kolejkowanie pod Autoplay Policy przeglądarek
  let trackActive = false;
  let trackTimer = null;
  let trackStartCtxTime = 0;
  let trackDurationSec = 10;
  let nextStepTime = 0;
  let currentStep = 0;
  let droneNodes = [];
  let pendingIntro = null;
  let gestureHooksBound = false;
  let lastTickMs = 0;

  const stateListeners = new Set();

  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
    if (localStorage.getItem(UI_SFX_KEY) === '0') uiSfxEnabled = false;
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
  // 1. SATURACJA (WARM OVERDRIVE) I GRAF AUDIO (MASTER -> LIMITER -> FFT)
  // =========================================================================
  function makeDriveCurve(amount = 24) {
    const n = 2048;
    const curve = new Float32Array(n);
    const k = Math.max(1, amount);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function ensureContext() {
    if (!isSupported()) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();

      // Mocny, czysty limiter na wyjściu (pozwala na potężny bas i BRAAAM bez przesteru)
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.knee.value = 14;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.16;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0.0001 : 0.8;

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.7;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.9;

      // Szyna saturacji dla ciężkich basów i finałowego BRAAAM
      driveNode = ctx.createWaveShaper();
      driveNode.curve = makeDriveCurve(26);
      driveNode.oversample = '2x';

      const driveTone = ctx.createBiquadFilter();
      driveTone.type = 'lowpass';
      driveTone.frequency.value = 3800;

      const driveOut = ctx.createGain();
      driveOut.gain.value = 0.85;

      driveNode.connect(driveTone);
      driveTone.connect(driveOut);
      driveOut.connect(masterGain);

      // Ciemne, głębokie echo przestrzenne
      delayNode = ctx.createDelay(0.75);
      delayNode.delayTime.value = 0.238; // 16-tka z kropką przy 126 BPM

      delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.34;

      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1750;

      delayWet = ctx.createGain();
      delayWet.gain.value = 0.26;

      delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayFilter.connect(delayWet);

      // Analizator widma FFT (60 FPS dla oscyloskopu w intro)
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.76;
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

  // Globalne, bezszwowe odblokowanie audio przy pierwszym geście (jeśli przeglądarka zablokowała cold-load)
  function bindAutoUnlockGestures() {
    if (gestureHooksBound) return;
    gestureHooksBound = true;

    const tryAutoResume = async () => {
      if (muted) return;
      const c = ensureContext();
      if (!c) return;
      if (c.state === 'suspended') {
        try { await c.resume(); } catch (_e) {}
      }
      if (c.state === 'running') {
        unbindAutoUnlockGestures();
        notifyListeners();
        if (pendingIntro && !trackActive) {
          const elapsed = performance.now() - pendingIntro.startedAtPerf;
          const remaining = pendingIntro.totalDurationMs - elapsed;
          const p = pendingIntro;
          pendingIntro = null;
          if (remaining > 900) {
            beginTrackInternal(remaining, Math.min(0.88, Math.max(0, elapsed / p.totalDurationMs)));
          }
        }
      }
    };

    const events = ['pointerdown', 'keydown', 'touchstart', 'click'];
    const unbindAutoUnlockGestures = () => {
      events.forEach((ev) => window.removeEventListener(ev, tryAutoResume, true));
      gestureHooksBound = false;
    };

    events.forEach((ev) => window.addEventListener(ev, tryAutoResume, { capture: true, passive: true }));
  }

  async function unlock() {
    const c = ensureContext();
    if (!c) return false;
    if (c.state === 'suspended') {
      try {
        await c.resume();
      } catch (_e) {
        bindAutoUnlockGestures();
        notifyListeners();
        return false;
      }
    }
    const ok = c.state === 'running';
    if (!ok) bindAutoUnlockGestures();
    notifyListeners();
    return ok;
  }

  function applyMasterMute(smooth = true) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const target = muted ? 0.0001 : 0.8;
    masterGain.gain.cancelScheduledValues(now);
    if (smooth) masterGain.gain.setTargetAtTime(target, now, 0.03);
    else masterGain.gain.setValueAtTime(target, now);
  }

  function setMuted(next) {
    muted = Boolean(next);
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_e) {}
    applyMasterMute(true);
    if (!muted) unlock();
    notifyListeners();
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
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

  // Natychmiastowa próba wstępnego uruchomienia kontekstu (działa od razu przy przejściu ze strony głównej)
  if (!muted && isSupported()) {
    ensureContext();
    bindAutoUnlockGestures();
    unlock();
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
    const rms = bass * 0.52 + mid * 0.34 + treble * 0.14;

    return { active: true, bass, mid, treble, rms, freq: freqData, wave: waveData };
  }

  // =========================================================================
  // 3. POMOCNIKI SYNTEZY (TONY, FILTRY OBWIEDNIOWE, SZUM)
  // =========================================================================
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function createNoiseBuffer(c, durationSec = 0.6) {
    const len = Math.max(1, Math.floor(c.sampleRate * durationSec));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function getBus(busName) {
    if (busName === 'drive') return driveNode;
    if (busName === 'music') return musicGain;
    return sfxGain;
  }

  function playTone(opts) {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = opts.time != null ? opts.time : c.currentTime;
    const dur = Math.max(0.014, opts.dur || 0.12);

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = opts.type || 'sawtooth';
    osc.frequency.setValueAtTime(opts.freq || 146.83, now);
    if (opts.detune) osc.detune.setValueAtTime(opts.detune, now);
    if (opts.freqEnd && opts.freqEnd !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);
    }

    const peak = Math.max(0.001, opts.gain || 0.16);
    const attack = Math.min(dur * 0.45, opts.attack || 0.006);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const dest = getBus(opts.bus);

    if (opts.filterFreq) {
      const flt = c.createBiquadFilter();
      flt.type = opts.filterType || 'lowpass';
      flt.frequency.setValueAtTime(opts.filterFreq, now);
      if (opts.filterEnd) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterEnd), now + dur);
      }
      if (opts.filterQ) flt.Q.value = opts.filterQ;
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(dest);
    if (opts.sendDelay && delayNode) gain.connect(delayNode);

    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  function playNoiseBurst(opts) {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = opts.time != null ? opts.time : c.currentTime;
    const dur = Math.max(0.014, opts.dur || 0.08);

    const src = c.createBufferSource();
    src.buffer = createNoiseBuffer(c, dur + 0.05);

    const flt = c.createBiquadFilter();
    flt.type = opts.filterType || 'bandpass';
    flt.frequency.setValueAtTime(opts.freq || 1200, now);
    if (opts.freqEnd) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + dur);
    }
    flt.Q.value = opts.q || 1.6;

    const gain = c.createGain();
    const peak = Math.max(0.001, opts.gain || 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt);
    flt.connect(gain);
    gain.connect(getBus(opts.bus));
    if (opts.sendDelay && delayNode) gain.connect(delayNode);

    src.start(now);
    src.stop(now + dur + 0.05);
  }

  // =========================================================================
  // 4. CIEMNA, EPICKA ŚCIEŻKA CYBERPUNK / SYNTHWAVE (126 BPM, D-FRYGIJSKA)
  // =========================================================================
  // Mroczny, agresywny riff basowy (niski rejestr — zero wesołych dzwoneczków)
  const DARK_ARP = [
    50, 38, 45, 50, 53, 50, 45, 38,
    50, 38, 45, 51, 50, 48, 45, 38,
    46, 34, 41, 46, 50, 46, 41, 34,
    45, 33, 40, 45, 48, 46, 45, 39
  ];

  const BASS_ROOTS = [38, 38, 34, 33]; // D2, D2, Bb1, A1
  const PAD_CHORDS = [
    [38, 45, 53], // Dm (D2, A2, F3)
    [38, 45, 51], // D Phrygian tension (D2, A2, Eb3)
    [34, 41, 50], // Bb5/D (Bb1, F2, D3)
    [33, 40, 45]  // A5 power (A1, E2, A2)
  ];

  const STEP_SEC = 60 / 126 / 4; // 16-tka przy 126 BPM (~0.119 s)

  function scheduleMusicStep(stepIdx, time, initialProgressOffset = 0) {
    const rawProg = (time - trackStartCtxTime) / Math.max(2, trackDurationSec);
    const progress = Math.min(1, Math.max(0, initialProgressOffset + rawProg * (1 - initialProgressOffset)));
    const bar = Math.floor(stepIdx / 8) % 4;
    const posInBar = stepIdx % 8;

    // 1. Ciężki, przesterowany mid-bass (16-tki / 8-mki w stylu Cyberpunk 2077)
    if (stepIdx % 2 === 0 || (progress > 0.48 && posInBar === 7)) {
      const rootMidi = BASS_ROOTS[bar];
      const bassFreq = midiToFreq(rootMidi);
      playTone({
        bus: 'drive',
        time,
        type: 'sawtooth',
        freq: bassFreq,
        dur: STEP_SEC * 1.65,
        gain: 0.14 + progress * 0.08,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 320 + progress * 1050,
        filterEnd: 160 + progress * 260,
        filterQ: 3.4
      });
    }

    // 2. Mroczny, gryzący synth-arp w średnio-niskim rejestrze (od 8% postępu)
    if (progress > 0.08) {
      const midi = DARK_ARP[stepIdx % DARK_ARP.length];
      const accent = (stepIdx % 4 === 0) ? 1.25 : 0.82;
      playTone({
        bus: 'music',
        time,
        type: 'sawtooth',
        freq: midiToFreq(midi),
        dur: STEP_SEC * 1.25,
        gain: (0.048 + progress * 0.052) * accent,
        attack: 0.003,
        filterType: 'lowpass',
        filterFreq: 1100 + progress * 1900,
        filterEnd: 260,
        filterQ: 2.6,
        sendDelay: stepIdx % 2 === 0
      });
    }

    // 3. Kinowy brass-pad co pełny takt (od 26% postępu — mroczna głębia)
    if (progress > 0.26 && stepIdx % 16 === 0) {
      const chord = PAD_CHORDS[Math.floor(stepIdx / 16) % PAD_CHORDS.length];
      chord.forEach((m, i) => {
        playTone({
          bus: 'music',
          time,
          type: 'sawtooth',
          freq: midiToFreq(m),
          detune: i === 1 ? 6 : (i === 2 ? -5 : 0),
          dur: STEP_SEC * 15.2,
          gain: 0.048 + progress * 0.032,
          attack: 0.24,
          filterType: 'lowpass',
          filterFreq: 420 + progress * 780,
          filterEnd: 260,
          filterQ: 1.5
        });
      });
    }

    // 4. Potężna stopa (Industrial Kick — sub + transient)
    const isBuildRoll = progress > 0.78;
    if ((progress > 0.16 && stepIdx % 4 === 0) || (isBuildRoll && stepIdx % 2 === 0)) {
      const kickGain = isBuildRoll ? 0.34 : (0.28 + progress * 0.1);
      playTone({
        bus: 'drive',
        time,
        type: 'sine',
        freq: 148,
        freqEnd: 33,
        dur: 0.17,
        gain: kickGain,
        attack: 0.002
      });
      // Klik ataku stopy
      playNoiseBurst({
        bus: 'sfx',
        time,
        dur: 0.018,
        freq: 2600,
        filterType: 'bandpass',
        q: 1.4,
        gain: 0.06
      });
    }

    // 5. Industrialny ciemny werbel (na 2 i 4, plus przyspieszający roll przed finałem)
    if ((progress > 0.38 && stepIdx % 8 === 4) || (progress > 0.84 && stepIdx % 2 === 1)) {
      const snareScale = progress > 0.84 ? 0.85 : 1;
      playTone({
        bus: 'drive',
        time,
        type: 'triangle',
        freq: 190,
        freqEnd: 92,
        dur: 0.11,
        gain: 0.14 * snareScale,
        attack: 0.002
      });
      playNoiseBurst({
        bus: 'music',
        time,
        dur: 0.14,
        freq: 1550,
        freqEnd: 480,
        filterType: 'bandpass',
        q: 0.9,
        gain: 0.12 * snareScale
      });
    }

    // 6. Zwarty metaliczny hi-hat (od 32% postępu)
    if (progress > 0.32 && stepIdx % 2 === 1) {
      playNoiseBurst({
        bus: 'music',
        time,
        dur: 0.028,
        freq: 7200,
        filterType: 'highpass',
        q: 1.4,
        gain: 0.026 + progress * 0.022
      });
    }
  }

  function startReeseDrone(c, durationSec) {
    stopReeseDrone();
    const now = c.currentTime;
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const sub = c.createOscillator();
    const flt = c.createBiquadFilter();
    const gain = c.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    sub.type = 'sine';

    const d1 = midiToFreq(26); // D1 (36.71 Hz)
    const d2 = midiToFreq(38); // D2 (73.42 Hz)
    osc1.frequency.setValueAtTime(d2, now);
    osc2.frequency.setValueAtTime(d2 * 1.0085, now); // charakterystyczne „pływanie” Reese
    sub.frequency.setValueAtTime(d1, now);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(125, now);
    flt.frequency.exponentialRampToValueAtTime(1180, now + Math.max(2.5, durationSec * 0.88));
    flt.Q.value = 3.8;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.75);
    gain.gain.setValueAtTime(0.16, now + Math.max(1.5, durationSec * 0.84));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.15);

    osc1.connect(flt);
    osc2.connect(flt);
    sub.connect(flt);
    flt.connect(gain);
    gain.connect(driveNode);

    osc1.start(now);
    osc2.start(now);
    sub.start(now);
    osc1.stop(now + durationSec + 0.3);
    osc2.stop(now + durationSec + 0.3);
    sub.stop(now + durationSec + 0.3);

    droneNodes = [osc1, osc2, sub, gain];
  }

  function stopReeseDrone() {
    if (!ctx || droneNodes.length === 0) {
      droneNodes = [];
      return;
    }
    const now = ctx.currentTime;
    const [osc1, osc2, sub, gain] = droneNodes;
    try {
      if (gain) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.06);
      }
      if (osc1) osc1.stop(now + 0.22);
      if (osc2) osc2.stop(now + 0.22);
      if (sub) sub.stop(now + 0.22);
    } catch (_e) {}
    droneNodes = [];
  }

  function beginTrackInternal(remainingMs, initialProgressOffset = 0) {
    if (!ctx || ctx.state !== 'running') return false;
    stopIntroTrack(0);

    trackActive = true;
    trackDurationSec = Math.max(2.2, remainingMs / 1000);
    trackStartCtxTime = ctx.currentTime;
    nextStepTime = ctx.currentTime + 0.04;
    currentStep = Math.floor((initialProgressOffset * 48));

    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setValueAtTime(0.7, ctx.currentTime);

    startReeseDrone(ctx, trackDurationSec);

    // Kinowy podwójny riser prowadzący prosto w finałowy BRAAAM
    const riserStart = trackStartCtxTime + trackDurationSec * Math.max(0.1, 0.72 - initialProgressOffset * 0.5);
    const riserDur = Math.max(0.7, trackStartCtxTime + trackDurationSec * 0.905 - riserStart);
    if (riserDur > 0.35) {
      playNoiseBurst({
        bus: 'music',
        time: riserStart,
        dur: riserDur,
        freq: 200,
        freqEnd: 5600,
        filterType: 'bandpass',
        q: 2.8,
        gain: 0.14
      });
      playTone({
        bus: 'drive',
        time: riserStart,
        type: 'sawtooth',
        freq: 73.42,
        freqEnd: 293.66,
        dur: riserDur,
        gain: 0.11,
        attack: riserDur * 0.4,
        filterType: 'lowpass',
        filterFreq: 340,
        filterEnd: 3200,
        filterQ: 4.0
      });
    }

    trackTimer = setInterval(() => {
      if (!trackActive || !ctx) return;
      // Ucinamy bit tuż przed finałowym uderzeniem (krótka przerwa ~80ms potęguje drop!)
      const stopBefore = trackStartCtxTime + trackDurationSec * 0.905;
      while (nextStepTime < ctx.currentTime + 0.16 && nextStepTime < stopBefore) {
        scheduleMusicStep(currentStep, nextStepTime, initialProgressOffset);
        nextStepTime += STEP_SEC;
        currentStep += 1;
      }
    }, 50);

    return true;
  }

  async function startIntroTrack(totalDurationMs = 9500) {
    stopIntroTrack(0);
    pendingIntro = { startedAtPerf: performance.now(), totalDurationMs };

    const ok = await unlock();
    if (!ok || !ctx) {
      bindAutoUnlockGestures();
      return false;
    }

    pendingIntro = null;
    return beginTrackInternal(totalDurationMs, 0);
  }

  function stopIntroTrack(fadeOutMs = 240) {
    trackActive = false;
    pendingIntro = null;
    if (trackTimer !== null) {
      clearInterval(trackTimer);
      trackTimer = null;
    }
    stopReeseDrone();

    if (ctx && musicGain) {
      const now = ctx.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      if (fadeOutMs > 0) {
        musicGain.gain.setTargetAtTime(0.0001, now, fadeOutMs / 3000);
      } else {
        musicGain.gain.setValueAtTime(0.7, now);
      }
    }
  }

  // =========================================================================
  // 5. TAKTYCZNE SFX SPRZĘTU FLIPPER ZERO + POTĘŻNY FINAŁ BRAAAM (ZERO DZWONKÓW)
  // =========================================================================
  function playUsbPlug() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;
    // Fizyczny zatrzask USB-C + głęboki impuls zasilania
    playTone({ bus: 'drive', time: now, type: 'sine', freq: 155, freqEnd: 52, dur: 0.085, gain: 0.24, attack: 0.002 });
    playNoiseBurst({ time: now, dur: 0.028, freq: 2400, filterType: 'bandpass', q: 2.2, gain: 0.14 });
    playTone({ bus: 'drive', time: now + 0.055, type: 'sawtooth', freq: 146.83, dur: 0.12, gain: 0.11, filterFreq: 920, filterEnd: 320 });
    playTone({ bus: 'drive', time: now + 0.14, type: 'sawtooth', freq: 220.0, dur: 0.16, gain: 0.12, filterFreq: 1150, filterEnd: 360 });
  }

  function playBootBeep() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;
    // Niski, poważny impuls rozruchu BIOS/HUD (bez wesołych wysokich tonów)
    playTone({ bus: 'drive', time: now, type: 'sawtooth', freq: 146.83, dur: 0.09, gain: 0.13, filterFreq: 950, filterEnd: 280 });
    playTone({ bus: 'sfx', time: now + 0.075, type: 'triangle', freq: 293.66, dur: 0.14, gain: 0.11, filterFreq: 1300, filterEnd: 400 });
  }

  function playDpadClick() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;
    // Realistyczny mikroprzełącznik D-Pada
    playTone({ time: now, type: 'triangle', freq: 480, freqEnd: 135, dur: 0.024, gain: 0.1 });
    playNoiseBurst({ time: now, dur: 0.015, freq: 3100, filterType: 'bandpass', q: 1.8, gain: 0.06 });
  }

  function playModuleOk(stepIdx = 0) {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;
    // Ciężki zatrzask danych w skali D-moll (niski rejestr, bez dzwonków)
    const darkLocks = [146.83, 174.61, 196.0, 220.0, 233.08, 293.66];
    const f = darkLocks[Math.min(darkLocks.length - 1, Math.max(0, stepIdx))];
    playTone({ bus: 'drive', time: now, type: 'sine', freq: 135, freqEnd: 58, dur: 0.07, gain: 0.18, attack: 0.002 });
    playTone({
      bus: 'drive',
      time: now + 0.015,
      type: 'sawtooth',
      freq: f,
      dur: 0.14,
      gain: 0.11,
      filterType: 'lowpass',
      filterFreq: 1150,
      filterEnd: 280,
      filterQ: 2.2
    });
    playNoiseBurst({ time: now, dur: 0.025, freq: 2200, filterType: 'bandpass', q: 2.0, gain: 0.045 });
  }

  function playTypeTick() {
    const nowMs = performance.now();
    if (nowMs - lastTickMs < 46) return;
    lastTickMs = nowMs;
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    playNoiseBurst({ dur: 0.014, freq: 2100 + Math.random() * 600, filterType: 'bandpass', q: 2.4, gain: 0.04 });
    playTone({ type: 'triangle', freq: 320 + Math.random() * 90, freqEnd: 120, dur: 0.015, gain: 0.035 });
  }

  /**
   * EPICKI FINAŁ „SYSTEM READY”:
   * - Potężny kinowy sub-bass boom (128 Hz -> 24 Hz)
   * - Metaliczny uderzeniowy impact (slam + dark crash)
   * - 6-warstwowy cyberpunkowy BRAAAM w ciemnym D-moll (D1, D2×2, A2×2, D3, F3)
   *   z gwałtownym otwarciem filtra rezonansowego i ciepłym overdrive
   */
  function playReadyDrop() {
    const c = ensureContext();
    if (!c || c.state !== 'running' || muted) return;
    const now = c.currentTime;

    // 1. Masowy kinowy Sub-Bass Boom (wstrząs basowy 1.85 s)
    playTone({
      bus: 'drive',
      time: now,
      type: 'sine',
      freq: 128,
      freqEnd: 24,
      dur: 1.85,
      gain: 0.48,
      attack: 0.004
    });

    // 2. Uderzenie przemysłowe (low-mid punch + szeroki ciemny crash)
    playTone({
      bus: 'drive',
      time: now,
      type: 'square',
      freq: 210,
      freqEnd: 46,
      dur: 0.24,
      gain: 0.26,
      attack: 0.002,
      filterType: 'lowpass',
      filterFreq: 1400,
      filterEnd: 180
    });
    playNoiseBurst({
      bus: 'drive',
      time: now,
      dur: 1.15,
      freq: 2900,
      freqEnd: 240,
      filterType: 'lowpass',
      q: 1.4,
      gain: 0.26,
      sendDelay: true
    });

    // 3. Kinowy Cyberpunk BRAAAM (mroczny akord D-moll / Power Stack — ZERO F#!)
    const braaamFilter = c.createBiquadFilter();
    braaamFilter.type = 'lowpass';
    braaamFilter.Q.value = 3.6;
    braaamFilter.frequency.setValueAtTime(220, now);
    braaamFilter.frequency.exponentialRampToValueAtTime(3400, now + 0.075);
    braaamFilter.frequency.exponentialRampToValueAtTime(340, now + 1.85);

    const braaamGain = c.createGain();
    braaamGain.gain.setValueAtTime(0.0001, now);
    braaamGain.gain.linearRampToValueAtTime(0.32, now + 0.035);
    braaamGain.gain.setValueAtTime(0.28, now + 0.35);
    braaamGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.95);

    braaamFilter.connect(braaamGain);
    braaamGain.connect(driveNode);
    if (delayNode) braaamGain.connect(delayNode);

    const brassVoices = [
      { freq: 36.71,  detune: 0,   type: 'sawtooth', amp: 0.9 },  // D1
      { freq: 73.42,  detune: -9,  type: 'sawtooth', amp: 1.0 },  // D2 L
      { freq: 73.42,  detune: 9,   type: 'sawtooth', amp: 1.0 },  // D2 R
      { freq: 110.00, detune: -6,  type: 'sawtooth', amp: 0.85 }, // A2 L
      { freq: 110.00, detune: 7,   type: 'sawtooth', amp: 0.85 }, // A2 R
      { freq: 146.83, detune: 3,   type: 'sawtooth', amp: 0.72 }, // D3
      { freq: 174.61, detune: -4,  type: 'sawtooth', amp: 0.42 }  // F3 (ciemna tercja molowa)
    ];

    brassVoices.forEach((v) => {
      const osc = c.createOscillator();
      const vg = c.createGain();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq * 0.985, now);
      osc.frequency.exponentialRampToValueAtTime(v.freq, now + 0.09);
      osc.detune.setValueAtTime(v.detune, now);
      vg.gain.value = v.amp / brassVoices.length;

      osc.connect(vg);
      vg.connect(braaamFilter);
      osc.start(now);
      osc.stop(now + 2.05);
    });

    // 4. Niski, szeroki pogłos „system online” (bez dzwonków)
    playTone({
      bus: 'music',
      time: now + 0.14,
      type: 'triangle',
      freq: 293.66, // D4
      dur: 1.35,
      gain: 0.075,
      attack: 0.06,
      filterType: 'lowpass',
      filterFreq: 1400,
      filterEnd: 320,
      sendDelay: true
    });
  }

  // =========================================================================
  // 6. DYSKRETNE, TAKTYCZNE MIKRO-DŹWIĘKI INTERFEJSU W EDYTORZE (UI SFX)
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
        playTone({ time: now, type: 'triangle', freq: 290, freqEnd: 440, dur: 0.06, gain: 0.08, filterFreq: 1600 });
        break;
      case 'delete':
        playTone({ time: now, type: 'sawtooth', freq: 220, freqEnd: 95, dur: 0.075, gain: 0.075, filterFreq: 950 });
        break;
      case 'toggle':
        playTone({ time: now, type: 'triangle', freq: 380, freqEnd: 240, dur: 0.04, gain: 0.065 });
        break;
      case 'move':
        playTone({ time: now, type: 'triangle', freq: 260, freqEnd: 340, dur: 0.038, gain: 0.055 });
        break;
      case 'success':
        // Ciemne, pewne potwierdzenie (D3 -> A3 -> D4)
        playTone({ bus: 'drive', time: now, type: 'sawtooth', freq: 146.83, dur: 0.09, gain: 0.08, filterFreq: 1100 });
        playTone({ bus: 'drive', time: now + 0.065, type: 'sawtooth', freq: 293.66, dur: 0.16, gain: 0.09, filterFreq: 1450, filterEnd: 420 });
        break;
      case 'usb':
        playUsbPlug();
        break;
      case 'error':
        playTone({ bus: 'drive', time: now, type: 'sawtooth', freq: 155, freqEnd: 108, dur: 0.14, gain: 0.11, filterFreq: 850 });
        break;
      case 'hover':
        playNoiseBurst({ time: now, dur: 0.014, freq: 2400, filterType: 'bandpass', q: 2.5, gain: 0.025 });
        break;
      case 'click':
      default:
        playDpadClick();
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
