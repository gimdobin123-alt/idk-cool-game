// ===== 공통 보간 유틸 & 7x7 하이앵글 2.5D 맵 =====
function lerpNum(a, b, k) {
  return a + (b - a) * k;
}

const GAME_W = 1280;
const GAME_H = 720;
const GRID_SIZE = 7;

const BOARD_CFG = { 
  centerX: GAME_W * 0.5,
  topY: 110,
  boardH: 408,
  botW: 860,
  sTop: 0.72,
  sBot: 1.0,
  wallH: 148
};

function gridToScreen(gx, gy) {
  const u = gx / GRID_SIZE;
  const v = gy / GRID_SIZE;
  const invScale = lerpNum(1 / BOARD_CFG.sTop, 1 / BOARD_CFG.sBot, v);
  const scale = 1 / invScale;
  const p = (scale - BOARD_CFG.sTop) / (BOARD_CFG.sBot - BOARD_CFG.sTop);
  return {
    x: BOARD_CFG.centerX + (u - 0.5) * BOARD_CFG.botW * scale,
    y: BOARD_CFG.topY + p * BOARD_CFG.boardH,
    scale
  };
}

function traceQuad(ctx, p0, p1, p2, p3) {
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
}

function drawInsetTile(ctx, col, row, pad, fillStyle, strokeStyle = null, lineWidth = 1) {
  const p0 = gridToScreen(col + pad, row + pad);
  const p1 = gridToScreen(col + 1 - pad, row + pad);
  const p2 = gridToScreen(col + 1 - pad, row + 1 - pad);
  const p3 = gridToScreen(col + pad, row + 1 - pad);
  traceQuad(ctx, p0, p1, p2, p3);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  return { p0, p1, p2, p3 };
}

function buildArenaTexture(scene, key) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const tex = scene.textures.createCanvas(key, GAME_W, GAME_H);
  const ctx = tex.getContext();

  // 1) 하늘 그라데이션
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_H);
  skyGrad.addColorStop(0.00, '#1492e8');
  skyGrad.addColorStop(0.18, '#3aaaf4');
  skyGrad.addColorStop(0.36, '#84cff9');
  skyGrad.addColorStop(0.50, '#cde9fa');
  skyGrad.addColorStop(0.60, '#eef1f2');
  skyGrad.addColorStop(0.78, '#e1e5e8');
  skyGrad.addColorStop(1.00, '#cfd5dc');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  const horizonGlow = ctx.createRadialGradient(
    GAME_W * 0.5, 430, 80,
    GAME_W * 0.5, 430, 760
  );
  horizonGlow.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  horizonGlow.addColorStop(0.6, 'rgba(240, 248, 255, 0.08)');
  horizonGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  const backL = gridToScreen(0, 0);
  const backR = gridToScreen(GRID_SIZE, 0);
  const frontL = gridToScreen(0, GRID_SIZE);
  const frontR = gridToScreen(GRID_SIZE, GRID_SIZE);
  const cliffBottomY = frontL.y + BOARD_CFG.wallH;

  // 2) 절벽 아래 부유 그림자
  ctx.save();
  ctx.translate(BOARD_CFG.centerX, cliffBottomY + 24);
  ctx.scale(1, 0.032);
  const dropGrad = ctx.createRadialGradient(0, 0, 120, 0, 0, BOARD_CFG.botW * 0.52);
  dropGrad.addColorStop(0.0, 'rgba(42, 54, 72, 0.20)');
  dropGrad.addColorStop(0.65, 'rgba(42, 54, 72, 0.11)');
  dropGrad.addColorStop(1.0, 'rgba(42, 54, 72, 0)');
  ctx.fillStyle = dropGrad;
  ctx.beginPath();
  ctx.arc(0, 0, BOARD_CFG.botW * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(30, 44, 62, 0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.moveTo(backL.x, backL.y);
  ctx.lineTo(backR.x, backR.y);
  ctx.lineTo(frontR.x, frontR.y);
  ctx.lineTo(frontR.x, cliffBottomY);
  ctx.lineTo(frontL.x, cliffBottomY);
  ctx.lineTo(frontL.x, frontL.y);
  ctx.closePath();
  ctx.fillStyle = '#5c687c';
  ctx.fill();
  ctx.restore();

  // 3) 전면 세로 줄무늬 절벽 벽면
  for (let col = 0; col < GRID_SIZE; col++) {
    const p0 = gridToScreen(col, GRID_SIZE);
    const p1 = gridToScreen(col + 1, GRID_SIZE);
    const p2 = { x: p1.x, y: cliffBottomY };
    const p3 = { x: p0.x, y: cliffBottomY };

    const isDark = (col + (GRID_SIZE - 1)) % 2 === 0;
    const wallGrad = ctx.createLinearGradient(0, p0.y, 0, cliffBottomY);
    if (isDark) {
      wallGrad.addColorStop(0.0, '#6e7b90');
      wallGrad.addColorStop(0.55, '#5c687c');
      wallGrad.addColorStop(1.0, '#4b5669');
    } else {
      wallGrad.addColorStop(0.0, '#a1acbd');
      wallGrad.addColorStop(0.55, '#8d98aa');
      wallGrad.addColorStop(1.0, '#7a8698');
    }

    traceQuad(ctx, p0, p1, p2, p3);
    ctx.fillStyle = wallGrad;
    ctx.fill();

    if (col > 0) {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.strokeStyle = 'rgba(42, 52, 68, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  const topCrease = ctx.createLinearGradient(0, frontL.y, 0, frontL.y + 12);
  topCrease.addColorStop(0, 'rgba(30, 41, 59, 0.16)');
  topCrease.addColorStop(1, 'rgba(30, 41, 59, 0)');
  ctx.fillStyle = topCrease;
  ctx.fillRect(frontL.x, frontL.y, frontR.x - frontL.x, 12);

  ctx.beginPath();
  ctx.moveTo(frontL.x, frontL.y);
  ctx.lineTo(frontL.x, cliffBottomY);
  ctx.lineTo(frontR.x, cliffBottomY);
  ctx.lineTo(frontR.x, frontR.y);
  ctx.strokeStyle = 'rgba(54, 65, 82, 0.65)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 4) 7x7 상판 베벨 체커보드 타일
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const isDark = (col + row) % 2 === 0;

      const outerColor = isDark ? '#8c98ad' : '#aeb8c8';
      const outerSeam = isDark ? 'rgba(68, 79, 98, 0.42)' : 'rgba(92, 104, 124, 0.38)';
      drawInsetTile(ctx, col, row, 0, outerColor, outerSeam, 1.15);

      const grooveColor = isDark ? '#6f7b91' : '#8a95a8';
      const groove = drawInsetTile(ctx, col, row, 0.125, grooveColor);

      const innerColor = isDark ? '#7f8ca2' : '#9faabc';
      drawInsetTile(ctx, col, row, 0.175, innerColor);

      ctx.beginPath();
      ctx.moveTo(groove.p3.x, groove.p3.y);
      ctx.lineTo(groove.p2.x, groove.p2.y);
      ctx.lineTo(groove.p1.x, groove.p1.y);
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.15)' : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // 5) 대기 원근 광택 & 상판 외곽 하이라이트
  traceQuad(ctx, backL, backR, frontR, frontL);
  const haze = ctx.createLinearGradient(0, backL.y, 0, frontL.y);
  haze.addColorStop(0.0, 'rgba(224, 242, 254, 0.18)');
  haze.addColorStop(0.55, 'rgba(224, 242, 254, 0.04)');
  haze.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
  ctx.fillStyle = haze;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(frontL.x, frontL.y);
  ctx.lineTo(backL.x, backL.y);
  ctx.lineTo(backR.x, backR.y);
  ctx.lineTo(frontR.x, frontR.y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(frontL.x, frontL.y);
  ctx.lineTo(frontR.x, frontR.y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  tex.refresh();
}
