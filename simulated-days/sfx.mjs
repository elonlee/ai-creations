export const ACTIVITY_SFX_META = Object.freeze({
  shower: Object.freeze({ label: '淋浴水声', duckMusic: true }),
  read: Object.freeze({ label: '翻书声', duckMusic: true }),
  paint: Object.freeze({ label: '画画写字沙沙声', duckMusic: true }),
  cook: Object.freeze({ label: '做饭煎炒与炖煮声', duckMusic: true }),
  rest: Object.freeze({ label: '轻柔睡觉呼噜声', duckMusic: true }),
  tea: Object.freeze({ label: '倒茶与轻啜声', duckMusic: true }),
  eat: Object.freeze({ label: '餐具轻碰与咀嚼声', duckMusic: true }),
  walk: Object.freeze({ label: '木地板轻脚步声', duckMusic: false }),
});

const VOWEL_FORMANTS = Object.freeze([
  Object.freeze({ f1: 720, f2: 1240 }), // ah
  Object.freeze({ f1: 540, f2: 1860 }), // eh
  Object.freeze({ f1: 480, f2: 960 }),  // oh
  Object.freeze({ f1: 380, f2: 2200 }), // ee
  Object.freeze({ f1: 420, f2: 1120 }), // oo
]);

export const NEIGHBOR_VOICES = Object.freeze({
  nora: Object.freeze({
    baseHz: 335,
    ratios: [1.0, 1.15, 1.07, 1.24, 1.12, 0.98, 1.2],
    vowels: [0, 1, 3, 2, 0, 1, 3],
    stepMs: 105,
    formantScale: 1.08,
  }),
  jun: Object.freeze({
    baseHz: 196,
    ratios: [1.0, 1.08, 0.96, 1.12, 1.04, 0.92, 1.05],
    vowels: [2, 0, 4, 1, 2, 0, 1],
    stepMs: 118,
    formantScale: 0.88,
  }),
  ellis: Object.freeze({
    baseHz: 242,
    ratios: [1.0, 1.12, 1.19, 1.04, 1.16, 1.08, 1.0],
    vowels: [0, 2, 1, 0, 3, 2, 0],
    stepMs: 112,
    formantScale: 0.96,
  }),
  miri: Object.freeze({
    baseHz: 388,
    ratios: [1.0, 1.16, 1.26, 1.12, 1.28],
    vowels: [3, 0, 1, 2, 3],
    stepMs: 98,
    formantScale: 1.14,
  }),
});

export function normalizeActivityKey(activity) {
  if (!activity || typeof activity !== 'string') return null;
  if (activity === 'sleep') return 'rest';
  return Object.hasOwn(ACTIVITY_SFX_META, activity) ? activity : null;
}

function createNoiseBuffers(ctx) {
  const sampleRate = ctx.sampleRate;
  const whiteLen = Math.max(1, Math.floor(sampleRate * 2.5));
  const whiteBuffer = ctx.createBuffer(1, whiteLen, sampleRate);
  const whiteData = whiteBuffer.getChannelData(0);
  for (let i = 0; i < whiteLen; i += 1) {
    whiteData[i] = Math.random() * 2 - 1;
  }

  const pinkLen = Math.max(1, Math.floor(sampleRate * 3.0));
  const pinkBuffer = ctx.createBuffer(1, pinkLen, sampleRate);
  const pinkData = pinkBuffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < pinkLen; i += 1) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    pinkData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }

  return { whiteBuffer, pinkBuffer };
}

function connectPan(ctx, node, destination, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    node.connect(panner);
    panner.connect(destination);
    return panner;
  }
  node.connect(destination);
  return node;
}

export function createActivitySfx(musicPlayer) {
  let currentActivity = null;
  let runningActivity = null;
  let sessionId = 0;
  let timers = [];
  let continuousCleanup = null;
  let cachedCtx = null;
  let buffers = null;
  let walkSide = -1;
  let chat = null;

  function getReadyAudio() {
    if (!musicPlayer) return null;
    const st = musicPlayer.getState();
    if (st.volume <= 0.005) return null;
    const nodes = musicPlayer.getAudioNodes?.();
    if (!nodes || !nodes.ctx || !nodes.destination || nodes.ctx.state !== 'running') return null;
    if (cachedCtx !== nodes.ctx || !buffers) {
      cachedCtx = nodes.ctx;
      buffers = createNoiseBuffers(nodes.ctx);
    }
    return { ctx: nodes.ctx, destination: nodes.destination, buffers };
  }

  function clearTimers() {
    if (typeof window === 'undefined') {
      timers = [];
      return;
    }
    for (const id of timers) window.clearTimeout(id);
    timers = [];
  }

  function scheduleTimeout(fn, ms) {
    if (typeof window === 'undefined') return;
    const expectedSession = sessionId;
    const id = window.setTimeout(() => {
      timers = timers.filter(item => item !== id);
      if (sessionId !== expectedSession) return;
      fn();
    }, ms);
    timers.push(id);
  }

  function stopRunning() {
    sessionId += 1;
    clearTimers();
    if (continuousCleanup) {
      const fn = continuousCleanup;
      continuousCleanup = null;
      fn();
    }
    runningActivity = null;
  }

  function playWaterDroplet(audio, pan = 0, gainPeak = 0.048) {
    const { ctx, destination } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const startHz = 660 + Math.random() * 520;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(startHz * (1.35 + Math.random() * 0.25), now + 0.045);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.058);

    osc.connect(g);
    connectPan(ctx, g, destination, pan);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  function startShower(audio) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.46, now + 0.24);
    connectPan(ctx, bus, destination, -0.12);

    // Warm shower body stream
    const bodySrc = ctx.createBufferSource();
    bodySrc.buffer = bufs.pinkBuffer;
    bodySrc.loop = true;
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'bandpass';
    bodyFilter.frequency.value = 1480;
    bodyFilter.Q.value = 0.62;
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.56;
    bodySrc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(bus);

    // Fine water spray shimmer
    const spraySrc = ctx.createBufferSource();
    spraySrc.buffer = bufs.whiteBuffer;
    spraySrc.loop = true;
    const sprayHp = ctx.createBiquadFilter();
    sprayHp.type = 'highpass';
    sprayHp.frequency.value = 3000;
    const sprayLp = ctx.createBiquadFilter();
    sprayLp.type = 'lowpass';
    sprayLp.frequency.value = 7200;
    const sprayGain = ctx.createGain();
    sprayGain.gain.value = 0.14;
    spraySrc.connect(sprayHp);
    sprayHp.connect(sprayLp);
    sprayLp.connect(sprayGain);
    sprayGain.connect(bus);

    bodySrc.start(now);
    spraySrc.start(now);

    continuousCleanup = () => {
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
      bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          try {
            bodySrc.stop();
            spraySrc.stop();
            bus.disconnect();
          } catch {}
        }, 260);
      }
    };

    const tickDrop = () => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'shower') return;
      playWaterDroplet(live, -0.25 + Math.random() * 0.3, 0.036 + Math.random() * 0.025);
      scheduleTimeout(tickDrop, 130 + Math.random() * 160);
    };
    scheduleTimeout(tickDrop, 110);
  }

  function playPageTurn(audio) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;
    const dur = 0.19 + Math.random() * 0.05;

    // 1. Crisp paper rustle arc
    const src = ctx.createBufferSource();
    src.buffer = bufs.whiteBuffer;
    const offset = Math.random() * Math.max(0.1, bufs.whiteBuffer.duration - 0.4);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.25;
    bp.frequency.setValueAtTime(1950 + Math.random() * 350, now);
    bp.frequency.exponentialRampToValueAtTime(4300 + Math.random() * 500, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(1450, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.025);
    g.gain.linearRampToValueAtTime(0.24, now + dur * 0.48);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.03);

    src.connect(bp);
    bp.connect(g);
    connectPan(ctx, g, destination, 0.16);
    src.start(now, offset, dur + 0.05);

    // 2. Soft paper settle tap on the page stack
    const tapTime = now + dur * 0.82;
    const tapSrc = ctx.createBufferSource();
    tapSrc.buffer = bufs.pinkBuffer;
    const tapLp = ctx.createBiquadFilter();
    tapLp.type = 'lowpass';
    tapLp.frequency.value = 920;
    const tapGain = ctx.createGain();
    tapGain.gain.setValueAtTime(0.0001, tapTime);
    tapGain.gain.linearRampToValueAtTime(0.15, tapTime + 0.01);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, tapTime + 0.055);
    tapSrc.connect(tapLp);
    tapLp.connect(tapGain);
    connectPan(ctx, tapGain, destination, 0.14);
    tapSrc.start(tapTime, Math.random() * 1.5, 0.07);
  }

  function startRead() {
    const tickPage = () => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'read') return;
      playPageTurn(live);
      scheduleTimeout(tickPage, 820 + Math.random() * 320);
    };
    scheduleTimeout(tickPage, 140);
  }

  function playSketchStroke(audio, upward = true) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;
    const dur = 0.13 + Math.random() * 0.09;

    const src = ctx.createBufferSource();
    src.buffer = bufs.whiteBuffer;
    const offset = Math.random() * Math.max(0.1, bufs.whiteBuffer.duration - 0.35);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.3;
    const startHz = upward ? 2750 + Math.random() * 400 : 4150 + Math.random() * 400;
    const endHz = upward ? 4300 + Math.random() * 400 : 2550 + Math.random() * 350;
    bp.frequency.setValueAtTime(startHz, now);
    bp.frequency.exponentialRampToValueAtTime(endHz, now + dur);

    // Subtle paper grain modulation for pencil/brush texture ("沙沙")
    const grainGain = ctx.createGain();
    grainGain.gain.value = 0.78;
    const grainLfo = ctx.createOscillator();
    const grainDepth = ctx.createGain();
    grainLfo.type = 'sine';
    grainLfo.frequency.value = 46 + Math.random() * 22;
    grainDepth.gain.value = 0.22;
    grainLfo.connect(grainDepth);
    grainDepth.connect(grainGain.gain);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.22, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.15, now + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.02);

    src.connect(bp);
    bp.connect(grainGain);
    grainGain.connect(env);
    connectPan(ctx, env, destination, 0.12);

    grainLfo.start(now);
    src.start(now, offset, dur + 0.04);
    grainLfo.stop(now + dur + 0.04);
  }

  function startPaint() {
    let strokeCount = 0;
    const tickStroke = () => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'paint') return;
      playSketchStroke(live, strokeCount % 2 === 0);
      strokeCount += 1;
      const pauseBetweenClusters = strokeCount % 3 === 0 ? 340 + Math.random() * 180 : 185 + Math.random() * 95;
      scheduleTimeout(tickStroke, pauseBetweenClusters);
    };
    scheduleTimeout(tickStroke, 100);
  }

  function playCookDetail(audio, withClink = false) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;

    // Simmering stew bubble pop
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const baseHz = 230 + Math.random() * 140;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 2.1, now + 0.048);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(g);
    connectPan(ctx, g, destination, -0.16);
    osc.start(now);
    osc.stop(now + 0.07);

    if (withClink) {
      // Gentle wooden spoon stir + warm pot-lid clink
      const stirTime = now + 0.05;
      const scrapeSrc = ctx.createBufferSource();
      scrapeSrc.buffer = bufs.pinkBuffer;
      const scrapeBp = ctx.createBiquadFilter();
      scrapeBp.type = 'bandpass';
      scrapeBp.frequency.value = 1150;
      scrapeBp.Q.value = 1.6;
      const scrapeGain = ctx.createGain();
      scrapeGain.gain.setValueAtTime(0.0001, stirTime);
      scrapeGain.gain.linearRampToValueAtTime(0.11, stirTime + 0.025);
      scrapeGain.gain.exponentialRampToValueAtTime(0.0001, stirTime + 0.11);
      scrapeSrc.connect(scrapeBp);
      scrapeBp.connect(scrapeGain);
      connectPan(ctx, scrapeGain, destination, -0.18);
      scrapeSrc.start(stirTime, Math.random() * 1.4, 0.13);

      const clinkTime = now + 0.12;
      for (const [freq, weight] of [[710, 0.058], [1460, 0.034]]) {
        const cOsc = ctx.createOscillator();
        const cGain = ctx.createGain();
        cOsc.type = 'triangle';
        cOsc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 28, clinkTime);
        cGain.gain.setValueAtTime(0.0001, clinkTime);
        cGain.gain.linearRampToValueAtTime(weight, clinkTime + 0.005);
        cGain.gain.exponentialRampToValueAtTime(0.0001, clinkTime + 0.12);
        cOsc.connect(cGain);
        connectPan(ctx, cGain, destination, -0.14);
        cOsc.start(clinkTime);
        cOsc.stop(clinkTime + 0.14);
      }
    }
  }

  function startCook(audio) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;

    // Gentle pan sizzle bed
    const sizzleBus = ctx.createGain();
    sizzleBus.gain.setValueAtTime(0.0001, now);
    sizzleBus.gain.linearRampToValueAtTime(0.24, now + 0.22);
    connectPan(ctx, sizzleBus, destination, -0.16);

    const sizzleSrc = ctx.createBufferSource();
    sizzleSrc.buffer = bufs.whiteBuffer;
    sizzleSrc.loop = true;
    const sizzleBp = ctx.createBiquadFilter();
    sizzleBp.type = 'bandpass';
    sizzleBp.frequency.value = 4600;
    sizzleBp.Q.value = 0.85;
    sizzleSrc.connect(sizzleBp);
    sizzleBp.connect(sizzleBus);
    sizzleSrc.start(now);

    continuousCleanup = () => {
      const t = ctx.currentTime;
      sizzleBus.gain.cancelScheduledValues(t);
      sizzleBus.gain.setValueAtTime(Math.max(0.0001, sizzleBus.gain.value), t);
      sizzleBus.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          try {
            sizzleSrc.stop();
            sizzleBus.disconnect();
          } catch {}
        }, 240);
      }
    };

    let beat = 0;
    const tickCook = () => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'cook') return;
      playCookDetail(live, beat % 2 === 0);
      beat += 1;
      scheduleTimeout(tickCook, 360 + Math.random() * 210);
    };
    scheduleTimeout(tickCook, 120);
  }

  function playSleepSnore(audio) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;

    // 1. Cozy soft inhale + fluttery purr-snore ("呼噜…")
    const inhaleDur = 0.54;
    const toneOsc = ctx.createOscillator();
    toneOsc.type = 'sawtooth';
    toneOsc.frequency.setValueAtTime(124, now);
    toneOsc.frequency.linearRampToValueAtTime(148, now + inhaleDur * 0.62);
    toneOsc.frequency.linearRampToValueAtTime(132, now + inhaleDur);

    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(340, now);
    warmFilter.frequency.linearRampToValueAtTime(470, now + inhaleDur * 0.55);
    warmFilter.frequency.linearRampToValueAtTime(310, now + inhaleDur);
    warmFilter.Q.value = 2.0;

    // Gentle 23Hz flutter gives the cozy soft snore vibration
    const flutterGain = ctx.createGain();
    flutterGain.gain.value = 0.62;
    const flutterLfo = ctx.createOscillator();
    const flutterDepth = ctx.createGain();
    flutterLfo.type = 'sine';
    flutterLfo.frequency.value = 23;
    flutterDepth.gain.value = 0.36;
    flutterLfo.connect(flutterDepth);
    flutterDepth.connect(flutterGain.gain);

    const snoreEnv = ctx.createGain();
    snoreEnv.gain.setValueAtTime(0.0001, now);
    snoreEnv.gain.linearRampToValueAtTime(0.115, now + 0.14);
    snoreEnv.gain.linearRampToValueAtTime(0.10, now + inhaleDur * 0.72);
    snoreEnv.gain.exponentialRampToValueAtTime(0.0001, now + inhaleDur);

    toneOsc.connect(warmFilter);
    warmFilter.connect(flutterGain);
    flutterGain.connect(snoreEnv);
    connectPan(ctx, snoreEnv, destination, 0.14);

    toneOsc.start(now);
    flutterLfo.start(now);
    toneOsc.stop(now + inhaleDur + 0.04);
    flutterLfo.stop(now + inhaleDur + 0.04);

    // Soft nasal breath layer with inhale
    const breathIn = ctx.createBufferSource();
    breathIn.buffer = bufs.pinkBuffer;
    const inBp = ctx.createBiquadFilter();
    inBp.type = 'bandpass';
    inBp.frequency.value = 620;
    inBp.Q.value = 1.4;
    const inGain = ctx.createGain();
    inGain.gain.setValueAtTime(0.0001, now);
    inGain.gain.linearRampToValueAtTime(0.085, now + 0.16);
    inGain.gain.exponentialRampToValueAtTime(0.0001, now + inhaleDur);
    breathIn.connect(inBp);
    inBp.connect(inGain);
    connectPan(ctx, inGain, destination, 0.14);
    breathIn.start(now, Math.random() * 1.2, inhaleDur + 0.05);

    // 2. Soft relaxed exhale sigh ("呼——")
    const exhaleStart = now + 0.62;
    const exhaleDur = 0.54;
    const breathOut = ctx.createBufferSource();
    breathOut.buffer = bufs.pinkBuffer;
    const outBp = ctx.createBiquadFilter();
    outBp.type = 'bandpass';
    outBp.frequency.setValueAtTime(560, exhaleStart);
    outBp.frequency.exponentialRampToValueAtTime(340, exhaleStart + exhaleDur);
    outBp.Q.value = 1.6;
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, exhaleStart);
    outGain.gain.linearRampToValueAtTime(0.11, exhaleStart + 0.12);
    outGain.gain.exponentialRampToValueAtTime(0.0001, exhaleStart + exhaleDur);
    breathOut.connect(outBp);
    outBp.connect(outGain);
    connectPan(ctx, outGain, destination, 0.14);
    breathOut.start(exhaleStart, Math.random() * 1.2, exhaleDur + 0.06);
  }

  function startRest() {
    const tickSnore = () => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'rest') return;
      playSleepSnore(live);
      scheduleTimeout(tickSnore, 1360);
    };
    scheduleTimeout(tickSnore, 160);
  }

  function playPorcelainClink(audio, baseHz = 2120, pan = -0.06) {
    const { ctx, destination } = audio;
    const now = ctx.currentTime;
    for (const [freq, weight] of [[baseHz, 0.068], [baseHz * 1.68, 0.036]]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(weight, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(g);
      connectPan(ctx, g, destination, pan);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }

  function startTea(audio) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;
    const pourDur = 1.25;

    // 1. Pouring hot tea with rising teacup pitch resonance
    const pourSrc = ctx.createBufferSource();
    pourSrc.buffer = bufs.pinkBuffer;
    pourSrc.loop = true;

    const pourBp = ctx.createBiquadFilter();
    pourBp.type = 'bandpass';
    pourBp.Q.value = 2.6;
    pourBp.frequency.setValueAtTime(840, now);
    pourBp.frequency.exponentialRampToValueAtTime(2150, now + pourDur);

    const pourGain = ctx.createGain();
    pourGain.gain.setValueAtTime(0.0001, now);
    pourGain.gain.linearRampToValueAtTime(0.28, now + 0.14);
    pourGain.gain.setValueAtTime(0.26, now + pourDur - 0.16);
    pourGain.gain.exponentialRampToValueAtTime(0.0001, now + pourDur);

    pourSrc.connect(pourBp);
    pourBp.connect(pourGain);
    connectPan(ctx, pourGain, destination, -0.08);
    pourSrc.start(now);
    pourSrc.stop(now + pourDur + 0.05);

    continuousCleanup = () => {
      try {
        const t = ctx.currentTime;
        pourGain.gain.cancelScheduledValues(t);
        pourGain.gain.setValueAtTime(Math.max(0.0001, pourGain.gain.value), t);
        pourGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
        pourSrc.stop(t + 0.12);
      } catch {}
    };

    // Rapid bubbly liquid droplets while pouring
    let dropStep = 0;
    const tickPourDrop = () => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'tea' || dropStep >= 9) return;
      const pitchShift = 0.045 + dropStep * 0.004;
      playWaterDroplet(live, -0.08, pitchShift);
      dropStep += 1;
      scheduleTimeout(tickPourDrop, 105 + Math.random() * 45);
    };
    scheduleTimeout(tickPourDrop, 70);

    // 2. Porcelain cup clink on saucer
    scheduleTimeout(() => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'tea') return;
      playPorcelainClink(live, 2180, -0.05);
    }, 1480);

    // 3. Gentle warm sip
    scheduleTimeout(() => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'tea') return;
      const { ctx: c, destination: dst, buffers: b } = live;
      const t = c.currentTime;
      const sipSrc = c.createBufferSource();
      sipSrc.buffer = b.pinkBuffer;
      const sipBp = c.createBiquadFilter();
      sipBp.type = 'bandpass';
      sipBp.frequency.setValueAtTime(920, t);
      sipBp.frequency.exponentialRampToValueAtTime(1950, t + 0.18);
      sipBp.Q.value = 1.9;
      const sipGain = c.createGain();
      sipGain.gain.setValueAtTime(0.0001, t);
      sipGain.gain.linearRampToValueAtTime(0.14, t + 0.04);
      sipGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      sipSrc.connect(sipBp);
      sipBp.connect(sipGain);
      connectPan(c, sipGain, dst, -0.04);
      sipSrc.start(t, Math.random() * 1.2, 0.25);
    }, 1980);
  }

  function playEatBite(audio, withUtensil = false) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;

    if (withUtensil) {
      playPorcelainClink(audio, 1740 + Math.random() * 140, -0.1);
    }

    // Two cozy crisp munch bursts
    for (let i = 0; i < 2; i += 1) {
      const t = now + (withUtensil ? 0.14 : 0) + i * 0.135;
      const src = ctx.createBufferSource();
      src.buffer = bufs.whiteBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650 + i * 320 + Math.random() * 200;
      bp.Q.value = 1.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);
      src.connect(bp);
      bp.connect(g);
      connectPan(ctx, g, destination, -0.08);
      src.start(t, Math.random() * 1.4, 0.08);
    }
  }

  function startEat() {
    let bite = 0;
    const tickBite = () => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'eat') return;
      playEatBite(live, bite % 2 === 0);
      bite += 1;
      scheduleTimeout(tickBite, 560 + Math.random() * 160);
    };
    scheduleTimeout(tickBite, 110);
  }

  function playFootstep(audio) {
    const { ctx, destination, buffers: bufs } = audio;
    const now = ctx.currentTime;
    walkSide = -walkSide;
    const pan = walkSide * 0.06;

    // Soft oak floor tap
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165 + Math.random() * 22, now);
    osc.frequency.exponentialRampToValueAtTime(76, now + 0.042);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
    osc.connect(g);
    connectPan(ctx, g, destination, pan);
    osc.start(now);
    osc.stop(now + 0.055);

    const brush = ctx.createBufferSource();
    brush.buffer = bufs.pinkBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1050;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.linearRampToValueAtTime(0.028, now + 0.006);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    brush.connect(lp);
    lp.connect(bg);
    connectPan(ctx, bg, destination, pan);
    brush.start(now, Math.random() * 1.5, 0.04);
  }

  function startWalk() {
    const tickStep = () => {
      const live = getReadyAudio();
      if (!live || runningActivity !== 'walk') return;
      playFootstep(live);
      scheduleTimeout(tickStep, 285);
    };
    scheduleTimeout(tickStep, 60);
  }

  function startActivityAudio(key) {
    stopRunning();
    const audio = getReadyAudio();
    if (!audio || !key) return;
    runningActivity = key;
    if (key === 'shower') startShower(audio);
    else if (key === 'read') startRead();
    else if (key === 'paint') startPaint();
    else if (key === 'cook') startCook(audio);
    else if (key === 'rest') startRest();
    else if (key === 'tea') startTea(audio);
    else if (key === 'eat') startEat();
    else if (key === 'walk') startWalk();
  }

  function setActivity(activity) {
    const normalized = normalizeActivityKey(activity);
    if (normalized === currentActivity) return;
    currentActivity = normalized;
    updateDucking();
    if (!normalized) {
      stopRunning();
      return;
    }
    startActivityAudio(normalized);
  }

  function updateDucking() {
    const activityDucking = Boolean(currentActivity && ACTIVITY_SFX_META[currentActivity].duckMusic);
    musicPlayer?.setDucking?.(chat?.bus ? 0.22 : activityDucking);
  }

  function clearChat() {
    if (!chat) return false;
    const { bus, sources } = chat;
    chat = null;
    bus?.disconnect();
    for (const source of sources) {
      source.onended = null;
      source.stop();
      source.disconnect();
    }
    sources.clear();
    return true;
  }

  function stopChatGreeting() {
    if (clearChat()) updateDucking();
  }

  function synthSpeechSyllable(audio, pitchHz, time, vowelIdx, formantScale, pan, gainPeak = 0.85) {
    const { ctx, destination, buffers: bufs, trackSource } = audio;
    const vowel = VOWEL_FORMANTS[vowelIdx % VOWEL_FORMANTS.length];
    const dur = 0.115;

    // Glottal buzz source + warm fundamental body so every syllable has clear audible punch
    const glottal = ctx.createOscillator();
    glottal.type = 'sawtooth';
    glottal.frequency.setValueAtTime(pitchHz * 0.92, time);
    glottal.frequency.exponentialRampToValueAtTime(pitchHz * 1.09, time + 0.044);
    glottal.frequency.exponentialRampToValueAtTime(pitchHz * 0.98, time + dur);

    const fundamental = ctx.createOscillator();
    fundamental.type = 'triangle';
    fundamental.frequency.setValueAtTime(pitchHz * 0.92, time);
    fundamental.frequency.exponentialRampToValueAtTime(pitchHz * 1.09, time + 0.044);
    fundamental.frequency.exponentialRampToValueAtTime(pitchHz * 0.98, time + dur);
    const fundGain = ctx.createGain();
    fundGain.gain.value = 0.48;

    // Parallel dual vocal-tract formants (F1 + F2) with musical Q=2 so harmonics always shine through
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(vowel.f1 * formantScale, time);
    f1.Q.value = 2.0;
    const f1Gain = ctx.createGain();
    f1Gain.gain.value = 0.78;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(vowel.f2 * formantScale, time);
    f2.Q.value = 2.2;
    const f2Gain = ctx.createGain();
    f2Gain.gain.value = 0.56;

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(gainPeak, time + 0.014);
    bodyGain.gain.exponentialRampToValueAtTime(gainPeak * 0.58, time + dur * 0.72);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.022);

    fundamental.connect(fundGain);
    fundGain.connect(bodyGain);

    glottal.connect(f1);
    f1.connect(f1Gain);
    f1Gain.connect(bodyGain);

    glottal.connect(f2);
    f2.connect(f2Gain);
    f2Gain.connect(bodyGain);

    connectPan(ctx, bodyGain, destination, pan);
    glottal.start(time);
    fundamental.start(time);
    trackSource(glottal);
    trackSource(fundamental);
    glottal.stop(time + dur + 0.035);
    fundamental.stop(time + dur + 0.035);

    // Tiny consonant puff ("b/p/t") at syllable start
    if (bufs?.whiteBuffer) {
      const puff = ctx.createBufferSource();
      puff.buffer = bufs.whiteBuffer;
      const puffHp = ctx.createBiquadFilter();
      puffHp.type = 'bandpass';
      puffHp.frequency.value = 2600 * formantScale;
      puffHp.Q.value = 1.4;
      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0001, time);
      puffGain.gain.linearRampToValueAtTime(0.24, time + 0.005);
      puffGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.024);
      puff.connect(puffHp);
      puffHp.connect(puffGain);
      connectPan(ctx, puffGain, destination, pan);
      puff.start(time, Math.random() * 1.2, 0.03);
      trackSource(puff);
    }
  }

  function playBubblePop(audio, pan = 0) {
    const { ctx, destination, trackSource } = audio;
    const now = ctx.currentTime + 0.005;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.052);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g);
    connectPan(ctx, g, destination, pan);
    osc.start(now);
    trackSource(osc);
    osc.stop(now + 0.09);
  }

  function runChatChatter(session, audio, neighborId, includeReply) {
    const voice = NEIGHBOR_VOICES[neighborId] || NEIGHBOR_VOICES.nora;
    const miriVoice = NEIGHBOR_VOICES.miri;
    const { ctx } = audio;
    const now = ctx.currentTime + 0.015;
    const bus = ctx.createGain();
    session.bus = bus;
    bus.connect(audio.destination);

    function trackSource(source) {
      session.sources.add(source);
      source.onended = () => {
        source.onended = null;
        source.disconnect();
        session.sources.delete(source);
        if (chat === session && session.sources.size === 0) stopChatGreeting();
      };
    }
    const chatAudio = { ...audio, destination: bus, trackSource };

    playBubblePop(chatAudio, -0.12);

    // Neighbor's expressive multi-syllable chatter
    const neighborStart = now + 0.07;
    voice.ratios.forEach((ratio, idx) => {
      const t = neighborStart + idx * ((voice.stepMs + 12) / 1000);
      synthSpeechSyllable(
        chatAudio,
        voice.baseHz * ratio,
        t,
        voice.vowels[idx] ?? idx,
        voice.formantScale,
        -0.18 + idx * 0.025,
        0.86,
      );
    });

    // Miri's cheerful response after a natural beat
    if (includeReply) {
      const replyStart = neighborStart + voice.ratios.length * ((voice.stepMs + 12) / 1000) + 0.16;
      miriVoice.ratios.forEach((ratio, idx) => {
        const t = replyStart + idx * ((miriVoice.stepMs + 12) / 1000);
        synthSpeechSyllable(
          chatAudio,
          miriVoice.baseHz * ratio,
          t,
          miriVoice.vowels[idx] ?? idx,
          miriVoice.formantScale,
          0.18 - idx * 0.03,
          0.78,
        );
      });
    }

    updateDucking();
  }

  function playChatGreeting(neighborId = 'nora', { includeReply = true } = {}) {
    clearChat();
    const audio = getReadyAudio();
    if (!audio && (musicPlayer?.getState()?.volume <= 0.005 ||
      typeof musicPlayer?.unlockAudio !== 'function')) {
      updateDucking();
      return false;
    }

    const session = { bus: null, sources: new Set() };
    chat = session;
    if (audio) {
      runChatChatter(session, audio, neighborId, includeReply);
      return true;
    }

    // Unlock audio graph on user click even if BGM is paused or not yet started
    updateDucking();
    musicPlayer.unlockAudio().then(unlocked => {
      if (chat !== session) return;
      const live = unlocked && getReadyAudio();
      if (live) runChatChatter(session, live, neighborId, includeReply);
      else stopChatGreeting();
    }).catch(() => {
      if (chat === session) stopChatGreeting();
    });
    return true;
  }

  const unsubscribe = musicPlayer?.subscribe?.(st => {
    if (st.volume <= 0.005) {
      stopRunning();
      stopChatGreeting();
    } else if (currentActivity && runningActivity !== currentActivity) {
      startActivityAudio(currentActivity);
    }
  });

  function dispose() {
    stopRunning();
    clearChat();
    currentActivity = null;
    updateDucking();
    unsubscribe?.();
  }

  return {
    setActivity,
    getActivity: () => currentActivity,
    isRunning: () => Boolean(runningActivity),
    playChatGreeting,
    stopChatGreeting,
    dispose,
  };
}
