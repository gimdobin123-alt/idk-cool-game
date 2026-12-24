// ===== 로블록스 R6 표준 비율 상수 (1 stud = 11px) =====
const R6_STUD = 11;
const R6_LIMB_H = R6_STUD * 2;                              // 22px
const R6_HIP_Y = -R6_LIMB_H;                                // -22px
const R6_TORSO_Y = -R6_LIMB_H * 1.5;                        // -33px
const R6_SHOULDER_PIVOT_Y = -R6_LIMB_H * 2 + R6_STUD * 0.5; // -38.5px
const R6_HEAD_SIZE = Math.round(R6_STUD * 1.27);            // 14px
const R6_HEAD_Y = -R6_LIMB_H * 2 - R6_HEAD_SIZE * 0.5;      // -51px

const R6_BACK_SHADE = 0.86;        // 옆모습에서 몸통 뒤에 고정된 팔다리 음영
const JUMP_ARM_SPREAD = Math.PI / 4; // 점프 팔 벌림 각도 (45°, 위로 더 들려면 Math.PI * 0.65)

function shadeR6Hex(hex, factor) {
  if (factor >= 0.999) return hex;
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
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
    lastDir: 'down',
    walkPhase: 0
  };
}

// 방향이 바뀔 때만 1번 실행 (달리는 중 레이어·색상 깜빡임 없음)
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
    leftArm.setFillStyle(shadeR6Hex(colors.leftArm, R6_BACK_SHADE), 1);
    rightArm.setFillStyle(colors.rightArm, 1);
    leftLeg.setFillStyle(shadeR6Hex(colors.leftLeg, R6_BACK_SHADE), 1);
    rightLeg.setFillStyle(colors.rightLeg, 1);
    return;
  }

  if (dir === 'left') {
    leftArm.x = 0;
    rightArm.x = 0;
    leftLeg.x = 0;
    rightLeg.x = 0;
    [rightArm, rightLeg, torso, leftLeg, leftArm, headGroup].forEach((part) => rig.bringToTop(part));
    leftArm.setFillStyle(colors.leftArm, 1);
    rightArm.setFillStyle(shadeR6Hex(colors.rightArm, R6_BACK_SHADE), 1);
    leftLeg.setFillStyle(colors.leftLeg, 1);
    rightLeg.setFillStyle(shadeR6Hex(colors.rightLeg, R6_BACK_SHADE), 1);
    return;
  }

  leftArm.x = -R6_STUD * 1.5;
  rightArm.x = R6_STUD * 1.5;
  leftLeg.x = -R6_STUD * 0.5;
  rightLeg.x = R6_STUD * 0.5;
  [leftLeg, rightLeg, torso, leftArm, rightArm, headGroup].forEach((part) => rig.bringToTop(part));
  leftArm.setFillStyle(colors.leftArm, 1);
  rightArm.setFillStyle(colors.rightArm, 1);
  leftLeg.setFillStyle(colors.leftLeg, 1);
  rightLeg.setFillStyle(colors.rightLeg, 1);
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

  let tBobY = 0;
  let tRigRot = 0;
  let tHeadY = R6_HEAD_Y;
  let tHeadRot = 0;

  if (inAir && isSlamming) {
    if (isSide) {
      tLeftArmRot = -fwd * 2.5;
      tRightArmRot = -fwd * 2.5;
    } else {
      tLeftArmRot = 2.8;
      tRightArmRot = -2.8;
    }
  } else if (inAir) {
    // 단일 깔끔한 점프 포즈 (단계 전환·떨림·찌그러짐 없음)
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
      // 옆 달리기: 직전 버전 감각 그대로 유지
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
      // 앞·뒤 달리기: 어깨 상단은 몸통 윗선(-44px)에 고정, 손끝만 교차 스윙
      avatar.walkPhase += safeDt * 12.5;
      const s = Math.sin(avatar.walkPhase);
      const lBack = (1 + s) * 0.5; // 왼다리가 들릴 때 1
      const rBack = (1 - s) * 0.5; // 오른다리가 들릴 때 1
      const armTopOffset = R6_LIMB_H * 0.25; // 5.5px

      tLeftLegY = R6_HIP_Y - Math.max(0, s) * 3.8;
      tRightLegY = R6_HIP_Y - Math.max(0, -s) * 3.8;

      // 반대쪽 팔과 짝지어 뒤로 빠지는 손끝만 12% 축소 (어깨 으쓱거림 제거)
      tLeftArmScaleY = 1 - rBack * 0.12;
      tRightArmScaleY = 1 - lBack * 0.12;

      // 몸통에 붙지 않게 약 1.7°~4.6°의 미세한 바깥 각도만 부여
      tLeftArmRot = 0.03 + rBack * 0.05;
      tRightArmRot = -(0.03 + lBack * 0.05);

      // scaleY·미세 회전으로 올라오는 만큼 내려서 어깨 윗선을 몸통과 나란히 유지
      tLeftArmY = R6_SHOULDER_PIVOT_Y - armTopOffset * (1 - tLeftArmScaleY) + rBack * 0.35;
      tRightArmY = R6_SHOULDER_PIVOT_Y - armTopOffset * (1 - tRightArmScaleY) + lBack * 0.35;

      // 머리·몸통·어깨를 한 덩어리로 바운스
      tBobY = -Math.abs(s) * 1.6;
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
  const { leftArm, rightArm, leftLeg, rightLeg, rig, headGroup } = avatar;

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

  rig.y = lerpNum(rig.y, tBobY, smooth);
  rig.rotation = lerpNum(rig.rotation, tRigRot, smooth);

  headGroup.y = lerpNum(headGroup.y, tHeadY, smooth);
  headGroup.rotation = lerpNum(headGroup.rotation, tHeadRot, smooth);
}
