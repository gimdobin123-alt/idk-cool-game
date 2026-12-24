
// ===== 로블록스 R6 표준 비율 상수 (1 stud = 11px) =====
const R6_STUD = 11;
const R6_LIMB_H = R6_STUD * 2;                              // 22px 
const R6_HIP_Y = -R6_LIMB_H;                                // -22px
const R6_TORSO_Y = -R6_LIMB_H * 1.5;                        // -33px
const R6_SHOULDER_PIVOT_Y = -R6_LIMB_H * 2 + R6_STUD * 0.5; // -38.5px
const R6_HEAD_SIZE = Math.round(R6_STUD * 1.27);            // 14px
const R6_HEAD_Y = -R6_LIMB_H * 2 - R6_HEAD_SIZE * 0.5;      // -51px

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
    walkPhase: 0,
    wasInAir: false,
    landSquash: 0
  };
}

function applyR6Facing(avatar, dir) {
  const { rig, torso, leftArm, rightArm, leftLeg, rightLeg, headGroup, faceGfx, colors } = avatar;

  drawR6Face(faceGfx, dir);
  drawR6Torso(torso, dir, colors);

  if (dir === 'right' || dir === 'left') {
    leftArm.x = 0;
    rightArm.x = 0;
    leftLeg.x = 0;
    rightLeg.x = 0;

    const order = dir === 'right'
      ? [leftArm, leftLeg, torso, rightLeg, rightArm, headGroup]
      : [rightArm, rightLeg, torso, leftLeg, leftArm, headGroup];
    order.forEach((part) => rig.bringToTop(part));
    return;
  }

  leftArm.x = -R6_STUD * 1.5;
  rightArm.x = R6_STUD * 1.5;
  leftLeg.x = -R6_STUD * 0.5;
  rightLeg.x = R6_STUD * 0.5;

  [leftLeg, rightLeg, torso, leftArm, rightArm, headGroup].forEach((part) => rig.bringToTop(part));
}

function animateR6(avatar, dir, isMoving, wz, isSlamming = false, time = 0, dt = 0.016) {
  if (!avatar || !avatar.rig) return;

  const facing = (dir === 'up' || dir === 'down' || dir === 'left' || dir === 'right')
    ? dir
    : 'down';
  const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
  const smooth = 1 - Math.exp(-18 * safeDt);

  if (avatar.lastDir !== facing) {
    avatar.lastDir = facing;
    applyR6Facing(avatar, facing);
  }

  const inAir = wz > 1.5;
  const isSide = facing === 'left' || facing === 'right';
  const sideSign = facing === 'right' ? -1 : 1;

  if (avatar.wasInAir && !inAir) {
    avatar.landSquash = 1;
  }
  avatar.wasInAir = inAir;
  if (avatar.landSquash > 0) {
    avatar.landSquash = Math.max(0, avatar.landSquash - safeDt * 6.5);
  }

  let tLeftArmRot = 0;
  let tRightArmRot = 0;
  let tLeftLegRot = 0;
  let tRightLegRot = 0;
  let tLeftArmY = R6_SHOULDER_PIVOT_Y;
  let tRightArmY = R6_SHOULDER_PIVOT_Y;
  let tLeftLegY = R6_HIP_Y;
  let tRightLegY = R6_HIP_Y;
  let tLeftLegScaleY = 1;
  let tRightLegScaleY = 1;
  let tBobY = 0;
  let tScaleX = 1;
  let tScaleY = 1;

  if (inAir && isSlamming) {
    tLeftArmRot = isSide ? sideSign * 2.5 : 2.8;
    tRightArmRot = isSide ? sideSign * 2.5 : -2.8;
    tScaleX = 1.12;
    tScaleY = 0.88;
  } else if (inAir) {
    const armSpread = Math.PI / 4; // 45도 벌림
    if (isSide) {
      tLeftArmRot = sideSign * armSpread;
      tRightArmRot = -sideSign * armSpread;
      tLeftLegRot = -sideSign * 0.25;
      tRightLegRot = sideSign * 0.35;
    } else {
      tLeftArmRot = armSpread;
      tRightArmRot = -armSpread;
      tLeftLegRot = 0.1;
      tRightLegRot = -0.1;
      tLeftLegScaleY = 0.94;
      tRightLegScaleY = 0.94;
    }
    tScaleX = 0.97;
    tScaleY = 1.04;
  } else if (isMoving) {
    avatar.walkPhase += safeDt * 12;
    const s = Math.sin(avatar.walkPhase);

    if (isSide) {
      const swing = 0.65 * s;
      tLeftLegRot = swing;
      tRightLegRot = -swing;
      tLeftArmRot = -swing * 0.9;
      tRightArmRot = swing * 0.9;
      tBobY = -Math.abs(s) * 2.2;
    } else {
      tLeftLegY = R6_HIP_Y - Math.max(0, s) * 2.8;
      tRightLegY = R6_HIP_Y - Math.max(0, -s) * 2.8;
      tLeftLegScaleY = 1 - Math.max(0, s) * 0.1;
      tRightLegScaleY = 1 - Math.max(0, -s) * 0.1;
      tLeftArmY = R6_SHOULDER_PIVOT_Y + s * 1.4;
      tRightArmY = R6_SHOULDER_PIVOT_Y - s * 1.4;
      tLeftArmRot = 0.06 + s * 0.05;
      tRightArmRot = -0.06 + s * 0.05;
      tBobY = -Math.abs(s) * 1.8;
    }
  } else {
    const breath = Math.sin(time * 0.004);
    tBobY = breath * 0.6;
    tLeftArmRot = isSide ? 0 : 0.025 * breath;
    tRightArmRot = isSide ? 0 : -0.025 * breath;
  }

  if (avatar.landSquash > 0) {
    tScaleX += avatar.landSquash * 0.1;
    tScaleY -= avatar.landSquash * 0.1;
  }

  avatar.leftArm.rotation = lerpNum(avatar.leftArm.rotation, tLeftArmRot, smooth);
  avatar.rightArm.rotation = lerpNum(avatar.rightArm.rotation, tRightArmRot, smooth);
  avatar.leftLeg.rotation = lerpNum(avatar.leftLeg.rotation, tLeftLegRot, smooth);
  avatar.rightLeg.rotation = lerpNum(avatar.rightLeg.rotation, tRightLegRot, smooth);

  avatar.leftArm.y = lerpNum(avatar.leftArm.y, tLeftArmY, smooth);
  avatar.rightArm.y = lerpNum(avatar.rightArm.y, tRightArmY, smooth);
  avatar.leftLeg.y = lerpNum(avatar.leftLeg.y, tLeftLegY, smooth);
  avatar.rightLeg.y = lerpNum(avatar.rightLeg.y, tRightLegY, smooth);

  avatar.leftLeg.scaleY = lerpNum(avatar.leftLeg.scaleY, tLeftLegScaleY, smooth);
  avatar.rightLeg.scaleY = lerpNum(avatar.rightLeg.scaleY, tRightLegScaleY, smooth);

  avatar.rig.y = lerpNum(avatar.rig.y, tBobY, smooth);
  avatar.rig.scaleX = lerpNum(avatar.rig.scaleX, tScaleX, smooth);
  avatar.rig.scaleY = lerpNum(avatar.rig.scaleY, tScaleY, smooth);

  avatar.headGroup.y = R6_HEAD_Y + (isMoving && !inAir ? -Math.abs(Math.sin(avatar.walkPhase)) * 0.6 : 0);
}
