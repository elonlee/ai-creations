import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ACTIVITY_SFX_META,
  NEIGHBOR_VOICES,
  normalizeActivityKey,
  createActivitySfx,
} from '../sfx.mjs';
import { noteToFreq } from '../music.mjs';
import { NEIGHBOR_DIALOGUES, pickNeighborDialogue } from '../dialogues.mjs';

function createFakeAudioContext() {
  const stats = {
    oscillators: 0,
    bufferSources: 0,
    filters: 0,
    gains: 0,
    stopped: 0,
  };
  const makeParam = (initial = 0) => ({
    value: initial,
    setValueAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime(v) { this.value = v; },
    setTargetAtTime(v) { this.value = v; },
    cancelScheduledValues() {},
  });
  const connectable = () => ({
    connect(target) { return target; },
    disconnect() {},
  });

  const ctx = {
    state: 'running',
    currentTime: 1.0,
    sampleRate: 44100,
    createBuffer(channels, length, sampleRate) {
      const arrays = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        duration: length / sampleRate,
        getChannelData: ch => arrays[ch],
      };
    },
    createGain() {
      stats.gains += 1;
      return { ...connectable(), gain: makeParam(1) };
    },
    createBiquadFilter() {
      stats.filters += 1;
      return {
        ...connectable(),
        type: 'lowpass',
        frequency: makeParam(1000),
        Q: makeParam(1),
      };
    },
    createOscillator() {
      stats.oscillators += 1;
      return {
        ...connectable(),
        type: 'sine',
        frequency: makeParam(440),
        start() {},
        stop() { stats.stopped += 1; },
      };
    },
    createBufferSource() {
      stats.bufferSources += 1;
      return {
        ...connectable(),
        buffer: null,
        loop: false,
        start() {},
        stop() { stats.stopped += 1; },
      };
    },
    createStereoPanner() {
      return { ...connectable(), pan: makeParam(0) };
    },
  };
  return { ctx, destination: connectable(), stats };
}

function createFakeMusicPlayer(fakeAudio) {
  let playing = true;
  let volume = 0.6;
  let duckLevel = 1;
  const listeners = new Set();
  return {
    getState: () => ({ playing, volume }),
    getAudioNodes: () => ({ ctx: fakeAudio.ctx, destination: fakeAudio.destination }),
    async unlockAudio() { return { ctx: fakeAudio.ctx, destination: fakeAudio.destination }; },
    setDucking(activeOrLevel) {
      if (typeof activeOrLevel === 'number') duckLevel = activeOrLevel;
      else duckLevel = activeOrLevel ? 0.58 : 1;
    },
    isDucked: () => duckLevel < 1,
    getDuckLevel: () => duckLevel,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setPlaying(next) {
      playing = next;
      for (const fn of listeners) fn({ playing, volume });
    },
    setVolume(next) {
      volume = next;
      for (const fn of listeners) fn({ playing, volume });
    },
  };
}

test('所有互动活动键规范化正确，sleep 自动映射为 rest 呼噜音效', () => {
  assert.equal(normalizeActivityKey('shower'), 'shower');
  assert.equal(normalizeActivityKey('read'), 'read');
  assert.equal(normalizeActivityKey('paint'), 'paint');
  assert.equal(normalizeActivityKey('cook'), 'cook');
  assert.equal(normalizeActivityKey('rest'), 'rest');
  assert.equal(normalizeActivityKey('sleep'), 'rest');
  assert.equal(normalizeActivityKey('tea'), 'tea');
  assert.equal(normalizeActivityKey('eat'), 'eat');
  assert.equal(normalizeActivityKey('walk'), 'walk');
  assert.equal(normalizeActivityKey('wave'), null);
  assert.equal(normalizeActivityKey(null), null);
});

test('三位邻居与 Miri 的对话声线均配置了合理语音频段与共振峰', () => {
  for (const id of ['nora', 'jun', 'ellis', 'miri']) {
    const voice = NEIGHBOR_VOICES[id];
    assert.ok(voice && voice.ratios.length >= 5);
    assert.ok(voice.baseHz >= 160 && voice.baseHz <= 450);
    assert.ok(voice.formantScale >= 0.8 && voice.formantScale <= 1.3);
    assert.equal(voice.vowels.length, voice.ratios.length);
  }
});

test('随机邻居聊天内容丰富且连续聊天不重复上一条', () => {
  for (const id of ['nora', 'jun', 'ellis']) {
    const list = NEIGHBOR_DIALOGUES[id];
    assert.ok(list.length >= 6, `${id} 应至少有 6 条随机对话`);
    for (const item of list) {
      assert.ok(item.id && item.neighborLine && item.miriReply && item.mood);
    }
    const first = pickNeighborDialogue(id, { random: () => 0 });
    const second = pickNeighborDialogue(id, { lastId: first.id, random: () => 0 });
    assert.notEqual(second.id, first.id, '连续抽取应避开刚说过的一条');
  }
});

test('社区页面包含聊天对话展示区与四座美化建筑', () => {
  const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
  assert.match(html, /id="chat-dialogue"/);
  assert.equal((html.match(/class="map-building"/g) ?? []).length, 4);
  assert.match(html, /roof-miri/);
  assert.match(html, /roof-nora/);
  assert.match(html, /roof-jun/);
  assert.match(html, /roof-ellis/);
});

test('互动进行中会自动避让背景音乐，走动与空闲时不压低音乐', () => {
  const fakeAudio = createFakeAudioContext();
  const fakeMusic = createFakeMusicPlayer(fakeAudio);
  const sfx = createActivitySfx(fakeMusic);

  for (const key of Object.keys(ACTIVITY_SFX_META)) {
    sfx.setActivity(key);
    assert.equal(sfx.getActivity(), key);
    assert.equal(sfx.isRunning(), true);
    assert.equal(fakeMusic.isDucked(), ACTIVITY_SFX_META[key].duckMusic, `${key} 避让策略不符`);
  }

  // 淋浴、做饭、泡茶等连续水声/煎炒声应创建音源与滤波器
  assert.ok(fakeAudio.stats.bufferSources >= 4);
  assert.ok(fakeAudio.stats.filters >= 4);

  // 邻居聊天问候音效正常合成双共振峰多音节对话，并明显压低背景音乐
  const oscBefore = fakeAudio.stats.oscillators;
  const filterBefore = fakeAudio.stats.filters;
  assert.equal(sfx.playChatGreeting('nora'), true);
  assert.ok(fakeMusic.getDuckLevel() <= 0.3, '聊天时应明显压低背景音乐以突出对话声');
  assert.equal(sfx.playChatGreeting('jun'), true);
  assert.equal(sfx.playChatGreeting('ellis'), true);
  assert.ok(fakeAudio.stats.oscillators >= oscBefore + 30);
  assert.ok(fakeAudio.stats.filters >= filterBefore + 60);

  // 暂停背景音乐后聊天和互动音效仍可正常发声；仅将音量拉到 0 时静音
  sfx.setActivity('shower');
  assert.equal(sfx.isRunning(), true);
  fakeMusic.setPlaying(false);
  assert.equal(sfx.isRunning(), true);
  assert.equal(sfx.playChatGreeting('nora'), true);
  fakeMusic.setVolume(0);
  assert.equal(sfx.isRunning(), false);
  fakeMusic.setVolume(0.6);
  assert.equal(sfx.isRunning(), true);

  // 回到空闲后恢复音乐音量并停止所有音效
  sfx.setActivity(null);
  assert.equal(sfx.getActivity(), null);
  assert.equal(sfx.isRunning(), false);
  assert.equal(fakeMusic.isDucked(), false);
  sfx.dispose();
});
