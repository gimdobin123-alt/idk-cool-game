// ===== 중앙 한 칸 뒤 빨간색 2.5D 원형 시작 버튼 + 원형 파티클 =====
function drawEllipseCylinder(gfx, rx, ry, height, fillColor, strokeColor, lineWidth = 1.6) {
  const steps = 28;
  gfx.clear();

  gfx.fillStyle(fillColor, 1);
  gfx.beginPath();
  gfx.moveTo(rx, -height);
  gfx.lineTo(rx, 0); 
  for (let i = 1; i <= steps; i++) {
    const a = (Math.PI * i) / steps;
    gfx.lineTo(Math.cos(a) * rx, Math.sin(a) * ry);
  }
  gfx.lineTo(-rx, -height);
  gfx.closePath();
  gfx.fillPath();

  gfx.lineStyle(lineWidth, strokeColor, 1);
  gfx.beginPath();
  gfx.moveTo(rx, -height);
  gfx.lineTo(rx, 0);
  for (let i = 1; i <= steps; i++) {
    const a = (Math.PI * i) / steps;
    gfx.lineTo(Math.cos(a) * rx, Math.sin(a) * ry);
  }
  gfx.lineTo(-rx, -height);
  gfx.strokePath();
}

function spawnButtonBurst(scene, x, y, floorDepth) {
  const outerRing = scene.add.ellipse(x, y, 30, 15, 0xef4444, 0.25);
  outerRing.setStrokeStyle(3.5, 0xfca5a5, 0.95);
  outerRing.setDepth(floorDepth + 1);
  scene.tweens.add({
    targets: outerRing,
    scaleX: 4.4,
    scaleY: 4.0,
    alpha: 0,
    duration: 380,
    ease: 'Cubic.easeOut',
    onComplete: () => outerRing.destroy()
  });

  const innerRing = scene.add.ellipse(x, y, 18, 9, 0xffffff, 0.55);
  innerRing.setDepth(floorDepth + 2);
  scene.tweens.add({
    targets: innerRing,
    scaleX: 3.0,
    scaleY: 2.7,
    alpha: 0,
    duration: 240,
    ease: 'Quad.easeOut',
    onComplete: () => innerRing.destroy()
  });

  const palette = [0xef4444, 0xf87171, 0xfca5a5, 0xffffff];
  const count = 14;

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.18, 0.18);
    const dist = Phaser.Math.FloatBetween(54, 108);
    const lift = Phaser.Math.FloatBetween(22, 62);
    const radius = Phaser.Math.FloatBetween(5, 11);
    const color = palette[i % palette.length];
    const duration = Phaser.Math.Between(340, 500);

    const dot = scene.add.circle(x, y, radius, color, 1);
    dot.setDepth(150);
    dot.setStrokeStyle(1.2, 0x7f1d1d, color === 0xffffff ? 0.2 : 0.35);

    scene.tweens.add({
      targets: dot,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist * 0.55 - lift * 0.35,
      scaleX: 0.1,
      scaleY: 0.1,
      alpha: 0,
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => dot.destroy()
    });
  }
}

function createStartButton(scene, gx, gy) {
  const proj = gridToScreen(gx, gy);
  const tileW = gridToScreen(gx + 0.5, gy).x - gridToScreen(gx - 0.5, gy).x;
  const tileH = gridToScreen(gx, gy + 0.5).y - gridToScreen(gx, gy - 0.5).y;

  const baseRx = tileW * 0.33;
  const baseRy = tileH * 0.33;
  const capRx = baseRx * 0.78;
  const capRy = baseRy * 0.78;
  const baseH = 5;
  const capLift = 11;

  const container = scene.add.container(proj.x, proj.y);
  container.setDepth(20 + gy * 10);

  const pulseRing = scene.add.ellipse(0, 2, baseRx * 2.15, baseRy * 2.15, 0xef4444, 0.22);
  pulseRing.setStrokeStyle(2.5, 0xfca5a5, 0.9);

  const contactShadow = scene.add.ellipse(0, 3, baseRx * 2.2, baseRy * 2.15, 0x0f172a, 0.28);

  const baseSide = scene.add.graphics();
  drawEllipseCylinder(baseSide, baseRx, baseRy, baseH, 0x334155, 0x1e293b, 1.8);
  const baseTop = scene.add
    .ellipse(0, -baseH, baseRx * 2, baseRy * 2, 0x475569, 1)
    .setStrokeStyle(1.8, 0x1e293b);

  const capGroup = scene.add.container(0, -baseH);
  const capSide = scene.add.graphics();

  const capTop = scene.add
    .ellipse(0, -capLift, capRx * 2, capRy * 2, 0xef4444, 1)
    .setStrokeStyle(1.8, 0x7f1d1d);
  const capInner = scene.add
    .ellipse(0, -capLift, capRx * 1.5, capRy * 1.42, 0xf87171, 0.65)
    .setStrokeStyle(1.2, 0xfee2e2, 0.85);
  const capSheen = scene.add.ellipse(
    -capRx * 0.12,
    -capLift - capRy * 0.28,
    capRx * 0.95,
    capRy * 0.42,
    0xffffff,
    0.34
  );
  const capFlash = scene.add.ellipse(0, -capLift, capRx * 2, capRy * 2, 0xffffff, 0);

  const setCapHeight = (h) => {
    const clampedH = Math.max(0.8, h);
    drawEllipseCylinder(capSide, capRx, capRy, clampedH, 0xb91c1c, 0x7f1d1d, 1.6);
    capTop.y = -clampedH;
    capInner.y = -clampedH;
    capSheen.y = -clampedH - capRy * 0.28;
    capFlash.y = -clampedH;
  };
  setCapHeight(capLift);

  capGroup.add([capSide, capTop, capInner, capSheen, capFlash]);
  container.add([pulseRing, contactShadow, baseSide, baseTop, capGroup]);

  return {
    gx,
    gy,
    x: proj.x,
    y: proj.y,
    baseH,
    capLift,
    pressState: { h: capLift },
    triggerRadius: 0.44,
    active: true,
    pressing: false,
    container,
    pulseRing,
    capGroup,
    capFlash,
    setCapHeight
  };
}
