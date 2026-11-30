const STORAGE_KEY = 'simulated-days-music-v1';

const NOTE_OFFSETS = Object.freeze({
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
});

export function noteToMidi(note) {
  if (typeof note !== 'string') return null;
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(note.trim());
  if (!match) return null;
  const [, letter, accidental, octaveStr] = match;
  let semi = NOTE_OFFSETS[letter];
  if (accidental === '#') semi += 1;
  else if (accidental === 'b') semi -= 1;
  return (Number(octaveStr) + 1) * 12 + semi;
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function noteToFreq(note) {
  const midi = noteToMidi(note);
  return midi === null ? null : midiToFreq(midi);
}

/**
 * Three original, warm, cheerful 16-bar pieces tailored for Violet Lane.
 * Each bar uses eighth-note steps (8 steps for 4/4, 6 steps for 3/4 waltz).
 */
export const TRACKS = Object.freeze([
  Object.freeze({
    id: 'morning-breeze',
    title: '紫蓝巷的晨风',
    subtitle: '晴朗轻快的木琴与电钢散步曲',
    bpm: 104,
    stepsPerBar: 8,
    swing: 0.08,
    groove: 'stroll',
    bars: Object.freeze([
      { chord: ['F3', 'A3', 'C4', 'E4'], bass: ['F2', 'C3'], melody: ['A4', null, 'C5', 'D5', 'C5', null, 'A4', 'G4'] },
      { chord: ['D3', 'F3', 'A3', 'C4'], bass: ['D2', 'A2'], melody: ['F4', null, 'A4', 'C5', 'A4', null, null, null] },
      { chord: ['G3', 'Bb3', 'D4', 'F4'], bass: ['G2', 'D3'], melody: ['Bb4', null, 'A4', 'G4', 'A4', null, 'Bb4', 'C5'] },
      { chord: ['G3', 'Bb3', 'D4', 'E4'], bass: ['C2', 'G2'], melody: ['D5', null, 'C5', null, 'G4', null, 'A4', 'C5'] },
      { chord: ['F3', 'A3', 'C4', 'E4'], bass: ['F2', 'C3'], melody: ['E5', null, 'D5', 'C5', 'A4', null, 'C5', 'D5'] },
      { chord: ['A3', 'C4', 'E4', 'G4'], bass: ['A2', 'E3'], melody: ['E5', null, 'C5', null, 'A4', null, 'G4', 'A4'] },
      { chord: ['Bb3', 'D4', 'F4', 'A4'], bass: ['Bb2', 'F3'], melody: ['D5', null, 'C5', 'Bb4', 'A4', null, 'G4', 'F4'] },
      { chord: ['G3', 'Bb3', 'C4', 'F4'], bass: ['C2', 'G2'], melody: ['G4', null, 'A4', 'Bb4', 'C5', null, null, null] },
      { chord: ['Bb3', 'D4', 'F4', 'A4'], bass: ['Bb2', 'F3'], melody: ['F5', null, 'E5', 'D5', 'C5', null, 'D5', null] },
      { chord: ['A3', 'C4', 'E4', 'G4'], bass: ['A2', 'E3'], melody: ['E5', null, 'D5', 'C5', 'A4', null, 'C5', null] },
      { chord: ['G3', 'Bb3', 'D4', 'F4'], bass: ['G2', 'D3'], melody: ['D5', null, 'C5', 'Bb4', 'A4', null, 'Bb4', 'C5'] },
      { chord: ['F3', 'A3', 'C4', 'E4'], bass: ['F2', 'C3'], melody: ['A4', null, 'C5', null, 'F5', null, 'E5', 'D5'] },
      { chord: ['Bb3', 'D4', 'F4', 'A4'], bass: ['Bb2', 'F3'], melody: ['D5', null, 'F5', 'D5', 'C5', null, 'Bb4', 'A4'] },
      { chord: ['G3', 'Bb3', 'D4', 'E4'], bass: ['C2', 'G2'], melody: ['G4', null, 'A4', 'C5', 'D5', null, 'E5', null] },
      { chord: ['A3', 'C4', 'E4', 'G4'], bass: ['A2', 'D2'], melody: ['C5', null, 'A4', 'G4', 'F4', null, 'A4', 'C5'] },
      { chord: ['G3', 'Bb3', 'D4', 'E4'], bass: ['G2', 'C2'], melody: ['G4', null, 'A4', null, 'G4', null, null, null] },
    ]),
  }),
  Object.freeze({
    id: 'corner-cafe',
    title: '街角阳光咖啡',
    subtitle: '带点波萨诺瓦律动的明快午后小调',
    bpm: 110,
    stepsPerBar: 8,
    swing: 0.05,
    groove: 'bossa',
    bars: Object.freeze([
      { chord: ['C3', 'E3', 'G3', 'B3'], bass: ['C2', 'G2'], melody: ['E5', null, 'G5', 'E5', 'D5', null, 'C5', null] },
      { chord: ['A3', 'C4', 'E4', 'G4'], bass: ['A2', 'E3'], melody: ['C5', null, 'E5', 'D5', 'C5', null, 'A4', null] },
      { chord: ['D3', 'F3', 'A3', 'C4'], bass: ['D2', 'A2'], melody: ['A4', null, 'C5', 'D5', 'E5', null, 'D5', 'C5'] },
      { chord: ['F3', 'A3', 'B3', 'D4'], bass: ['G2', 'D3'], melody: ['B4', null, 'D5', null, 'G4', null, 'A4', 'B4'] },
      { chord: ['E3', 'G3', 'B3', 'D4'], bass: ['E2', 'B2'], melody: ['D5', null, 'E5', 'G5', 'E5', null, 'D5', null] },
      { chord: ['A3', 'C4', 'E4', 'G4'], bass: ['A2', 'E3'], melody: ['C5', null, 'D5', 'E5', 'C5', null, 'A4', null] },
      { chord: ['F3', 'A3', 'C4', 'E4'], bass: ['F2', 'C3'], melody: ['A4', null, 'C5', 'E5', 'D5', null, 'C5', 'A4'] },
      { chord: ['F3', 'G3', 'C4', 'D4'], bass: ['G2', 'D3'], melody: ['G4', null, 'A4', 'C5', 'D5', null, null, null] },
      { chord: ['F3', 'A3', 'C4', 'E4'], bass: ['F2', 'C3'], melody: ['E5', null, 'F5', 'E5', 'C5', null, 'A4', 'C5'] },
      { chord: ['F3', 'A3', 'B3', 'E4'], bass: ['G2', 'D3'], melody: ['D5', null, 'E5', 'D5', 'B4', null, 'G4', 'B4'] },
      { chord: ['E3', 'G3', 'B3', 'D4'], bass: ['E2', 'B2'], melody: ['D5', null, 'G5', 'E5', 'D5', null, 'B4', null] },
      { chord: ['A3', 'C4', 'E4', 'G4'], bass: ['A2', 'E3'], melody: ['C5', null, 'E5', 'G5', 'E5', null, 'D5', 'C5'] },
      { chord: ['D3', 'F3', 'A3', 'C4'], bass: ['D2', 'A2'], melody: ['A4', null, 'D5', 'C5', 'A4', null, 'C5', 'D5'] },
      { chord: ['F3', 'A3', 'B3', 'D4'], bass: ['G2', 'D3'], melody: ['E5', null, 'D5', 'B4', 'A4', null, 'B4', 'D5'] },
      { chord: ['C3', 'E3', 'G3', 'B3'], bass: ['C2', 'G2'], melody: ['C5', null, 'E5', null, 'G5', null, 'E5', 'D5'] },
      { chord: ['F3', 'A3', 'C4', 'D4'], bass: ['D2', 'G2'], melody: ['C5', null, 'D5', null, 'B4', null, null, null] },
    ]),
  }),
  Object.freeze({
    id: 'warm-waltz',
    title: '暖灯慢晚风',
    subtitle: '轻松摇曳的三拍子八音盒华尔兹',
    bpm: 96,
    stepsPerBar: 6,
    swing: 0,
    groove: 'waltz',
    bars: Object.freeze([
      { chord: ['G3', 'B3', 'D4', 'F#4'], bass: ['G2', 'D3'], melody: ['B4', null, 'D5', null, 'G5', null] },
      { chord: ['E3', 'G3', 'B3', 'D4'], bass: ['E2', 'B2'], melody: ['F#5', null, 'E5', 'D5', 'B4', null] },
      { chord: ['C3', 'E3', 'G3', 'B3'], bass: ['C2', 'G2'], melody: ['E5', null, 'D5', null, 'C5', 'B4'] },
      { chord: ['F#3', 'A3', 'C4', 'E4'], bass: ['D2', 'A2'], melody: ['A4', null, null, null, 'B4', 'C5'] },
      { chord: ['B3', 'D4', 'F#4', 'A4'], bass: ['B2', 'F#3'], melody: ['D5', null, 'F#5', null, 'E5', 'D5'] },
      { chord: ['E3', 'G3', 'B3', 'D4'], bass: ['E2', 'B2'], melody: ['B4', null, 'D5', null, 'G4', null] },
      { chord: ['A3', 'C4', 'E4', 'G4'], bass: ['A2', 'E3'], melody: ['C5', null, 'E5', null, 'D5', 'C5'] },
      { chord: ['G3', 'A3', 'C4', 'D4'], bass: ['D2', 'A2'], melody: ['A4', null, null, null, 'B4', 'D5'] },
      { chord: ['C3', 'E3', 'G3', 'B3'], bass: ['C2', 'G2'], melody: ['E5', null, 'G5', null, 'F#5', 'E5'] },
      { chord: ['F#3', 'A3', 'C4', 'E4'], bass: ['D2', 'A2'], melody: ['D5', null, 'E5', null, 'F#5', null] },
      { chord: ['B3', 'D4', 'F#4', 'A4'], bass: ['B2', 'F#3'], melody: ['F#5', null, 'D5', null, 'B4', 'D5'] },
      { chord: ['E3', 'G3', 'B3', 'D4'], bass: ['E2', 'B2'], melody: ['E5', null, 'D5', null, 'B4', null] },
      { chord: ['A3', 'C4', 'E4', 'G4'], bass: ['A2', 'E3'], melody: ['C5', null, 'B4', 'A4', 'C5', 'E5'] },
      { chord: ['F#3', 'A3', 'C4', 'E4'], bass: ['D2', 'A2'], melody: ['D5', null, 'C5', null, 'A4', null] },
      { chord: ['G3', 'B3', 'D4', 'F#4'], bass: ['G2', 'D3'], melody: ['B4', null, 'D5', null, 'G5', null] },
      { chord: ['G3', 'A3', 'C4', 'D4'], bass: ['D2', 'A2'], melody: ['D5', null, 'A4', null, null, null] },
    ]),
  }),
]);

export function getPeriodTone(period) {
  switch (period) {
    case 'afternoon':
      return { filterHz: 6600, shimmerGain: 0.95, tempoScale: 1.02 };
    case 'dusk':
      return { filterHz: 4600, shimmerGain: 0.85, tempoScale: 0.96 };
    case 'night':
      return { filterHz: 3400, shimmerGain: 0.72, tempoScale: 0.92 };
    case 'morning':
    default:
      return { filterHz: 6200, shimmerGain: 1.0, tempoScale: 1.0 };
  }
}

export function createDefaultMusicPrefs() {
  return { enabled: true, volume: 0.55, trackIndex: 0 };
}

export function loadMusicPrefs(storage) {
  const fallback = createDefaultMusicPrefs();
  if (!storage || typeof storage.getItem !== 'function') return fallback;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const enabled = typeof parsed.enabled === 'boolean' ? parsed.enabled : fallback.enabled;
    const volume = Number.isFinite(parsed.volume)
      ? Math.max(0, Math.min(1, parsed.volume))
      : fallback.volume;
    const trackIndex = Number.isInteger(parsed.trackIndex)
      ? ((parsed.trackIndex % TRACKS.length) + TRACKS.length) % TRACKS.length
      : fallback.trackIndex;
    return { enabled, volume, trackIndex };
  } catch {
    return fallback;
  }
}

export function saveMusicPrefs(storage, prefs) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({
      enabled: Boolean(prefs.enabled),
      volume: Math.max(0, Math.min(1, Number(prefs.volume) || 0)),
      trackIndex: ((Number(prefs.trackIndex) || 0) % TRACKS.length + TRACKS.length) % TRACKS.length,
    }));
    return true;
  } catch {
    return false;
  }
}

function createReverbImpulse(ctx, duration = 1.45, decay = 2.6) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      data[i] = lp * env;
    }
  }
  return buffer;
}

function createNoiseBuffer(ctx, duration = 0.25) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function connectWithPan(ctx, node, destination, panValue = 0) {
  if (typeof ctx.createStereoPanner === 'function' && panValue !== 0) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, panValue));
    node.connect(panner);
    panner.connect(destination);
    return panner;
  }
  node.connect(destination);
  return node;
}

export function createMusicPlayer({ storage = null, onChange = null } = {}) {
  const prefs = loadMusicPrefs(storage);
  let ctx = null;
  let bus = null;
  let isPlaying = false;
  let desiredEnabled = prefs.enabled;
  let volume = prefs.volume;
  let trackIndex = prefs.trackIndex;
  let period = 'morning';
  let timerId = null;
  let stepIndex = 0;
  let cycleCount = 0;
  let nextStepTime = 0;
  let duckLevel = 1;
  const listeners = new Set();
  if (typeof onChange === 'function') listeners.add(onChange);

  function notify() {
    const snapshot = getState();
    for (const listener of listeners) {
      listener(snapshot);
    }
  }

  function persistPrefs() {
    saveMusicPrefs(storage, { enabled: desiredEnabled, volume, trackIndex });
  }

  function getState() {
    return {
      playing: isPlaying,
      enabled: desiredEnabled,
      volume,
      trackIndex,
      track: TRACKS[trackIndex],
      period,
    };
  }

  function ensureAudioGraph() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctx) {
      ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      const toneFilter = ctx.createBiquadFilter();
      toneFilter.type = 'lowpass';
      toneFilter.frequency.value = getPeriodTone(period).filterHz;
      toneFilter.Q.value = 0.6;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.015;
      compressor.release.value = 0.2;

      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.84;

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.24;

      const convolver = ctx.createConvolver();
      convolver.buffer = createReverbImpulse(ctx);

      const mixInput = ctx.createGain();
      mixInput.gain.value = 1;

      const bgmGain = ctx.createGain();
      bgmGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      const sfxInput = ctx.createGain();
      sfxInput.gain.value = 1.2;

      mixInput.connect(dryGain);
      dryGain.connect(toneFilter);

      mixInput.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(toneFilter);

      toneFilter.connect(bgmGain);
      bgmGain.connect(compressor);
      sfxInput.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      const noiseBuffer = createNoiseBuffer(ctx, 0.18);
      bus = { mixInput, bgmGain, sfxInput, masterGain, toneFilter, noiseBuffer };
    }

    return ctx;
  }

  function applyMasterGain(rampSeconds = 0.18) {
    if (!ctx || !bus) return;
    const now = ctx.currentTime;
    const masterTarget = volume <= 0.005 ? 0.0001 : Math.max(0.0001, volume * 0.72);
    const bgmTarget = isPlaying ? Math.max(0.0001, duckLevel * 0.78) : 0.0001;
    const tau = Math.max(0.02, rampSeconds / 3);
    bus.masterGain.gain.cancelScheduledValues(now);
    bus.masterGain.gain.setTargetAtTime(masterTarget, now, tau);
    bus.bgmGain.gain.cancelScheduledValues(now);
    bus.bgmGain.gain.setTargetAtTime(bgmTarget, now, tau);
  }

  function playElectricPianoNote(freq, time, duration, velocity = 0.12, pan = -0.14) {
    if (!ctx || !bus || !freq) return;
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0.0001, time);
    voice.gain.linearRampToValueAtTime(velocity, time + 0.016);
    voice.gain.exponentialRampToValueAtTime(velocity * 0.42, time + Math.min(0.45, duration * 0.6));
    voice.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.18);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3200, freq * 4.8), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.9), time + duration);

    const partials = [
      { mult: 1, type: 'sine', gain: 0.78, detune: -2.5 },
      { mult: 1, type: 'triangle', gain: 0.24, detune: 2.5 },
      { mult: 2, type: 'sine', gain: 0.22, detune: 0 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.mult, time);
      osc.detune.setValueAtTime(p.detune, time);
      g.gain.value = p.gain;
      osc.connect(g);
      g.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.24);
    }

    filter.connect(voice);
    connectWithPan(ctx, voice, bus.mixInput, pan);
  }

  function playKalimbaMelody(freq, time, duration, velocity = 0.16, pan = 0.12) {
    if (!ctx || !bus || !freq) return;
    const tone = getPeriodTone(period);
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0.0001, time);
    voice.gain.linearRampToValueAtTime(velocity * tone.shimmerGain, time + 0.01);
    voice.gain.exponentialRampToValueAtTime(velocity * 0.35 * tone.shimmerGain, time + Math.min(0.28, duration * 0.55));
    voice.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.22);

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(freq, time);
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.85;
    bodyOsc.connect(bodyGain);
    bodyGain.connect(voice);
    bodyOsc.start(time);
    bodyOsc.stop(time + duration + 0.26);

    // Gentle wooden tine overtone ping
    const tineOsc = ctx.createOscillator();
    tineOsc.type = 'triangle';
    tineOsc.frequency.setValueAtTime(freq * 2, time);
    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.28, time);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    tineOsc.connect(tineGain);
    tineGain.connect(voice);
    tineOsc.start(time);
    tineOsc.stop(time + 0.18);

    // Delicate bell sparkle
    const bellOsc = ctx.createOscillator();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(freq * 3, time);
    const bellGain = ctx.createGain();
    bellGain.gain.setValueAtTime(0.06, time);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);
    bellOsc.connect(bellGain);
    bellGain.connect(voice);
    bellOsc.start(time);
    bellOsc.stop(time + 0.11);

    connectWithPan(ctx, voice, bus.mixInput, pan);
  }

  function playAcousticBass(freq, time, duration, velocity = 0.2) {
    if (!ctx || !bus || !freq) return;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.exponentialRampToValueAtTime(190, time + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(velocity * 0.45, time + duration * 0.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.08);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc1.connect(filter);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq, time);
    const g2 = ctx.createGain();
    g2.gain.value = 0.55;
    osc2.connect(g2);
    g2.connect(filter);

    filter.connect(gain);
    gain.connect(bus.mixInput);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.12);
    osc2.stop(time + duration + 0.12);
  }

  function playBrushedShaker(time, accent = false) {
    if (!ctx || !bus || period === 'night') return;
    const src = ctx.createBufferSource();
    src.buffer = bus.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = accent ? 6800 : 5800;
    hp.Q.value = 1.4;

    const gain = ctx.createGain();
    const peak = accent ? 0.022 : 0.012;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + (accent ? 0.065 : 0.045));

    src.connect(hp);
    hp.connect(gain);
    connectWithPan(ctx, gain, bus.mixInput, -0.22);
    src.start(time);
    src.stop(time + 0.08);
  }

  function scheduleChordStrum(chordNotes, time, duration, velocity, spread = 0.018, pan = -0.15) {
    chordNotes.forEach((note, idx) => {
      const freq = noteToFreq(note);
      if (!freq) return;
      playElectricPianoNote(freq, time + idx * spread, duration, velocity * (idx === 0 ? 1.05 : 0.88), pan + idx * 0.04);
    });
  }

  function scheduleStep(time, absoluteStep) {
    const track = TRACKS[trackIndex];
    const barCount = track.bars.length;
    const totalSteps = barCount * track.stepsPerBar;
    const localStep = absoluteStep % totalSteps;
    const barIdx = Math.floor(localStep / track.stepsPerBar);
    const beatStep = localStep % track.stepsPerBar;
    const bar = track.bars[barIdx];
    const tone = getPeriodTone(period);
    const eighthSec = 60 / (track.bpm * tone.tempoScale) / 2;
    const swingOffset = beatStep % 2 === 1 ? eighthSec * track.swing : 0;
    const t = time + swingOffset;

    // 1. Melody
    const melodyNote = bar.melody[beatStep];
    if (melodyNote) {
      let holdSteps = 1;
      for (let i = beatStep + 1; i < track.stepsPerBar && !bar.melody[i]; i += 1) {
        holdSteps += 1;
      }
      const freq = noteToFreq(melodyNote);
      const isStrong = beatStep === 0 || beatStep === 4;
      const vel = isStrong ? 0.175 : 0.14;
      playKalimbaMelody(freq, t, Math.min(1.4, holdSteps * eighthSec * 0.95), vel, 0.14);

      // On even-numbered loops, sprinkle an airy celesta octave echo on select downbeats
      if (cycleCount % 2 === 1 && beatStep === 0 && barIdx % 4 === 0) {
        playKalimbaMelody(freq * 2, t + eighthSec * 0.5, eighthSec * 1.4, 0.042, 0.34);
      }
    }

    // 2. Accompaniment groove (chords, bass, light brushed rhythm)
    if (track.groove === 'waltz') {
      if (beatStep === 0) {
        playAcousticBass(noteToFreq(bar.bass[0]), t, eighthSec * 2.2, 0.21);
      } else if (beatStep === 2) {
        scheduleChordStrum(bar.chord, t, eighthSec * 1.9, 0.072, 0.016, -0.16);
      } else if (beatStep === 4) {
        scheduleChordStrum(bar.chord.slice(1), t, eighthSec * 1.6, 0.052, 0.015, -0.1);
        if (bar.bass[1]) playAcousticBass(noteToFreq(bar.bass[1]), t, eighthSec * 1.5, 0.12);
      }
    } else if (track.groove === 'bossa') {
      if (beatStep === 0) {
        playAcousticBass(noteToFreq(bar.bass[0]), t, eighthSec * 2.4, 0.2);
        scheduleChordStrum(bar.chord, t, eighthSec * 2.1, 0.075, 0.015, -0.18);
      } else if (beatStep === 3) {
        scheduleChordStrum(bar.chord, t, eighthSec * 2.2, 0.062, 0.014, -0.12);
      } else if (beatStep === 4) {
        playAcousticBass(noteToFreq(bar.bass[1] || bar.bass[0]), t, eighthSec * 2.2, 0.17);
      } else if (beatStep === 6) {
        scheduleChordStrum(bar.chord.slice(1), t, eighthSec * 1.3, 0.054, 0.012, -0.14);
      }
      if (beatStep % 2 === 0 || beatStep === 3) {
        playBrushedShaker(t, beatStep === 0 || beatStep === 4);
      }
    } else {
      // Cozy strolling 4/4 groove
      if (beatStep === 0) {
        playAcousticBass(noteToFreq(bar.bass[0]), t, eighthSec * 2.6, 0.2);
        scheduleChordStrum(bar.chord, t, eighthSec * 3.1, 0.076, 0.018, -0.18);
      } else if (beatStep === 4) {
        playAcousticBass(noteToFreq(bar.bass[1] || bar.bass[0]), t, eighthSec * 2.4, 0.165);
        scheduleChordStrum(bar.chord.slice(1), t, eighthSec * 2.2, 0.056, 0.016, -0.12);
      } else if (beatStep === 7) {
        const arpNote = bar.chord[2] || bar.chord[0];
        playElectricPianoNote(noteToFreq(arpNote), t, eighthSec * 1.1, 0.042, -0.05);
      }
      if (beatStep === 2 || beatStep === 6) {
        playBrushedShaker(t, true);
      } else if (beatStep === 0 || beatStep === 4) {
        playBrushedShaker(t, false);
      }
    }
  }

  function schedulerTick() {
    if (!isPlaying || !ctx) return;
    if (ctx.state !== 'running') return;
    const track = TRACKS[trackIndex];
    const tone = getPeriodTone(period);
    const eighthSec = 60 / (track.bpm * tone.tempoScale) / 2;

    // Guard against tab-background catch-up bursts
    if (nextStepTime < ctx.currentTime - 0.35) {
      nextStepTime = ctx.currentTime + 0.05;
    }

    const totalSteps = track.bars.length * track.stepsPerBar;
    while (nextStepTime < ctx.currentTime + 0.18) {
      scheduleStep(nextStepTime, stepIndex);
      stepIndex += 1;
      if (stepIndex >= totalSteps) {
        stepIndex = 0;
        cycleCount += 1;
      }
      nextStepTime += eighthSec;
    }
  }

  function startScheduler() {
    if (timerId !== null) return;
    if (!ctx) return;
    nextStepTime = ctx.currentTime + 0.06;
    timerId = window.setInterval(schedulerTick, 55);
    schedulerTick();
  }

  function stopScheduler() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  async function start({ remember = true } = {}) {
    const audioCtx = ensureAudioGraph();
    if (!audioCtx) return false;
    if (audioCtx.state === 'suspended') {
      try {
        await audioCtx.resume();
      } catch {
        return false;
      }
    }
    if (audioCtx.state !== 'running') return false;
    isPlaying = true;
    if (remember) {
      desiredEnabled = true;
      persistPrefs();
    }
    applyMasterGain(0.28);
    startScheduler();
    notify();
    return true;
  }

  function pause({ remember = true } = {}) {
    isPlaying = false;
    if (remember) {
      desiredEnabled = false;
      persistPrefs();
    }
    stopScheduler();
    applyMasterGain(0.18);
    notify();
    return false;
  }

  async function toggle() {
    if (isPlaying) {
      pause({ remember: true });
      return false;
    }
    return start({ remember: true });
  }

  async function nextTrack() {
    trackIndex = (trackIndex + 1) % TRACKS.length;
    stepIndex = 0;
    cycleCount = 0;
    persistPrefs();
    if (isPlaying && ctx) {
      nextStepTime = ctx.currentTime + 0.08;
      notify();
      return TRACKS[trackIndex];
    }
    notify();
    return TRACKS[trackIndex];
  }

  function setVolume(nextVol) {
    volume = Math.max(0, Math.min(1, Number(nextVol)));
    persistPrefs();
    applyMasterGain(0.08);
    notify();
  }

  function setPeriod(nextPeriod) {
    if (!nextPeriod || nextPeriod === period) return;
    period = nextPeriod;
    if (ctx && bus) {
      const tone = getPeriodTone(period);
      bus.toneFilter.frequency.setTargetAtTime(tone.filterHz, ctx.currentTime, 0.8);
    }
  }

  function setDucking(activeOrLevel) {
    let nextLevel = 1;
    if (typeof activeOrLevel === 'number') {
      nextLevel = Math.max(0.1, Math.min(1, activeOrLevel));
    } else if (activeOrLevel) {
      nextLevel = 0.58;
    }
    if (Math.abs(nextLevel - duckLevel) < 0.001) return;
    duckLevel = nextLevel;
    if (ctx && bus && isPlaying) {
      bus.bgmGain.gain.setTargetAtTime(Math.max(0.0001, duckLevel * 0.78), ctx.currentTime, 0.08);
    }
  }

  async function unlockAudio() {
    const audioCtx = ensureAudioGraph();
    if (!audioCtx || !bus) return null;
    if (audioCtx.state === 'suspended') {
      try {
        await audioCtx.resume();
      } catch {
        return null;
      }
    }
    if (audioCtx.state !== 'running') return null;
    applyMasterGain(0.06);
    return { ctx: audioCtx, destination: bus.sfxInput };
  }

  function getAudioNodes() {
    if (!ctx || !bus) return null;
    return { ctx, destination: bus.sfxInput };
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function playCue(kind) {
    if (!isPlaying || !ctx || !bus || ctx.state !== 'running' || volume <= 0.01) return;
    const now = ctx.currentTime + 0.01;
    if (kind === 'select') {
      playKalimbaMelody(noteToFreq('G5'), now, 0.14, 0.09, 0.05);
    } else if (kind === 'wave') {
      playKalimbaMelody(noteToFreq('C5'), now, 0.18, 0.12, 0.05);
      playKalimbaMelody(noteToFreq('E5'), now + 0.09, 0.24, 0.13, 0.12);
    } else if (kind === 'place') {
      playAcousticBass(noteToFreq('C3'), now, 0.12, 0.14);
      playKalimbaMelody(noteToFreq('A4'), now + 0.03, 0.2, 0.1, 0);
    } else if (kind === 'action') {
      ['F5', 'A5', 'C6'].forEach((n, idx) => {
        playKalimbaMelody(noteToFreq(n), now + idx * 0.08, 0.34, 0.11, -0.08 + idx * 0.08);
      });
    } else if (kind === 'reward') {
      ['C5', 'E5', 'G5', 'C6'].forEach((n, idx) => {
        playKalimbaMelody(noteToFreq(n), now + idx * 0.07, 0.38, 0.12, -0.12 + idx * 0.08);
      });
    } else if (kind === 'oops') {
      playElectricPianoNote(noteToFreq('D4'), now, 0.12, 0.09, 0);
      playElectricPianoNote(noteToFreq('C4'), now + 0.1, 0.16, 0.08, 0);
    }
  }

  function bindAutoStart(root = typeof window !== 'undefined' ? window : null) {
    if (!root || typeof root.addEventListener !== 'function') return () => {};
    let done = false;
    const cleanup = () => {
      if (done) return;
      done = true;
      root.removeEventListener('pointerdown', onFirstGesture, true);
      root.removeEventListener('keydown', onFirstGesture, true);
    };
    const onFirstGesture = event => {
      if (!desiredEnabled || isPlaying) {
        cleanup();
        return;
      }
      if (event.target && typeof event.target.closest === 'function' && event.target.closest('.music-control')) {
        return;
      }
      start({ remember: false })
        .then(started => {
          if (started || !desiredEnabled) cleanup();
        })
        .catch(() => {});
    };
    if (desiredEnabled) {
      root.addEventListener('pointerdown', onFirstGesture, { capture: true });
      root.addEventListener('keydown', onFirstGesture, { capture: true });
    }
    return cleanup;
  }

  return {
    getState,
    start,
    pause,
    toggle,
    nextTrack,
    setVolume,
    setPeriod,
    setDucking,
    unlockAudio,
    getAudioNodes,
    subscribe,
    playCue,
    bindAutoStart,
  };
}
