// ===== 로블록스 R6 표준 비율 상수 (1 stud = 11px) =====
const R6_STUD = 11;
const R6_LIMB_H = R6_STUD * 2;                              // 22px
const R6_HIP_Y = -R6_LIMB_H;                                // -22px
const R6_TORSO_Y = -R6_LIMB_H * 1.5;                        // -33px
const R6_SHOULDER_PIVOT_Y = -R6_LIMB_H * 2 + R6_STUD * 0.5; // -38.5px
const R6_HEAD_SIZE = Math.round(R6_STUD * 1.27);            // 14px
const R6_HEAD_Y = -R6_LIMB_H * 2 - R6_HEAD_SIZE * 0.5;      // -51px
const R6_BACK_SHADE = 0.86;                                 // 뒤쪽으로 간 팔다리 음영 배율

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
    lastOrderKey: 'std',
    lastShadeKey: '1,1,1,1',
    walkPhase: 0,
    wasInAir: false,
    prevWz: 0,
    landSquash: 0,
    jumpLegSide: 1
  };
}

function setR6LimbOrder(avatar, orderKey, parts) {
  if (avatar.lastOrderKey === orderKey) return;
  avatar.lastOrderKey = orderKey;
  parts.forEach((part) => avatar.rig.bringToTop(part));
}

function setR6LimbShade(avatar, la, ra, ll, rl) {
  const key = `${la},${ra},${ll},${rl}`;
  if (avatar.lastShadeKey === key) return;
  avatar.lastShadeKey = key;
  const c = avatar.colors;
  avatar.leftArm.setFillStyle(shadeR6Hex(c.leftArm, la), 1);
  avatar.rightArm.setFillStyle(shadeR6Hex(c.rightArm, ra), 1);
  avatar.leftLeg.setFillStyle(shadeR6Hex(c.leftLeg, ll), 1);
  avatar.rightLeg.setFillStyle(shadeR6Hex(c.rightLeg, rl), 1);
}

function applyR6Facing(avatar, dir) {
  const { torso, leftArm, rightArm, leftLeg, rightLeg, headGroup, faceGfx, colors } = avatar;

  drawR6Face(faceGfx, dir);
  drawR6Torso(torso, dir, colors);
  avatar.lastOrderKey = '';
  avatar.lastShadeKey = '';

  if (dir === 'right') {
    leftArm.x = 0;
    rightArm.x = 0;
    leftLeg.x = 0;
    rightLeg.x = 0;
    setR6LimbOrder(avatar, 'side-r', [leftArm, leftLeg, torso, rightLeg, rightArm, headGroup]);
    setR6LimbShade(avatar, R6_BACK_SHADE, 1, R6_BACK_SHADE, 1);
    return;
  }

  if (dir === 'left') {
    leftArm.x = 0;
    rightArm.x = 0;
    leftLeg.x = 0;
    rightLeg.x = 0;
    setR6LimbOrder(avatar, 'side-l', [rightArm, rightLeg, torso, leftLeg, leftArm, headGroup]);
    setR6LimbShade(avatar, 1, R6_BACK_SHADE, 1, R6_BACK_SHADE);
    return;
  }

  leftArm.x = -R6_STUD * 1.5;
  rightArm.x = R6_STUD * 1.5;
  leftLeg.x = -R6_STUD * 0.5;
  rightLeg.x = R6_STUD * 0.5;
  setR6LimbOrder(avatar, 'std', [leftLeg, rightLeg, torso, leftArm, rightArm, headGroup]);
  setR6LimbShade(avatar, 1, 1, 1, 1);
}

function animateR6(avatar, dir, isMoving, wz, isSlamming = false, time = 0, dt = 0.016) {
  if (!avatar || !avatar.rig) return;

  const facing = (dir === 'up' || dir === 'down' || dir === 'left' || dir === 'right')
    ? dir
    : 'down';
  const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
  const smooth = 1 - Math.exp(-20 * safeDt);
  const fastSmooth = 1 - Math.exp(-28 * safeDt);

  if (avatar.lastDir !== facing) {
    avatar.lastDir = facing;
    applyR6Facing(avatar, facing);
  }

  const inAir = wz > 1.5;
  const velZ = (wz - avatar.prevWz) / safeDt;
  avatar.prevWz = wz;

  const isSide = facing === 'left' || facing === 'right';
  const fwd = facing === 'right' ? 1 : -1; // 오른쪽=+1, 왼쪽=-1

  // 이륙 순간 달리기 박자에 맞춰 앞/뒤 다리 교대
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
    avatar.landSquash = Math.max(0, avatar.landSquash - safeDt * 6.8);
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

  let tLeftArmScaleX = 1;
  let tRightArmScaleX = 1;
  let tLeftArmScaleY = 1;
  let tRightArmScaleY = 1;
  let tLeftLegScaleX = 1;
  let tRightLegScaleX = 1;
  let tLeftLegScaleY = 1;
  let tRightLegScaleY = 1;

  let tRigX = 0;
  let tBobY = 0;
  let tRigRot = 0;
  let tScaleX = 1;
  let tScaleY = 1;
  let tHeadY = R6_HEAD_Y;
  let tHeadRot = 0;

  const { leftArm, rightArm, leftLeg, rightLeg, torso, headGroup } = avatar;

  if (inAir && isSlamming) {
    if (isSide) {
      setR6LimbOrder(avatar, facing === 'right' ? 'side-r' : 'side-l',
        facing === 'right'
          ? [leftArm, leftLeg, torso, rightLeg, rightArm, headGroup]
          : [rightArm, rightLeg, torso, leftLeg, leftArm, headGroup]
      );
      setR6LimbShade(avatar, facing === 'right' ? R6_BACK_SHADE : 1, facing === 'right' ? 1 : R6_BACK_SHADE,
        facing === 'right' ? R6_BACK_SHADE : 1, facing === 'right' ? 1 : R6_BACK_SHADE);
      tLeftArmRot = -fwd * 2.5;
      tRightArmRot = -fwd * 2.5;
    } else {
      setR6LimbOrder(avatar, 'std', [leftLeg, rightLeg, torso, leftArm, rightArm, headGroup]);
      setR6LimbShade(avatar, 1, 1, 1, 1);
      tLeftArmRot = 2.8;
      tRightArmRot = -2.8;
    }
    tScaleX = 1.12;
    tScaleY = 0.88;
  } else if (inAir) {
    // 점프 3단계: 상승(velZ > 60) · 꼭대기(|velZ| <= 60) · 하강(velZ < -60)
    const isRising = velZ > 60;
    const isFalling = velZ < -60;
    const tuckLeft = avatar.jumpLegSide >= 0;

    if (isSide) {
      setR6LimbOrder(avatar, facing === 'right' ? 'side-r' : 'side-l',
        facing === 'right'
          ? [leftArm, leftLeg, torso, rightLeg, rightArm, headGroup]
          : [rightArm, rightLeg, torso, leftLeg, leftArm, headGroup]
      );
      setR6LimbShade(avatar,
        facing === 'right' ? R6_BACK_SHADE : 1,
        facing === 'right' ? 1 : R6_BACK_SHADE,
        facing === 'right' ? R6_BACK_SHADE : 1,
        facing === 'right' ? 1 : R6_BACK_SHADE
      );

      if (isFalling) {
        // 하강: 양팔을 위로 들어 바람을 잡는 자세 + 다리 아래로 뻗기
        const flutter = Math.sin(time * 0.024) * 0.07;
        tRigRot = fwd * 0.03;
        tLeftArmRot = -fwd * (2.2 + flutter);
        tRightArmRot = fwd * (1.85 - flutter);
        tLeftLegRot = -fwd * 0.16;
        tRightLegRot = fwd * 0.22;
        tLeftLegScaleY = 0.94;
        tRightLegScaleY = 1.04;
        tScaleX = 0.94;
        tScaleY = 1.06;
      } else {
        // 상승 / 꼭대기: 앞팔 높게 + 뒷팔 균형 + 한쪽 무릎 접은 도약 자세
        const peakLerp = isRising ? 0 : 1;
        tRigRot = fwd * lerpNum(0.10, 0.04, peakLerp);

        tLeftArmRot = tuckLeft
          ? -fwd * lerpNum(2.05, 1.85, peakLerp)
          : fwd * lerpNum(1.30, 1.55, peakLerp);
        tRightArmRot = tuckLeft
          ? fwd * lerpNum(1.30, 1.55, peakLerp)
          : -fwd * lerpNum(2.05, 1.85, peakLerp);

        tLeftLegRot = tuckLeft ? -fwd * lerpNum(0.54, 0.34, peakLerp) : fwd * lerpNum(0.46, 0.30, peakLerp);
        tRightLegRot = tuckLeft ? fwd * lerpNum(0.46, 0.30, peakLerp) : -fwd * lerpNum(0.54, 0.34, peakLerp);
        tLeftLegY = R6_HIP_Y - (tuckLeft ? 2.4 : 0.6);
        tRightLegY = R6_HIP_Y - (tuckLeft ? 0.6 : 2.4);
        tLeftLegScaleY = tuckLeft ? lerpNum(0.76, 0.86, peakLerp) : 1.0;
        tRightLegScaleY = tuckLeft ? 1.0 : lerpNum(0.76, 0.86, peakLerp);

        tScaleX = lerpNum(0.92, 0.98, peakLerp);
        tScaleY = lerpNum(1.09, 1.02, peakLerp);
      }
    } else {
      // 정면 / 후면 점프: 깔끔한 비대칭 도약 -> 꼭대기 부유 -> 하강 만세
      setR6LimbOrder(avatar, 'std', [leftLeg, rightLeg, torso, leftArm, rightArm, headGroup]);
      setR6LimbShade(avatar, 1, 1, 1, 1);

      if (isFalling) {
        const flutter = Math.sin(time * 0.025) * 0.08;
        tLeftArmRot = 2.34 + flutter;
        tRightArmRot = -2.34 - flutter;
        tLeftLegY = R6_HIP_Y + (tuckLeft ? -0.6 : 0.4);
        tRightLegY = R6_HIP_Y + (tuckLeft ? 0.4 : -0.6);
        tLeftLegScaleY = tuckLeft ? 0.92 : 1.04;
        tRightLegScaleY = tuckLeft ? 1.04 : 0.92;
        tScaleX = 0.94;
        tScaleY = 1.06;
      } else {
        const peakLerp = isRising ? 0 : 1;
        // 뻗은 다리 반대쪽 팔을 높게 들어 에너지감 있는 R6 도약 완성
        if (tuckLeft) {
          tRightArmRot = -lerpNum(2.26, 1.85, peakLerp);
          tLeftArmRot = lerpNum(1.50, 1.72, peakLerp);
          tLeftLegY = R6_HIP_Y - lerpNum(2.6, 1.5, peakLerp);
          tLeftLegScaleY = lerpNum(0.72, 0.84, peakLerp);
          tRightLegY = R6_HIP_Y + 0.5;
          tRightLegScaleY = lerpNum(1.04, 1.0, peakLerp);
          tRigRot = lerpNum(0.035, 0.015, peakLerp);
        } else {
          tLeftArmRot = lerpNum(2.26, 1.85, peakLerp);
          tRightArmRot = -lerpNum(1.50, 1.72, peakLerp);
          tRightLegY = R6_HIP_Y - lerpNum(2.6, 1.5, peakLerp);
          tRightLegScaleY = lerpNum(0.72, 0.84, peakLerp);
          tLeftLegY = R6_HIP_Y + 0.5;
          tLeftLegScaleY = lerpNum(1.04, 1.0, peakLerp);
          tRigRot = -lerpNum(0.035, 0.015, peakLerp);
        }
        tScaleX = lerpNum(0.92, 0.99, peakLerp);
        tScaleY = lerpNum(1.09, 1.02, peakLerp);
      }
    }
  } else if (isMoving) {
    avatar.walkPhase += safeDt * 12.8;
    const s = Math.sin(avatar.walkPhase); // +1: 왼다리 앞 / 오른팔 앞
    const c2 = Math.cos(avatar.walkPhase * 2); // 보폭마다 2번 바운스 (s=0일 때 +1, |s|=1일 때 -1)

    if (isSide) {
      // 옆모습 달리기: 6° 전방 기울기 + 엇갈린 팔다리 스윙 + 지면 접지 바운스
      setR6LimbOrder(avatar, facing === 'right' ? 'side-r' : 'side-l',
        facing === 'right'
          ? [leftArm, leftLeg, torso, rightLeg, rightArm, headGroup]
          : [rightArm, rightLeg, torso, leftLeg, leftArm, headGroup]
      );
      setR6LimbShade(avatar,
        facing === 'right' ? R6_BACK_SHADE : 1,
        facing === 'right' ? 1 : R6_BACK_SHADE,
        facing === 'right' ? R6_BACK_SHADE : 1,
        facing === 'right' ? 1 : R6_BACK_SHADE
      );

      const legSwing = 0.62 * s;
      const armSwing = 0.78 * s;

      tLeftLegRot = -fwd * legSwing;
      tRightLegRot = fwd * legSwing;
      tLeftArmRot = fwd * armSwing;
      tRightArmRot = -fwd * armSwing;

      // 회전된 사각형 상단 모서리가 골반에 예쁘게 물려 보이게 소폭 올림
      tLeftLegY = R6_HIP_Y - Math.abs(s) * 0.9;
      tRightLegY = R6_HIP_Y - Math.abs(s) * 0.9;

      // 뒤로 빠지는 다리는 살짝 짧게 접혀 속도감 보강
      tLeftLegScaleY = 1 - Math.max(0, -s) * 0.12;
      tRightLegScaleY = 1 - Math.max(0, s) * 0.12;

      // 앞으로 뻗는 팔은 약간 위/앞으로 힘있게 스윙
      tLeftArmY = R6_SHOULDER_PIVOT_Y - Math.max(0, -s) * 1.2;
      tRightArmY = R6_SHOULDER_PIVOT_Y - Math.max(0, s) * 1.2;

      // 착지/뻗음 시 낮아지고 중앙 통과 시 높아지는 리듬감 (발 위치는 그림자에 안정적으로 유지)
      tBobY = 1.4 - c2 * 2.2;
      tRigRot = fwd * (0.11 + c2 * 0.015);
      tHeadY = R6_HEAD_Y + c2 * 0.6;
      tHeadRot = -fwd * 0.05;
      tScaleX = 1 + (1 - c2) * 0.018;
      tScaleY = 1 - (1 - c2) * 0.018;
    } else {
      // 정면 / 후면 달리기: 앞뒤 원근(scaleX/Y) + 레이어 교체 + 음영 + 작은 체중 이동
      const isBack = facing === 'up';
      const leftFront = s >= 0;

      if (!isBack) {
        // 정면: 앞으로 나오는 팔다리 = 몸통 앞 & 밝음
        if (leftFront) {
          setR6LimbOrder(avatar, 'down-p', [rightLeg, leftArm, torso, leftLeg, rightArm, headGroup]);
          setR6LimbShade(avatar, R6_BACK_SHADE, 1, 1, R6_BACK_SHADE);
        } else {
          setR6LimbOrder(avatar, 'down-n', [leftLeg, rightArm, torso, rightLeg, leftArm, headGroup]);
          setR6LimbShade(avatar, 1, R6_BACK_SHADE, R6_BACK_SHADE, 1);
        }
      } else {
        // 후면: 앞으로(화면 안으로) 나가는 팔다리 = 몸통 뒤 & 어두움
        if (leftFront) {
          setR6LimbOrder(avatar, 'up-p', [leftLeg, rightArm, torso, rightLeg, leftArm, headGroup]);
          setR6LimbShade(avatar, 1, R6_BACK_SHADE, R6_BACK_SHADE, 1);
        } else {
          setR6LimbOrder(avatar, 'up-n', [rightLeg, leftArm, torso, leftLeg, rightArm, headGroup]);
          setR6LimbShade(avatar, R6_BACK_SHADE, 1, 1, R6_BACK_SHADE);
        }
      }

      const lDepth = isBack ? -s : s; // +1이면 화면 쪽(가까움), -1이면 안쪽(멂)
      const rDepth = -lDepth;

      // 다리: 가까운 쪽은 살짝 넓고 발이 들리며, 뒤쪽은 살짝 좁아져 입체감 형성
      const lKnee = Math.max(0, s);
      const rKnee = Math.max(0, -s);
      tLeftLegY = R6_HIP_Y - lKnee * 3.0;
      tRightLegY = R6_HIP_Y - rKnee * 3.0;
      tLeftLegScaleY = 0.94 - lKnee * 0.14 + Math.max(0, -s) * 0.04;
      tRightLegScaleY = 0.94 - rKnee * 0.14 + Math.max(0, s) * 0.04;
      tLeftLegScaleX = 1 + lDepth * 0.07;
      tRightLegScaleX = 1 + rDepth * 0.07;
      tLeftLegRot = 0.04 * lKnee;
      tRightLegRot = -0.04 * rKnee;

      // 팔: 어깨를 몸통에 딱 붙인 채 앞뒤 원근 + 아주 작은 자연 각도만 부여
      const lArmDepth = -lDepth; // 왼다리가 앞이면 오른팔이 앞
      const rArmDepth = lDepth;
      tLeftArmY = R6_SHOULDER_PIVOT_Y + lArmDepth * -1.8;
      tRightArmY = R6_SHOULDER_PIVOT_Y + rArmDepth * -1.8;
      tLeftArmScaleY = 0.96 + lArmDepth * 0.10;
      tRightArmScaleY = 0.96 + rArmDepth * 0.10;
      tLeftArmScaleX = 1 + lArmDepth * 0.06;
      tRightArmScaleX = 1 + rArmDepth * 0.06;
      tLeftArmRot = 0.09 + Math.max(0, -lArmDepth) * 0.07;
      tRightArmRot = -0.09 - Math.max(0, -rArmDepth) * 0.07;

      // 몸통은 꼿꼿하게 두고 아주 미세한 좌우 체중 이동과 통통한 반동만 부여
      tRigX = -s * 1.15;
      tRigRot = -s * 0.032;
      tBobY = -0.3 - c2 * 2.1; // 착지(+1.8) ~ 도약 통과(-2.4)
      tHeadY = R6_HEAD_Y + c2 * 0.55;
      tHeadRot = s * 0.025;
      tScaleX = 1 + (1 - c2) * 0.022;
      tScaleY = 1 - (1 - c2) * 0.022;
    }
  } else {
    // 대기 상태: 숨쉬기
    if (isSide) {
      setR6LimbOrder(avatar, facing === 'right' ? 'side-r' : 'side-l',
        facing === 'right'
          ? [leftArm, leftLeg, torso, rightLeg, rightArm, headGroup]
          : [rightArm, rightLeg, torso, leftLeg, leftArm, headGroup]
      );
      setR6LimbShade(avatar,
        facing === 'right' ? R6_BACK_SHADE : 1,
        facing === 'right' ? 1 : R6_BACK_SHADE,
        facing === 'right' ? R6_BACK_SHADE : 1,
        facing === 'right' ? 1 : R6_BACK_SHADE
      );
    } else {
      setR6LimbOrder(avatar, 'std', [leftLeg, rightLeg, torso, leftArm, rightArm, headGroup]);
      setR6LimbShade(avatar, 1, 1, 1, 1);
    }

    const breath = Math.sin(time * 0.004);
    tBobY = breath * 0.65;
    tLeftArmRot = isSide ? 0 : 0.025 * breath;
    tRightArmRot = isSide ? 0 : -0.025 * breath;
  }

  // 착지 스쿼시 + 팔이 살짝 퍼지며 충격 흡수
  if (avatar.landSquash > 0) {
    const sq = avatar.landSquash * avatar.landSquash;
    tScaleX += sq * 0.16;
    tScaleY -= sq * 0.16;
    if (!isSide && !inAir) {
      tLeftArmRot += sq * 0.34;
      tRightArmRot -= sq * 0.34;
    }
  }

  const limbSmooth = inAir ? fastSmooth : smooth;

  leftArm.rotation = lerpNum(leftArm.rotation, tLeftArmRot, limbSmooth);
  rightArm.rotation = lerpNum(rightArm.rotation, tRightArmRot, limbSmooth);
  leftLeg.rotation = lerpNum(leftLeg.rotation, tLeftLegRot, limbSmooth);
  rightLeg.rotation = lerpNum(rightLeg.rotation, tRightLegRot, limbSmooth);

  leftArm.x = lerpNum(leftArm.x, tLeftArmX, limbSmooth);
  rightArm.x = lerpNum(rightArm.x, tRightArmX, limbSmooth);
  leftArm.y = lerpNum(leftArm.y, tLeftArmY, limbSmooth);
  rightArm.y = lerpNum(rightArm.y, tRightArmY, limbSmooth);
  leftLeg.y = lerpNum(leftLeg.y, tLeftLegY, limbSmooth);
  rightLeg.y = lerpNum(rightLeg.y, tRightLegY, limbSmooth);

  leftArm.scaleX = lerpNum(leftArm.scaleX, tLeftArmScaleX, limbSmooth);
  rightArm.scaleX = lerpNum(rightArm.scaleX, tRightArmScaleX, limbSmooth);
  leftArm.scaleY = lerpNum(leftArm.scaleY, tLeftArmScaleY, limbSmooth);
  rightArm.scaleY = lerpNum(rightArm.scaleY, tRightArmScaleY, limbSmooth);

  leftLeg.scaleX = lerpNum(leftLeg.scaleX, tLeftLegScaleX, limbSmooth);
  rightLeg.scaleX = lerpNum(rightLeg.scaleX, tRightLegScaleX, limbSmooth);
  leftLeg.scaleY = lerpNum(leftLeg.scaleY, tLeftLegScaleY, limbSmooth);
  rightLeg.scaleY = lerpNum(rightLeg.scaleY, tRightLegScaleY, limbSmooth);

  avatar.rig.x = lerpNum(avatar.rig.x, tRigX, smooth);
  avatar.rig.y = lerpNum(avatar.rig.y, tBobY, smooth);
  avatar.rig.rotation = lerpNum(avatar.rig.rotation, tRigRot, smooth);
  avatar.rig.scaleX = lerpNum(avatar.rig.scaleX, tScaleX, limbSmooth);
  avatar.rig.scaleY = lerpNum(avatar.rig.scaleY, tScaleY, limbSmooth);

  headGroup.y = lerpNum(headGroup.y, tHeadY, smooth);
  headGroup.rotation = lerpNum(headGroup.rotation, tHeadRot, smooth);
}
