import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  CHARACTER_STORAGE_KEY,
  DEFAULT_STANDEE_SRC,
  createDefaultCharacterPrefs,
  loadCharacterPrefs,
  saveCharacterPrefs,
  getActiveCharacterProfile,
  computeStandeePlaneSize,
  computeStandeeBillboardYaw,
  computeStandeeFlipX,
  computeStandeeTransform,
} from '../character.mjs';

test('默认主角为 2.5D 全身立绘（千早爱音），支持持久化与损坏恢复', () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, val) => data.set(key, val),
  };

  const defaults = loadCharacterPrefs(storage);
  assert.deepEqual(defaults, createDefaultCharacterPrefs());
  const defaultProfile = getActiveCharacterProfile(defaults);
  assert.equal(defaultProfile.mode, 'sprite');
  assert.equal(defaultProfile.name, 'Anon');
  assert.equal(defaultProfile.cnName, '千早爱音');
  assert.equal(defaultProfile.imageSrc, DEFAULT_STANDEE_SRC);
  assert.equal(defaultProfile.hasCustomImage, false);

  // 保存自定义 PNG 与切换 3D Miri
  const fakePng = 'data:image/png;base64,iVBORw0KGgo=';
  assert.equal(saveCharacterPrefs(storage, { mode: 'sprite', customImage: fakePng }), true);
  const loadedCustom = loadCharacterPrefs(storage);
  assert.equal(loadedCustom.customImage, fakePng);
  assert.equal(getActiveCharacterProfile(loadedCustom).hasCustomImage, true);

  assert.equal(saveCharacterPrefs(storage, { mode: 'miri3d', customImage: fakePng }), true);
  const miriProfile = getActiveCharacterProfile(loadCharacterPrefs(storage));
  assert.equal(miriProfile.mode, 'miri3d');
  assert.equal(miriProfile.name, 'Miri');
  assert.equal(miriProfile.cnName, '米莉');

  // 非法 data URL 或损坏 JSON 均安全回退
  data.set(CHARACTER_STORAGE_KEY, JSON.stringify({ mode: 'sprite', customImage: 'javascript:alert(1)' }));
  assert.equal(loadCharacterPrefs(storage).customImage, null);
  data.set(CHARACTER_STORAGE_KEY, '{broken');
  assert.deepEqual(loadCharacterPrefs(storage), createDefaultCharacterPrefs());
});

test('2.5D 立绘尺寸按原图比例缩放并安全钳制极端宽高比', () => {
  const tall = computeStandeePlaneSize(380, 1024, 2.12);
  assert.equal(tall.height, 2.12);
  assert.ok(Math.abs(tall.width - 2.12 * (380 / 1024)) < 0.002);

  const ultraWide = computeStandeePlaneSize(2000, 200, 2.0);
  assert.equal(ultraWide.width, 2.7); // clamped at 1.35x

  const ultraThin = computeStandeePlaneSize(50, 1000, 2.0);
  assert.equal(ultraThin.width, 0.64); // clamped at 0.32x
});

test('立绘朝向计算支持圆柱公告牌、平滑左右翻转滞回及行走/坐姿/躺睡动画', () => {
  const yaw = computeStandeeBillboardYaw(0, 0, 10, 10);
  assert.ok(Math.abs(yaw - Math.PI / 4) < 0.001);

  assert.equal(computeStandeeFlipX(Math.PI / 2, 1, 0, -1), 1);
  assert.equal(computeStandeeFlipX(-Math.PI / 2, 1, 0, 1), -1);
  // 面向正前方时保留上一次翻转方向，避免抖动
  assert.equal(computeStandeeFlipX(0, 1, 0, -1), -1);

  const walk = computeStandeeTransform({ leftLegRotX: 0.55, rightLegRotX: -0.55, poseRotX: 0 }, 1.2);
  assert.equal(walk.lying, false);
  assert.ok(walk.offsetY > 0.05, '行走时立绘应有轻快弹跳');
  assert.notEqual(walk.rotZ, 0, '行走时立绘应有左右摇摆');

  const sit = computeStandeeTransform({ leftLegRotX: -1.3, rightLegRotX: -1.3, poseRotX: 0 }, 1.2);
  assert.equal(sit.lying, false);
  assert.ok(sit.offsetY < 0, '坐姿时立绘重心应略微降低');

  const sleep = computeStandeeTransform({ poseRotX: -1.5, blanketBreath: 0.8 }, 1.2);
  assert.equal(sleep.lying, true);
  assert.equal(sleep.shadowVisible, false);
  assert.ok(Math.abs(sleep.rotX + Math.PI / 2) < 0.001);
});

test('页面具备立绘上传与还原 Miri 控件，且默认透明立绘文件存在', () => {
  const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
  assert.match(html, /id="character-portrait-img"/);
  assert.match(html, /id="character-upload-btn"/);
  assert.match(html, /id="character-file"[^>]+type="file"/);
  assert.match(html, /id="character-mode-btn"/);
  assert.match(html, /id="character-reset-img-btn"/);

  const standeePath = fileURLToPath(new URL('../assets/anon-standee.png', import.meta.url));
  assert.ok(existsSync(standeePath), '默认 2.5D 透明立绘文件应存在');
  assert.ok(statSync(standeePath).size > 20_000, '默认立绘 PNG 应为有效高清图片');
});
