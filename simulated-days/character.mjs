export const CHARACTER_STORAGE_KEY = 'simulated-days-character-v1';
export const DEFAULT_STANDEE_SRC = './assets/anon-standee.png?v=2';

export const CHARACTER_PROFILES = Object.freeze({
  sprite: Object.freeze({
    mode: 'sprite',
    name: 'Anon',
    cnName: '千早爱音',
    kicker: 'VIOLET LANE STAR',
    bio: '元气满满、爱拍照也爱逛街，在紫蓝巷慢慢过着闪闪发光的每一天。',
    homeLabel: 'Anon 的家',
    shortName: '千早爱音',
    replyName: 'Anon',
  }),
  miri3d: Object.freeze({
    mode: 'miri3d',
    name: 'Miri',
    cnName: '米莉',
    kicker: 'OUR LITTLE CREATOR',
    bio: '喜欢画街景、收集旧书，也在学习如何好好照顾自己。',
    homeLabel: 'Miri 的家',
    shortName: 'Miri',
    replyName: 'Miri',
  }),
});

export function createDefaultCharacterPrefs() {
  return {
    mode: 'sprite',
    customImage: null,
  };
}

export function loadCharacterPrefs(storage) {
  const fallback = createDefaultCharacterPrefs();
  if (!storage || typeof storage.getItem !== 'function') return fallback;
  try {
    const raw = storage.getItem(CHARACTER_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const mode = parsed.mode === 'miri3d' ? 'miri3d' : 'sprite';
    const customImage = typeof parsed.customImage === 'string' && parsed.customImage.startsWith('data:image/')
      ? parsed.customImage
      : null;
    return { mode, customImage };
  } catch {
    return fallback;
  }
}

export function saveCharacterPrefs(storage, prefs) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  try {
    const mode = prefs?.mode === 'miri3d' ? 'miri3d' : 'sprite';
    const customImage = typeof prefs?.customImage === 'string' && prefs.customImage.startsWith('data:image/')
      ? prefs.customImage
      : null;
    storage.setItem(CHARACTER_STORAGE_KEY, JSON.stringify({ mode, customImage }));
    return true;
  } catch {
    return false;
  }
}

export function getActiveCharacterProfile(prefs) {
  const mode = prefs?.mode === 'miri3d' ? 'miri3d' : 'sprite';
  const base = CHARACTER_PROFILES[mode];
  const hasCustomImage = Boolean(prefs?.customImage);
  return {
    ...base,
    hasCustomImage,
    imageSrc: prefs?.customImage || DEFAULT_STANDEE_SRC,
  };
}

export function computeStandeePlaneSize(naturalWidth, naturalHeight, targetHeight = 2.08) {
  if (!Number.isFinite(naturalWidth) || !Number.isFinite(naturalHeight) || naturalWidth <= 0 || naturalHeight <= 0) {
    return { width: targetHeight * 0.56, height: targetHeight };
  }
  const rawAspect = naturalWidth / naturalHeight;
  const aspect = Math.max(0.32, Math.min(1.35, rawAspect));
  return {
    width: Number((targetHeight * aspect).toFixed(4)),
    height: targetHeight,
  };
}

export function computeStandeeBillboardYaw(charX, charZ, camX, camZ) {
  return Math.atan2(camX - charX, camZ - charZ);
}

export function computeStandeeFlipX(charYaw, camRightX, camRightZ, prevFlip = 1) {
  const faceX = Math.sin(charYaw);
  const faceZ = Math.cos(charYaw);
  const dot = faceX * camRightX + faceZ * camRightZ;
  if (Math.abs(dot) < 0.16) return prevFlip >= 0 ? 1 : -1;
  return dot >= 0 ? 1 : -1;
}

export function computeStandeeTransform(pose, timeSec = 0) {
  const leftLeg = pose?.leftLegRotX || 0;
  const rightLeg = pose?.rightLegRotX || 0;
  const poseRotX = pose?.poseRotX || 0;

  if (poseRotX < -0.5) {
    const breath = pose?.blanketBreath || 0;
    return {
      lying: true,
      offsetY: 0.14,
      offsetZ: -0.92,
      rotX: -Math.PI / 2,
      rotZ: 0,
      scaleXMul: 1,
      scaleYMul: 1 + breath * 0.015,
      shadowVisible: false,
    };
  }

  const sitting = leftLeg < -0.8 && rightLeg < -0.8;
  const walkDiff = leftLeg - rightLeg;
  const walkSwing = Math.abs(walkDiff);
  const breath = Math.sin(timeSec * 2.4) * 0.014;

  let offsetY = 0;
  let rotZ = 0;
  let scaleYMul = 1 + breath;

  if (sitting) {
    offsetY = -0.18;
    rotZ = (pose?.torsoRotZ || 0) * 0.55 + Math.sin(timeSec * 3.2) * (pose?.effect === 'paint' ? 0.035 : 0.015);
    scaleYMul = 0.93 + breath * 0.6;
  } else if (walkSwing > 0.12) {
    offsetY = Math.min(0.14, walkSwing * 0.11);
    rotZ = Math.max(-0.11, Math.min(0.11, walkDiff * 0.095));
    scaleYMul = 1 + Math.min(0.035, walkSwing * 0.025);
  } else if (pose?.effect === 'wave') {
    offsetY = Math.abs(Math.sin(timeSec * 10)) * 0.11;
    rotZ = Math.sin(timeSec * 11) * 0.09;
    scaleYMul = 1.02 + Math.abs(Math.sin(timeSec * 10)) * 0.03;
  } else if (pose?.effect) {
    offsetY = Math.abs(Math.sin(timeSec * 5.2)) * 0.045;
    rotZ = Math.sin(timeSec * 4.4) * 0.045;
  }

  return {
    lying: false,
    offsetY,
    offsetZ: 0,
    rotX: 0,
    rotZ,
    scaleXMul: 1,
    scaleYMul,
    shadowVisible: true,
  };
}
