import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  TRACKS,
  noteToMidi,
  midiToFreq,
  noteToFreq,
  getPeriodTone,
  createDefaultMusicPrefs,
  loadMusicPrefs,
  saveMusicPrefs,
  createMusicPlayer,
} from '../music.mjs';

test('音名解析与频率换算准确并能安全忽略无效输入', () => {
  assert.equal(noteToMidi('A4'), 69);
  assert.equal(noteToMidi('C4'), 60);
  assert.equal(noteToMidi('Bb4'), 70);
  assert.equal(noteToMidi('F#5'), 78);
  assert.equal(noteToMidi('invalid'), null);
  assert.equal(noteToMidi(null), null);

  assert.ok(Math.abs(midiToFreq(69) - 440) < 0.001);
  assert.ok(Math.abs(noteToFreq('C4') - 261.6256) < 0.01);
  assert.equal(noteToFreq('H9'), null);
});

test('三首轻松愉快的原创曲目均具备完整 16 小节与合法音高', () => {
  assert.equal(TRACKS.length, 3);
  for (const track of TRACKS) {
    assert.ok(track.id && track.title && track.subtitle);
    assert.ok(track.bpm >= 88 && track.bpm <= 125, `${track.title} 节奏应轻松愉快`);
    assert.equal(track.bars.length, 16, `${track.title} 应有 16 小节完整段落`);
    for (const [barIdx, bar] of track.bars.entries()) {
      assert.ok(bar.chord.length >= 3, `${track.title} 第 ${barIdx + 1} 小节和弦音不足`);
      assert.ok(bar.bass.length >= 1, `${track.title} 第 ${barIdx + 1} 小节缺少低音`);
      assert.equal(bar.melody.length, track.stepsPerBar, `${track.title} 第 ${barIdx + 1} 小节旋律步数不匹配`);
      for (const note of [...bar.chord, ...bar.bass]) {
        const freq = noteToFreq(note);
        assert.ok(Number.isFinite(freq) && freq > 55 && freq < 1600, `无效和声/低音音符 ${note}`);
      }
      for (const note of bar.melody) {
        if (note === null) continue;
        const freq = noteToFreq(note);
        assert.ok(Number.isFinite(freq) && freq > 220 && freq < 1800, `无效旋律音符 ${note}`);
      }
    }
  }
});

test('不同时段音色配置从明快白天平滑过渡到温暖夜晚', () => {
  const morning = getPeriodTone('morning');
  const afternoon = getPeriodTone('afternoon');
  const dusk = getPeriodTone('dusk');
  const night = getPeriodTone('night');

  assert.ok(afternoon.filterHz >= morning.filterHz);
  assert.ok(morning.filterHz > dusk.filterHz);
  assert.ok(dusk.filterHz > night.filterHz);
  assert.ok(morning.tempoScale > night.tempoScale);
});

test('音乐偏好可正确读写、钳制并兼容损坏存储', () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, val) => data.set(key, val),
  };

  assert.deepEqual(loadMusicPrefs(storage), createDefaultMusicPrefs());

  assert.equal(saveMusicPrefs(storage, { enabled: false, volume: 0.72, trackIndex: 2 }), true);
  assert.deepEqual(loadMusicPrefs(storage), { enabled: false, volume: 0.72, trackIndex: 2 });

  // 越界音量与曲目索引自动规整
  data.set('simulated-days-music-v1', JSON.stringify({ enabled: true, volume: 5, trackIndex: 7 }));
  assert.deepEqual(loadMusicPrefs(storage), { enabled: true, volume: 1, trackIndex: 7 % TRACKS.length });

  // 损坏 JSON 回到默认值
  data.set('simulated-days-music-v1', '{broken');
  assert.deepEqual(loadMusicPrefs(storage), createDefaultMusicPrefs());
});

test('音乐播放器在无浏览器环境中可安全切歌、调音量并通知状态变化', async () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, val) => data.set(key, val),
  };
  const changes = [];
  const player = createMusicPlayer({ storage, onChange: st => changes.push(st) });

  assert.equal(player.getState().track.id, TRACKS[0].id);
  assert.equal(player.getState().playing, false);

  const next = await player.nextTrack();
  assert.equal(next.id, TRACKS[1].id);
  assert.equal(player.getState().trackIndex, 1);

  player.setVolume(0.35);
  assert.equal(player.getState().volume, 0.35);

  player.setPeriod('night');
  assert.equal(player.getState().period, 'night');

  player.pause({ remember: true });
  assert.equal(player.getState().enabled, false);
  assert.equal(loadMusicPrefs(storage).enabled, false);
  assert.ok(changes.length >= 3);
});

test('页面提供完整的音乐播放、切歌与音量控制入口', () => {
  const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
  assert.match(html, /id="music-control"/);
  assert.match(html, /id="music-toggle"[^>]+aria-pressed="false"/);
  assert.match(html, /id="music-next"/);
  assert.match(html, /id="music-volume"[^>]+type="range"/);
  assert.match(html, /id="music-title"/);
  assert.doesNotMatch(html, /autoplay/i);
});
