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
    landSquash: 0,
    jumpLegSide: 1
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
  const smooth = 1 - Math.exp(-20 * safeDt);

  if (avatar.lastDir !== facing) {
    avatar.lastDir = facing;
    applyR6Facing(avatar, facing);
  }

  const inAir = wz > 1.5;
  const isSide = facing === 'left' || facing === 'right';
  const sideSign = facing === 'right' ? -1 : 1;

  // 점프 순간 달리기 박자(또는 교대)에 맞춰 접힐 다리 방향 결정
  if (!avatar.wasInAir && inAir) {
    avatar.jumpLegSide = isMoving
      ? (Math.sin(avatar.walkPhase) >= 0 ? 1 : -1)
      : -avatar.jumpLegSide;
  }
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
  let tLeftArmX = isSide ? 0 : -R6_STUD * 1.5;
  let tRightArmX = isSide ? 0 : R6_STUD * 1.5;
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
  let tScaleX = 1;
  let tScaleY = 1;
  let tHeadY = R6_HEAD_Y;

  if (inAir && isSlamming) {
    tLeftArmRot = isSide ? sideSign * 2.5 : 2.8;
    tRightArmRot = isSide ? sideSign * 2.5 : -2.8;
    tScaleX = 1.12;
    tScaleY = 0.88;
  } else if (inAir) {
    if (isSide) {
      // 옆모습 점프: 양팔을 높게 벌리고 앞다리 접기 + 뒷다리 뻗기
      tRigRot = -sideSign * 0.08;
      tLeftArmRot = sideSign * 2.05;
      tRightArmRot = -sideSign * 1.90;
      tLeftArmY = R6_SHOULDER_PIVOT_Y - 1.5;
      tRightArmY = R6_SHOULDER_PIVOT_Y - 1.5;

      const tuckLeft = avatar.jumpLegSide >= 0;
      tLeftLegRot = tuckLeft ? -sideSign * 0.55 : sideSign * 0.42;
      tRightLegRot = tuckLeft ? sideSign * 0.42 : -sideSign * 0.55;
      tLeftLegY = R6_HIP_Y - (tuckLeft ? 2.6 : 0);
      tRightLegY = R6_HIP_Y - (tuckLeft ? 0 : 2.6);
      tLeftLegScaleY = tuckLeft ? 0.80 : 0.94;
      tRightLegScaleY = tuckLeft ? 0.94 : 0.80;
    } else {
      // 정면/후면 점프: 양팔을 수평보다 위(약 116°)로 활짝 들고 한쪽 다리 접기
      tLeftArmRot = 2.02;
      tRightArmRot = -2.02;
      tLeftArmY = R6_SHOULDER_PIVOT_Y - 1.5;
      tRightArmY = R6_SHOULDER_PIVOT_Y - 1.5;

      if (avatar.jumpLegSide >= 0) {
        tLeftLegRot = 0.42;
        tLeftLegY = R6_HIP_Y - 3.2;
        tLeftLegScaleY = 0.78;
        tRightLegRot = -0.10;
        tRightLegY = R6_HIP_Y + 0.4;
        tRightLegScaleY = 0.96;
        tRigRot = -0.06;
      } else {
        tRightLegRot = -0.42;
        tRightLegY = R6_HIP_Y - 3.2;
        tRightLegScaleY = 0.78;
        tLeftLegRot = 0.10;
        tLeftLegY = R6_HIP_Y + 0.4;
        tLeftLegScaleY = 0.96;
        tRigRot = 0.06;
      }
    }
    tScaleX = 0.96;
    tScaleY = 1.05;
  } else if (isMoving) {
    avatar.walkPhase += safeDt * 13.5;
    const s = Math.sin(avatar.walkPhase);
    const stride01 = (s + 1) * 0.5;
    const contactSquish = 1 - Math.abs(s);

    // 발 디딜 때 살짝 낮아지고, 뻗을 때 통통 튀는 달리기 바운스
    tBobY = 1.2 - Math.abs(s) * 4.8;
    tScaleX = 1 + contactSquish * 0.05;
    tScaleY = 1 - contactSquish * 0.05;
    tHeadY = R6_HEAD_Y + (0.4 - Math.abs(s) * 1.2);

    if (isSide) {
      // 옆모습 달리기: 진행 방향으로 몸을 기울이고 큰 보폭 + 뒷다리 접기
      tRigRot = -sideSign * 0.14;
      const legSwing = 0.90 * s;
      const armSwing = 0.96 * s;

      tLeftLegRot = legSwing;
      tRightLegRot = -legSwing;
      const leftBack = Math.max(0, -sideSign * Math.sin(tLeftLegRot));
      const rightBack = Math.max(0, -sideSign * Math.sin(tRightLegRot));
      tLeftLegY = R6_HIP_Y - leftBack * 2.2;
      tRightLegY = R6_HIP_Y - rightBack * 2.2;
      tLeftLegScaleY = 1 - leftBack * 0.14;
      tRightLegScaleY = 1 - rightBack * 0.14;

      tLeftArmRot = -armSwing;
      tRightArmRot = armSwing;
      const leftArmFwd = Math.max(0, sideSign * Math.sin(tLeftArmRot));
      const rightArmFwd = Math.max(0, sideSign * Math.sin(tRightArmRot));
      tLeftArmY = R6_SHOULDER_PIVOT_Y - leftArmFwd * 1.4;
      tRightArmY = R6_SHOULDER_PIVOT_Y - rightArmFwd * 1.4;
    } else {
      // 정면/후면 달리기: 상체 좌우 기울기 + 바깥 팔 벌림 / 앞 팔 스윙 + 다리 킥
      const isBack = facing === 'up';
      const inwardRot = isBack ? 0.22 : 0.42;
      const outwardRot = isBack ? 0.80 : 0.90;

      tRigRot = -0.13 * s;

      tLeftArmRot = lerpNum(outwardRot, -inwardRot, stride01);
      tRightArmRot = lerpNum(inwardRot, -outwardRot, stride01);
      tLeftArmScaleY = lerpNum(0.86, isBack ? 0.96 : 1.07, stride01);
      tRightArmScaleY = lerpNum(isBack ? 0.96 : 1.07, 0.86, stride01);
      tLeftArmY = R6_SHOULDER_PIVOT_Y + lerpNum(-1.6, 1.4, stride01);
      tRightArmY = R6_SHOULDER_PIVOT_Y + lerpNum(1.4, -1.6, stride01);
      tLeftArmX = -R6_STUD * 1.5 + stride01 * (isBack ? 1.0 : 2.6);
      tRightArmX = R6_STUD * 1.5 - (1 - stride01) * (isBack ? 1.0 : 2.6);

      const leftKick = Math.max(0, s);
      const rightKick = Math.max(0, -s);
      tLeftLegRot = 0.48 * leftKick;
      tRightLegRot = -0.48 * rightKick;
      tLeftLegY = R6_HIP_Y + (1 - leftKick) * 1.0 - leftKick * 3.2;
      tRightLegY = R6_HIP_Y + (1 - rightKick) * 1.0 - rightKick * 3.2;
      tLeftLegScaleY = 1.05 - leftKick * 0.27;
      tRightLegScaleY = 1.05 - rightKick * 0.27;
    }
  } else {
    const breath = Math.sin(time * 0.004);
    tBobY = breath * 0.6;
    tLeftArmRot = isSide ? 0 : 0.025 * breath;
    tRightArmRot = isSide ? 0 : -0.025 * breath;
  }

  if (avatar.landSquash > 0) {
    tScaleX += avatar.landSquash * 0.11;
    tScaleY -= avatar.landSquash * 0.11;
  }

  avatar.leftArm.rotation = lerpNum(avatar.leftArm.rotation, tLeftArmRot, smooth);
  avatar.rightArm.rotation = lerpNum(avatar.rightArm.rotation, tRightArmRot, smooth);
  avatar.leftLeg.rotation = lerpNum(avatar.leftLeg.rotation, tLeftLegRot, smooth);
  avatar.rightLeg.rotation = lerpNum(avatar.rightLeg.rotation, tRightLegRot, smooth);

  avatar.leftArm.x = lerpNum(avatar.leftArm.x, tLeftArmX, smooth);
  avatar.rightArm.x = lerpNum(avatar.rightArm.x, tRightArmX, smooth);
  avatar.leftArm.y = lerpNum(avatar.leftArm.y, tLeftArmY, smooth);
  avatar.rightArm.y = lerpNum(avatar.rightArm.y, tRightArmY, smooth);
  avatar.leftLeg.y = lerpNum(avatar.leftLeg.y, tLeftLegY, smooth);
  avatar.rightLeg.y = lerpNum(avatar.rightLeg.y, tRightLegY, smooth);

  avatar.leftArm.scaleY = lerpNum(avatar.leftArm.scaleY, tLeftArmScaleY, smooth);
  avatar.rightArm.scaleY = lerpNum(avatar.rightArm.scaleY, tRightArmScaleY, smooth);
  avatar.leftLeg.scaleY = lerpNum(avatar.leftLeg.scaleY, tLeftLegScaleY, smooth);
  avatar.rightLeg.scaleY = lerpNum(avatar.rightLeg.scaleY, tRightLegScaleY, smooth);

  avatar.rig.y = lerpNum(avatar.rig.y, tBobY, smooth);
  avatar.rig.rotation = lerpNum(avatar.rig.rotation, tRigRot, smooth);
  avatar.rig.scaleX = lerpNum(avatar.rig.scaleX, tScaleX, smooth);
  avatar.rig.scaleY = lerpNum(avatar.rig.scaleY, tScaleY, smooth);

  avatar.headGroup.y = lerpNum(avatar.headGroup.y, tHeadY, smooth);
}
