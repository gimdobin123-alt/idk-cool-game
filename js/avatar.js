// ===== 로블록스 R6 표준 비율 상수 (1 stud = 11px) =====
const R6_STUD = 11;
const R6_LIMB_H = R6_STUD * 2;                              // 22px
const R6_HIP_Y = -R6_LIMB_H;                                // -22px
const R6_TORSO_Y = -R6_LIMB_H * 1.5;                        // -33px
const R6_SHOULDER_PIVOT_Y = -R6_LIMB_H * 2 + R6_STUD * 0.5; // -38.5px
const R6_HEAD_SIZE = Math.round(R6_STUD * 1.27);            // 14px
const R6_HEAD_Y = -R6_LIMB_H * 2 - R6_HEAD_SIZE * 0.5;      // -51px

const R6_BACK_SHADE = 0.86;        // 옆모습에서 몸통 뒤에 고정된 팔다리 음영
const R6_RUN_DEPTH_SHADE = 0.78;   // 앞·뒤 달리기에서 뒤로 빠지는 팔다리 최소 명암
const R6_RUN_SWAY_X = 0.9;         // 앞·뒤 달리기 좌우 체중 이동(px)
const R6_RUN_SWAY_ROT = 0.042;     // 앞·뒤 달리기 몸통 기울기(rad, 약 2.4°)
const R6_RUN_ARM_OUT_ROT = 0.17;   // 뒤로 빠지는 팔 바깥 기울기(rad, 약 9.7°)
const R6_RUN_ARM_IN_ROT = 0.04;    // 앞으로 나오는 팔 안쪽 기울기(rad, 정면 전용 약 2.3°)
const R6_RUN_ARM_MIN_SCALE_Y = 0.90; // 카메라에서 먼 팔 길이 비율
const R6_RUN_ARM_MAX_SCALE_Y = 1.04; // 카메라에 가까운 팔 길이 비율
const JUMP_ARM_SPREAD = Math.PI / 4; // 점프 팔 벌림 각도 (45°)

function shadeR6Hex(hex, factor) {
  if (factor >= 0.999) return hex;
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
}

function applyPartShade(avatar, key, rect, baseHex, factor) {
  const shaded = shadeR6Hex(baseHex, factor);
  if (avatar.appliedColors[key] === shaded) return;
  avatar.appliedColors[key] = shaded;
  rect.setFillStyle(shaded, 1);
}

function drawR6Face(faceGfx, dir) {
  faceGfx.clear();
  if (dir === 'up') return;

  faceGfx.fillStyle(0x111827, 1);
  faceGfx.lineStyle(1.4, 0x111827, 1);

  if (dir === 'down') {
    faceGfx.fillRoundedRect(-3.6, -2.8, 1.9, 2.8, 0.85);
    faceGfx.fillRoundedRect(1.7, -2.8, 1.9, 2.8, 0.85);
    faceGfx.beginPath();
    faceGfx.arc(0, 0.4, 3.2, Math.PI * 0.16, Math.PI * 0.84, false);
    faceGfx.strokePath();
    return;
  }

  if (dir === 'right') {
    faceGfx.fillRoundedRect(0.7, -2.8, 1.7, 2.8, 0.8);
    faceGfx.fillRoundedRect(3.8, -2.8, 1.3, 2.6, 0.65);
    faceGfx.beginPath();
    faceGfx.arc(2.8, 0.4, 2.3, Math.PI * 0.14, Math.PI * 0.78, false);
    faceGfx.strokePath();
    return;
  }

  faceGfx.fillRoundedRect(-5.1, -2.8, 1.3, 2.6, 0.65);
  faceGfx.fillRoundedRect(-2.4, -2.8, 1.7, 2.8, 0.8);
  faceGfx.beginPath();
  faceGfx.arc(-2.8, 0.4, 2.3, Math.PI * 0.22, Math.PI * 0.86, false);
  faceGfx.strokePath();
}

function drawR6Torso(torsoGfx, dir, colors) {
  const isSide = dir === 'left' || dir === 'right';
  const w = isSide ? R6_STUD : R6_STUD * 2;
  const h = R6_LIMB_H;

  torsoGfx.clear();
  torsoGfx.fillStyle(colors.torso, 1);
  torsoGfx.fillRect(-w * 0.5, -h * 0.5, w, h);
  torsoGfx.lineStyle(2, colors.outline, 1);
  torsoGfx.strokeRect(-w * 0.5, -h * 0.5, w, h);
}

function createR6Avatar(scene, palette = {}) {
  const colors = {
    head: palette.head ?? 0xfde047,
    torso: palette.torso ?? 0x3b82f6,
    leftArm: palette.leftArm ?? 0xfde047,
    rightArm: palette.rightArm ?? 0xfde047,
    leftLeg: palette.leftLeg ?? 0x22c55e,
    rightLeg: palette.rightLeg ?? 0x22c55e,
    outline: palette.outline ?? 0x1e293b
  };

  const container = scene.add.container(0, 0);
  const shadow = scene.add.ellipse(0, 0, 34, 13, 0x0f172a, 0.36);

  const body = scene.add.container(0, 0);
  const rig = scene.add.container(0, 0);

  const leftLeg = scene.add
    .rectangle(-R6_STUD * 0.5, R6_HIP_Y, R6_STUD, R6_LIMB_H, colors.leftLeg)
    .setOrigin(0.5, 0)
    .setStrokeStyle(2, colors.outline);
  const rightLeg = scene.add
    .rectangle(R6_STUD * 0.5, R6_HIP_Y, R6_STUD, R6_LIMB_H, colors.rightLeg)
    .setOrigin(0.5, 0)
    .setStrokeStyle(2, colors.outline);

  const torso = scene.add.graphics();
  torso.setPosition(0, R6_TORSO_Y);
  drawR6Torso(torso, 'down', colors);

  const leftArm = scene.add
    .rectangle(-R6_STUD * 1.5, R6_SHOULDER_PIVOT_Y, R6_STUD, R6_LIMB_H, colors.leftArm)
    .setOrigin(0.5, 0.25)
    .setStrokeStyle(2, colors.outline);
  const rightArm = scene.add
    .rectangle(R6_STUD * 1.5, R6_SHOULDER_PIVOT_Y, R6_STUD, R6_LIMB_H, colors.rightArm)
    .setOrigin(0.5, 0.25)
    .setStrokeStyle(2, colors.outline);

  const headGroup = scene.add.container(0, R6_HEAD_Y);
  const headHalf = R6_HEAD_SIZE * 0.5;
  const headGfx = scene.add.graphics();
  headGfx.fillStyle(colors.head, 1);
  headGfx.fillRoundedRect(-headHalf, -headHalf, R6_HEAD_SIZE, R6_HEAD_SIZE, 4);
  headGfx.fillStyle(0xffffff, 0.28);
  headGfx.fillRoundedRect(-headHalf + 2.5, -headHalf + 1.4, R6_HEAD_SIZE - 5, 1.9, 0.95);
  headGfx.lineStyle(2, colors.outline, 1);
  headGfx.strokeRoundedRect(-headHalf, -headHalf, R6_HEAD_SIZE, R6_HEAD_SIZE, 4);

  const faceGfx = scene.add.graphics();
  drawR6Face(faceGfx, 'down');
  headGroup.add([headGfx, faceGfx]);

  rig.add([leftLeg, rightLeg, torso, leftArm, rightArm, headGroup]);
  body.add(rig);
  container.add([shadow, body]);

  return {
    container,
    shadow,
    body,
    rig,
    torso,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    faceGfx,
    colors,
    shades: { la: 1, ra: 1, ll: 1, rl: 1 },
    appliedColors: {
      la: colors.leftArm,
      ra: colors.rightArm,
      ll: colors.leftLeg,
      rl: colors.rightLeg
    },
    lastDir: 'down',
    walkPhase: 0
  };
}

// 방향이 바뀔 때만 레이어 순서 변경 (달리는 중 깜빡임 없음)
function applyR6Facing(avatar, dir) {
  const { rig, torso, leftArm, rightArm, leftLeg, rightLeg, headGroup, faceGfx, colors } = avatar;

  drawR6Face(faceGfx, dir);
  drawR6Torso(torso, dir, colors);

  if (dir === 'right') {
    leftArm.x = 0;
    rightArm.x = 0;
    leftLeg.x = 0;
    rightLeg.x = 0;
    [leftArm, leftLeg, torso, rightLeg, rightArm, headGroup].forEach((part) => rig.bringToTop(part));
    avatar.shades = { la: R6_BACK_SHADE, ra: 1, ll: R6_BACK_SHADE, rl: 1 };
  } else if (dir === 'left') {
    leftArm.x = 0;
    rightArm.x = 0;
    leftLeg.x = 0;
    rightLeg.x = 0;
    [rightArm, rightLeg, torso, leftLeg, leftArm, headGroup].forEach((part) => rig.bringToTop(part));
    avatar.shades = { la: 1, ra: R6_BACK_SHADE, ll: 1, rl: R6_BACK_SHADE };
  } else {
    leftArm.x = -R6_STUD * 1.5;
    rightArm.x = R6_STUD * 1.5;
    leftLeg.x = -R6_STUD * 0.5;
    rightLeg.x = R6_STUD * 0.5;
    [leftLeg, rightLeg, torso, leftArm, rightArm, headGroup].forEach((part) => rig.bringToTop(part));
    avatar.shades = { la: 1, ra: 1, ll: 1, rl: 1 };
  }

  applyPartShade(avatar, 'la', leftArm, colors.leftArm, avatar.shades.la);
  applyPartShade(avatar, 'ra', rightArm, colors.rightArm, avatar.shades.ra);
  applyPartShade(avatar, 'll', leftLeg, colors.leftLeg, avatar.shades.ll);
  applyPartShade(avatar, 'rl', rightLeg, colors.rightLeg, avatar.shades.rl);
}

function animateR6(avatar, dir, isMoving, wz, isSlamming = false, time = 0, dt = 0.016) {
  if (!avatar || !avatar.rig) return;

  const facing = (dir === 'up' || dir === 'down' || dir === 'left' || dir === 'right')
    ? dir
    : 'down';
  const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
  const smooth = 1 - Math.exp(-20 * safeDt);
  const fastSmooth = 1 - Math.exp(-24 * safeDt);

  if (avatar.lastDir !== facing) {
    avatar.lastDir = facing;
    applyR6Facing(avatar, facing);
  }

  const inAir = wz > 1.5;
  const isSide = facing === 'left' || facing === 'right';
  const fwd = facing === 'right' ? 1 : -1;

  let tLeftArmRot = 0;
  let tRightArmRot = 0;
  let tLeftLegRot = 0;
  let tRightLegRot = 0;

  let tLeftArmY = R6_SHOULDER_PIVOT_Y;
  let tRightArmY = R6_SHOULDER_PIVOT_Y;
  let tLeftLegY = R6_HIP_Y;
  let tRightLegY = R6_HIP_Y;
  let tLeftArmScaleY = 1;
  let tRightArmScaleY = 1;
  let tLeftLegScaleY = 1;
  let tRightLegScaleY = 1;

  let tRigX = 0;
  let tBobY = 0;
  let tRigRot = 0;
  let tHeadY = R6_HEAD_Y;
  let tHeadRot = 0;

  // 목표 명암 기본값 (옆모습은 고정, 앞·뒤는 기본 1)
  let tShadeLA = facing === 'right' ? R6_BACK_SHADE : 1;
  let tShadeRA = facing === 'left' ? R6_BACK_SHADE : 1;
  let tShadeLL = facing === 'right' ? R6_BACK_SHADE : 1;
  let tShadeRL = facing === 'left' ? R6_BACK_SHADE : 1;

  if (inAir && isSlamming) {
    if (isSide) {
      tLeftArmRot = -fwd * 2.5;
      tRightArmRot = -fwd * 2.5;
    } else {
      tLeftArmRot = 2.8;
      tRightArmRot = -2.8;
    }
  } else if (inAir) {
    // 점프 포즈 유지
    if (isSide) {
      tLeftArmRot = -fwd * JUMP_ARM_SPREAD;
      tRightArmRot = fwd * JUMP_ARM_SPREAD;
      tLeftLegRot = fwd * 0.24;
      tRightLegRot = -fwd * 0.30;
      tLeftLegY = R6_HIP_Y - 1.2;
      tRightLegY = R6_HIP_Y - 1.2;
    } else {
      tLeftArmRot = JUMP_ARM_SPREAD;
      tRightArmRot = -JUMP_ARM_SPREAD;
      tLeftLegRot = 0.08;
      tRightLegRot = -0.08;
      tLeftLegY = R6_HIP_Y - 1.5;
      tRightLegY = R6_HIP_Y - 1.5;
    }
  } else if (isMoving) {
    if (isSide) {
      // 옆 달리기: 기존 느낌 그대로 유지
      avatar.walkPhase += safeDt * 12.8;
      const s = Math.sin(avatar.walkPhase);
      const c2 = Math.cos(avatar.walkPhase * 2);

      const legSwing = 0.62 * s;
      const armSwing = 0.78 * s;

      tLeftLegRot = -fwd * legSwing;
      tRightLegRot = fwd * legSwing;
      tLeftArmRot = fwd * armSwing;
      tRightArmRot = -fwd * armSwing;

      tLeftLegY = R6_HIP_Y - Math.abs(s) * 0.9;
      tRightLegY = R6_HIP_Y - Math.abs(s) * 0.9;

      tLeftLegScaleY = 1 - Math.max(0, -s) * 0.12;
      tRightLegScaleY = 1 - Math.max(0, s) * 0.12;

      tLeftArmY = R6_SHOULDER_PIVOT_Y - Math.max(0, -s) * 1.2;
      tRightArmY = R6_SHOULDER_PIVOT_Y - Math.max(0, s) * 1.2;

      tBobY = 1.4 - c2 * 2.2;
      tRigRot = fwd * (0.11 + c2 * 0.015);
      tHeadY = R6_HEAD_Y + c2 * 0.6;
      tHeadRot = -fwd * 0.05;
    } else {
      // 앞·뒤 달리기: 부드러운 연속 명암 + 미세한 몸 기울기 + 팔 깊이별 기울임 & 미세 신축
      avatar.walkPhase += safeDt * 12.4;
      const s = Math.sin(avatar.walkPhase); // +1: 왼다리 앞/들림, 오른다리 뒤/지탱
      const isBack = facing === 'up';
      const lFront01 = (s + 1) * 0.5;

      // 카메라 기준 가까운 팔다리 = 밝음(1.0), 먼 팔다리 = 어두움(R6_RUN_DEPTH_SHADE)
      const camLL = isBack ? 1 - lFront01 : lFront01;
      const camRL = 1 - camLL;
      const camLA = 1 - camLL; // 왼다리와 반대 박자
      const camRA = camLL;

      tShadeLL = lerpNum(R6_RUN_DEPTH_SHADE, 1, camLL);
      tShadeRL = lerpNum(R6_RUN_DEPTH_SHADE, 1, camRL);
      tShadeLA = lerpNum(R6_RUN_DEPTH_SHADE, 1, camLA);
      tShadeRA = lerpNum(R6_RUN_DEPTH_SHADE, 1, camRA);

      // 가까운 팔은 살짝 길어지고(1.04), 먼 팔은 살짝 짧아지되(0.90) 어깨 윗선(-44px)은 고정
      tLeftArmScaleY = lerpNum(R6_RUN_ARM_MIN_SCALE_Y, R6_RUN_ARM_MAX_SCALE_Y, camLA);
      tRightArmScaleY = lerpNum(R6_RUN_ARM_MIN_SCALE_Y, R6_RUN_ARM_MAX_SCALE_Y, camRA);

      const armTopOffset = R6_LIMB_H * 0.25; // originY=0.25 -> 위쪽 절반 5.5px
      tLeftArmY = R6_SHOULDER_PIVOT_Y - armTopOffset * (1 - tLeftArmScaleY);
      tRightArmY = R6_SHOULDER_PIVOT_Y - armTopOffset * (1 - tRightArmScaleY);

      // 물리적으로 뒤로 빠지는 팔일수록 바깥쪽으로 살짝 벌어지게 교차
      const lArmBack01 = lFront01;
      const rArmBack01 = 1 - lFront01;
      const fwdArmRot = isBack ? 0.01 : -R6_RUN_ARM_IN_ROT;

      tLeftArmRot = lerpNum(fwdArmRot, R6_RUN_ARM_OUT_ROT, lArmBack01);
      tRightArmRot = -lerpNum(fwdArmRot, R6_RUN_ARM_OUT_ROT, rArmBack01);

      // 다리는 살짝만 번갈아 들어 올려 접지감 유지
      tLeftLegY = R6_HIP_Y - Math.max(0, s) * 3.2;
      tRightLegY = R6_HIP_Y - Math.max(0, -s) * 3.2;

      // 발 디딘 쪽(지지 다리)으로 몸을 아주 살짝 실어 자연스럽게 흔들림
      tRigX = s * R6_RUN_SWAY_X;
      tRigRot = s * R6_RUN_SWAY_ROT;
      tBobY = -Math.abs(s) * 1.4;
      tHeadY = R6_HEAD_Y;
    }
  } else {
    // 대기 상태: 잔잔한 숨쉬기
    const breath = Math.sin(time * 0.004);
    tBobY = breath * 0.65;
    tLeftArmRot = isSide ? 0 : 0.025 * breath;
    tRightArmRot = isSide ? 0 : -0.025 * breath;
  }

  const limbSmooth = inAir ? fastSmooth : smooth;
  const { leftArm, rightArm, leftLeg, rightLeg, rig, headGroup, colors, shades } = avatar;

  leftArm.rotation = lerpNum(leftArm.rotation, tLeftArmRot, limbSmooth);
  rightArm.rotation = lerpNum(rightArm.rotation, tRightArmRot, limbSmooth);
  leftLeg.rotation = lerpNum(leftLeg.rotation, tLeftLegRot, limbSmooth);
  rightLeg.rotation = lerpNum(rightLeg.rotation, tRightLegRot, limbSmooth);

  leftArm.y = lerpNum(leftArm.y, tLeftArmY, limbSmooth);
  rightArm.y = lerpNum(rightArm.y, tRightArmY, limbSmooth);
  leftLeg.y = lerpNum(leftLeg.y, tLeftLegY, limbSmooth);
  rightLeg.y = lerpNum(rightLeg.y, tRightLegY, limbSmooth);

  leftArm.scaleY = lerpNum(leftArm.scaleY, tLeftArmScaleY, limbSmooth);
  rightArm.scaleY = lerpNum(rightArm.scaleY, tRightArmScaleY, limbSmooth);
  leftLeg.scaleY = lerpNum(leftLeg.scaleY, tLeftLegScaleY, limbSmooth);
  rightLeg.scaleY = lerpNum(rightLeg.scaleY, tRightLegScaleY, limbSmooth);

  rig.x = lerpNum(rig.x, tRigX, smooth);
  rig.y = lerpNum(rig.y, tBobY, smooth);
  rig.rotation = lerpNum(rig.rotation, tRigRot, smooth);

  headGroup.y = lerpNum(headGroup.y, tHeadY, smooth);
  headGroup.rotation = lerpNum(headGroup.rotation, tHeadRot, smooth);

  shades.la = lerpNum(shades.la, tShadeLA, smooth);
  shades.ra = lerpNum(shades.ra, tShadeRA, smooth);
  shades.ll = lerpNum(shades.ll, tShadeLL, smooth);
  shades.rl = lerpNum(shades.rl, tShadeRL, smooth);

  applyPartShade(avatar, 'la', leftArm, colors.leftArm, shades.la);
  applyPartShade(avatar, 'ra', rightArm, colors.rightArm, shades.ra);
  applyPartShade(avatar, 'll', leftLeg, colors.leftLeg, shades.ll);
  applyPartShade(avatar, 'rl', rightLeg, colors.rightLeg, shades.rl);
}
