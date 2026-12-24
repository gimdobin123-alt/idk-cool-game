// ===== 카드 선택 연출 상수 & 3종 타입별 디자인(저주 / 업그레이드 / 장애물) =====
const CARD_W = 252;
const CARD_H = 364;
const CARD_R = 20;
const CARD_GAP = 44;
const CARD_REST_Y = GAME_H * 0.52;

// 3개 슬롯 공통 내부 영역 (실루엣이 달라도 내부 배치는 깔끔하게 통일)
const SLOT_RECT = {
  x: -93,
  w: 186,
  titleY: -140,
  titleH: 40,
  imgY: -88,
  imgH: 142,
  descY: 66,
  descH: 78
};

// 타입별 컬러 테마 (제목·이미지·설명은 호출 시 주입)
const CARD_THEMES = {
  curse: {
    hw: 126,
    hh: 188,
    base: 0x0d0914,
    innerBg: 0x191028,
    outerStroke: 0x9333ea,
    innerStroke: 0x7e22ce,
    accentGlow: 0xc084fc,
    hoverStroke: 0xd8b4fe,
    flashColor: 0xf3e8ff,
    slotTitleFill: 0x24133d,
    slotTitleStroke: 0xa855f7,
    slotImgFill: 0x110920,
    slotImgStroke: 0x7e22ce,
    slotDescFill: 0x1a0f2c,
    slotDescStroke: 0x6b21a8,
    titleColor: '#f5f3ff',
    descColor: '#e9d5ff'
  },
  upgrade: {
    hw: 126,
    hh: 182,
    base: 0xf8fdff,
    innerBg: 0xeff9ff,
    outerStroke: 0x0ea5e9,
    innerStroke: 0x7dd3fc,
    accentGlow: 0x38bdf8,
    hoverStroke: 0x38bdf8,
    flashColor: 0xffffff,
    slotTitleFill: 0xdbf2ff,
    slotTitleStroke: 0x38bdf8,
    slotImgFill: 0xffffff,
    slotImgStroke: 0x7dd3fc,
    slotDescFill: 0xf0f9ff,
    slotDescStroke: 0x93d5fa,
    titleColor: '#0c4a6e',
    descColor: '#1e3a5f'
  },
  obstacle: {
    hw: 126,
    hh: 180,
    base: 0x111114,
    innerBg: 0x1d1619,
    outerStroke: 0xef4444,
    innerStroke: 0x991b1b,
    accentGlow: 0xf87171,
    hoverStroke: 0xf87171,
    flashColor: 0xfee2e2,
    slotTitleFill: 0x2f1015,
    slotTitleStroke: 0xef4444,
    slotImgFill: 0x120b0d,
    slotImgStroke: 0xdc2626,
    slotDescFill: 0x1f1114,
    slotDescStroke: 0x991b1b,
    titleColor: '#fef2f2',
    descColor: '#fecaca'
  }
};

// 현재 기본 미리보기: 3종 디자인을 한 번에 비교 (내용은 비워둠)
const EMPTY_CARDS = [
  { type: 'curse', title: '', imageKey: null, description: '' },
  { type: 'upgrade', title: '', imageKey: null, description: '' },
  { type: 'obstacle', title: '', imageKey: null, description: '' }
];

// ===== 다각형 & 클리핑 도우미 (Phaser WebGL/Canvas 공통 호환) =====
function tracePoly(gfx, pts) {
  gfx.beginPath();
  gfx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    gfx.lineTo(pts[i].x, pts[i].y);
  }
  gfx.closePath();
}

function mirrorPtsRightToLeft(rightPts) {
  const full = rightPts.slice();
  for (let i = rightPts.length - 2; i >= 1; i--) {
    full.push({ x: -rightPts[i].x, y: rightPts[i].y });
  }
  return full;
}

function offsetPts(pts, dx, dy) {
  return pts.map((p) => ({ x: p.x + dx, y: p.y + dy }));
}

function clipPolyVertical(pts, boundX, keepRight) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    const prev = pts[(i + pts.length - 1) % pts.length];
    const curIn = keepRight ? cur.x >= boundX : cur.x <= boundX;
    const prevIn = keepRight ? prev.x >= boundX : prev.x <= boundX;

    if (curIn !== prevIn) {
      const t = (boundX - prev.x) / (cur.x - prev.x);
      out.push({ x: boundX, y: prev.y + (cur.y - prev.y) * t });
    }
    if (curIn) out.push(cur);
  }
  return out;
}

function clipQuadToXRange(pts, xMin, xMax) {
  return clipPolyVertical(clipPolyVertical(pts, xMin, true), xMax, false);
}

// ===== 3종 카드 실루엣 좌표 생성 =====
// 1) 저주: 위아래 뾰족한 고딕 봉우리 + 오목한 모서리 + 잘록한 허리
function getCursePoints(hw, hh) {
  const cornerR = Math.min(28, hw * 0.22);
  const shoulderY = hh - 14;
  const crownW = Math.max(12, hw * 0.24);
  const waistIn = Math.min(8, hw * 0.065);
  const steps = 6;

  const right = [
    { x: 0, y: -hh },
    { x: crownW, y: -shoulderY + 1 },
    { x: hw - cornerR, y: -shoulderY }
  ];

  // 상단 우측 오목 코너
  for (let i = 1; i <= steps; i++) {
    const a = Math.PI - (Math.PI * 0.5) * (i / steps);
    right.push({
      x: hw + Math.cos(a) * cornerR,
      y: -shoulderY + Math.sin(a) * cornerR
    });
  }

  // 중앙 허리 오목 패임
  right.push({ x: hw, y: -24 });
  right.push({ x: hw - waistIn, y: 0 });
  right.push({ x: hw, y: 24 });

  // 하단 우측 오목 코너
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI * 0.5 - (Math.PI * 0.5) * (i / steps);
    right.push({
      x: hw + Math.cos(a) * cornerR,
      y: shoulderY + Math.sin(a) * cornerR
    });
  }

  right.push({ x: crownW, y: shoulderY - 1 });
  right.push({ x: 0, y: hh });

  return mirrorPtsRightToLeft(right);
}

// 2) 업그레이드: 상단이 부드럽게 솟은 아치형 돔 + 매끈한 하단 라운드
function getUpgradePoints(hw, hh) {
  const domeH = Math.min(38, hh * 0.21);
  const botR = Math.min(28, hw * 0.22);
  const domeSteps = 14;
  const cornerSteps = 8;
  const right = [];

  for (let i = 0; i <= domeSteps; i++) {
    const a = -Math.PI * 0.5 + (Math.PI * 0.5) * (i / domeSteps);
    right.push({
      x: Math.cos(a) * hw,
      y: -hh + domeH + Math.sin(a) * domeH
    });
  }

  for (let i = 0; i <= cornerSteps; i++) {
    const a = (Math.PI * 0.5) * (i / cornerSteps);
    right.push({
      x: hw - botR + Math.cos(a) * botR,
      y: hh - botR + Math.sin(a) * botR
    });
  }

  right.push({ x: 0, y: hh });
  return mirrorPtsRightToLeft(right);
}

// 3) 장애물: 45°로 굵게 깎은 각진 팔각 장갑판
function getObstaclePoints(hw, hh) {
  const cut = Math.min(24, hw * 0.19);
  const right = [
    { x: 0, y: -hh },
    { x: hw - cut, y: -hh },
    { x: hw, y: -hh + cut },
    { x: hw, y: hh - cut },
    { x: hw - cut, y: hh },
    { x: 0, y: hh }
  ];
  return mirrorPtsRightToLeft(right);
}

function getCardPoints(type, hw, hh) {
  if (type === 'curse') return getCursePoints(hw, hh);
  if (type === 'obstacle') return getObstaclePoints(hw, hh);
  return getUpgradePoints(hw, hh);
}

// ===== 장식 요소 드로잉 도우미 =====
function drawDiamond(gfx, cx, cy, rx, ry, fillColor, strokeColor = null, lineWidth = 1.5, alpha = 1) {
  tracePoly(gfx, [
    { x: cx, y: cy - ry },
    { x: cx + rx, y: cy },
    { x: cx, y: cy + ry },
    { x: cx - rx, y: cy }
  ]);
  gfx.fillStyle(fillColor, alpha);
  gfx.fillPath();
  if (strokeColor !== null) {
    gfx.lineStyle(lineWidth, strokeColor, alpha);
    gfx.strokePath();
  }
}

function drawSparkle(gfx, cx, cy, outerR, innerR, fillColor, alpha = 1) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (Math.PI * i) / 4;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  tracePoly(gfx, pts);
  gfx.fillStyle(fillColor, alpha);
  gfx.fillPath();
}

function drawHazardBar(gfx, xMin, xMax, yTop, yBot, stripeW, period, slant, bgColor, stripeColor) {
  gfx.fillStyle(bgColor, 1);
  gfx.fillRect(xMin, yTop, xMax - xMin, yBot - yTop);

  gfx.fillStyle(stripeColor, 1);
  const h = yBot - yTop;
  for (let x = xMin - h - period; x < xMax + period; x += period) {
    const clipped = clipQuadToXRange(
      [
        { x: x + slant, y: yTop },
        { x: x + slant + stripeW, y: yTop },
        { x: x + stripeW, y: yBot },
        { x: x, y: yBot }
      ],
      xMin,
      xMax
    );
    if (clipped.length >= 3) {
      tracePoly(gfx, clipped);
      gfx.fillPath();
    }
  }
}

// ===== 뒷면 디자인 (타입별 3종) =====
function drawCurseBack(gfx, theme, outerPts, innerPts) {
  tracePoly(gfx, outerPts);
  gfx.fillStyle(theme.base, 1);
  gfx.fillPath();
  gfx.lineStyle(5, theme.outerStroke, 1);
  gfx.strokePath();

  tracePoly(gfx, innerPts);
  gfx.fillStyle(theme.innerBg, 1);
  gfx.fillPath();
  gfx.lineStyle(2, theme.innerStroke, 0.9);
  gfx.strokePath();

  // 은은한 교차 룬 라인
  gfx.lineStyle(1.3, theme.outerStroke, 0.22);
  gfx.beginPath();
  gfx.moveTo(-88, -120);
  gfx.lineTo(88, 120);
  gfx.moveTo(88, -120);
  gfx.lineTo(-88, 120);
  gfx.moveTo(0, -148);
  gfx.lineTo(0, 148);
  gfx.moveTo(-90, 0);
  gfx.lineTo(90, 0);
  gfx.strokePath();

  // 중앙 보라 마법진 원 & 뾰족한 다이아 인장
  gfx.lineStyle(2.5, theme.accentGlow, 0.72);
  gfx.strokeCircle(0, 0, 62);
  gfx.lineStyle(1.5, theme.outerStroke, 0.55);
  gfx.strokeCircle(0, 0, 48);

  drawDiamond(gfx, 0, 0, 28, 52, 0x2e1065, theme.accentGlow, 2.2);
  drawDiamond(gfx, 0, 0, 12, 24, theme.accentGlow, null, 0, 0.9);

  // 상·하단 보라 룬 크리스탈
  drawDiamond(gfx, 0, -156, 7, 11, theme.accentGlow, theme.base, 1.5);
  drawDiamond(gfx, 0, 156, 7, 11, theme.accentGlow, theme.base, 1.5);
}

function drawUpgradeBack(gfx, theme, outerPts, innerPts) {
  tracePoly(gfx, outerPts);
  gfx.fillStyle(theme.outerStroke, 1);
  gfx.fillPath();
  gfx.lineStyle(5, 0xffffff, 0.95);
  gfx.strokePath();

  tracePoly(gfx, innerPts);
  gfx.fillStyle(0x38bdf8, 1);
  gfx.fillPath();
  gfx.lineStyle(2.5, 0xe0f2fe, 0.95);
  gfx.strokePath();

  // 밝은 사선 광선 패턴
  gfx.lineStyle(8, 0xffffff, 0.14);
  for (let offset = -100; offset <= 100; offset += 40) {
    gfx.beginPath();
    gfx.moveTo(offset - 28, -110);
    gfx.lineTo(offset + 28, 110);
    gfx.strokePath();
  }

  // 중앙 흰색 동심원 & 하늘-흰빛 별 엠블럼
  gfx.fillStyle(0xe0f2fe, 0.3);
  gfx.fillCircle(0, -6, 62);
  gfx.lineStyle(2.5, 0xffffff, 0.95);
  gfx.strokeCircle(0, -6, 52);

  drawSparkle(gfx, 0, -6, 44, 15, 0xffffff, 0.96);
  drawSparkle(gfx, 0, -6, 21, 8, 0x0ea5e9, 0.9);

  // 상단 돔 포인트 스파클
  drawSparkle(gfx, 0, -148, 11, 4, 0xffffff, 0.95);
  drawSparkle(gfx, -56, -118, 6, 2.2, 0xe0f2fe, 0.9);
  drawSparkle(gfx, 56, -118, 6, 2.2, 0xe0f2fe, 0.9);
}

function drawObstacleBack(gfx, theme, outerPts, innerPts) {
  tracePoly(gfx, outerPts);
  gfx.fillStyle(theme.base, 1);
  gfx.fillPath();
  gfx.lineStyle(5, theme.outerStroke, 1);
  gfx.strokePath();

  tracePoly(gfx, innerPts);
  gfx.fillStyle(theme.innerBg, 1);
  gfx.fillPath();
  gfx.lineStyle(2.2, theme.innerStroke, 0.95);
  gfx.strokePath();

  // 상·하단 빨강/검정 사선 경고 띠
  drawHazardBar(gfx, -94, 94, -158, -144, 12, 24, 9, 0x111114, 0xdc2626);
  drawHazardBar(gfx, -94, 94, 144, 158, 12, 24, 9, 0x111114, 0xdc2626);

  // 중앙 붉은 조준 타깃 마름모
  gfx.lineStyle(1.8, theme.outerStroke, 0.3);
  gfx.beginPath();
  gfx.moveTo(-88, 0);
  gfx.lineTo(88, 0);
  gfx.moveTo(0, -108);
  gfx.lineTo(0, 108);
  gfx.strokePath();

  drawDiamond(gfx, 0, 0, 50, 50, 0x2b0d12, theme.outerStroke, 3);
  drawDiamond(gfx, 0, 0, 26, 26, 0x111114, 0xf87171, 2);
  gfx.fillStyle(theme.outerStroke, 1);
  gfx.fillCircle(0, 0, 8);

  // 네 모서리 볼트
  [
    { x: -94, y: -124 },
    { x: 94, y: -124 },
    { x: -94, y: 124 },
    { x: 94, y: 124 }
  ].forEach((pt) => {
    gfx.fillStyle(0x450a0a, 1);
    gfx.fillCircle(pt.x, pt.y, 4.5);
    gfx.lineStyle(1.4, theme.accentGlow, 0.85);
    gfx.strokeCircle(pt.x, pt.y, 4.5);
  });
}

// ===== 앞면 디자인 (타입별 3종, 제목/이미지/설명 빈 슬롯 포함) =====
function drawCurseFront(gfx, theme, outerPts, innerPts) {
  tracePoly(gfx, outerPts);
  gfx.fillStyle(theme.base, 1);
  gfx.fillPath();
  gfx.lineStyle(5, theme.outerStroke, 1);
  gfx.strokePath();

  tracePoly(gfx, innerPts);
  gfx.fillStyle(theme.innerBg, 1);
  gfx.fillPath();
  gfx.lineStyle(1.8, theme.innerStroke, 0.85);
  gfx.strokePath();

  // 슬롯 3개 (제목 / 이미지 / 설명)
  gfx.fillStyle(theme.slotTitleFill, 1);
  gfx.lineStyle(2, theme.slotTitleStroke, 0.95);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.titleY, SLOT_RECT.w, SLOT_RECT.titleH, 8);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.titleY, SLOT_RECT.w, SLOT_RECT.titleH, 8);

  gfx.fillStyle(theme.slotImgFill, 1);
  gfx.lineStyle(2, theme.slotImgStroke, 0.95);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.imgY, SLOT_RECT.w, SLOT_RECT.imgH, 10);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.imgY, SLOT_RECT.w, SLOT_RECT.imgH, 10);

  // 이미지 슬롯 내부 은은한 룬 원 가이드
  const imgCy = SLOT_RECT.imgY + SLOT_RECT.imgH * 0.5;
  gfx.lineStyle(1.5, theme.outerStroke, 0.25);
  gfx.strokeCircle(0, imgCy, 44);
  drawDiamond(gfx, 0, imgCy, 34, 48, 0x3b0764, theme.accentGlow, 1, 0.2);

  gfx.fillStyle(theme.slotDescFill, 1);
  gfx.lineStyle(1.6, theme.slotDescStroke, 0.9);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.descY, SLOT_RECT.w, SLOT_RECT.descH, 9);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.descY, SLOT_RECT.w, SLOT_RECT.descH, 9);

  // 상·하단 봉우리 보라 룬 크리스탈
  drawDiamond(gfx, 0, -162, 6.5, 10, theme.accentGlow, theme.base, 1.4);
  drawDiamond(gfx, 0, 162, 6.5, 10, theme.accentGlow, theme.base, 1.4);
}

function drawUpgradeFront(gfx, theme, outerPts, innerPts) {
  tracePoly(gfx, outerPts);
  gfx.fillStyle(theme.base, 1);
  gfx.fillPath();
  gfx.lineStyle(5, theme.outerStroke, 1);
  gfx.strokePath();

  tracePoly(gfx, innerPts);
  gfx.fillStyle(theme.innerBg, 1);
  gfx.fillPath();
  gfx.lineStyle(2, theme.innerStroke, 0.95);
  gfx.strokePath();

  // 상단 돔 유리 광택 아크 라인
  gfx.lineStyle(3, 0xffffff, 0.85);
  gfx.beginPath();
  gfx.moveTo(-64, -156);
  gfx.lineTo(64, -156);
  gfx.strokePath();

  // 슬롯 3개 (제목 / 이미지 / 설명)
  gfx.fillStyle(theme.slotTitleFill, 1);
  gfx.lineStyle(2, theme.slotTitleStroke, 0.95);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.titleY, SLOT_RECT.w, SLOT_RECT.titleH, 14);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.titleY, SLOT_RECT.w, SLOT_RECT.titleH, 14);

  gfx.fillStyle(theme.slotImgFill, 1);
  gfx.lineStyle(2, theme.slotImgStroke, 0.95);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.imgY, SLOT_RECT.w, SLOT_RECT.imgH, 18);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.imgY, SLOT_RECT.w, SLOT_RECT.imgH, 18);

  // 이미지 슬롯 내부 맑은 하늘빛 후광
  const imgCy = SLOT_RECT.imgY + SLOT_RECT.imgH * 0.5;
  gfx.fillStyle(0xe0f2fe, 0.7);
  gfx.fillCircle(0, imgCy, 48);
  gfx.lineStyle(1.5, 0x7dd3fc, 0.45);
  gfx.strokeCircle(0, imgCy, 48);

  gfx.fillStyle(theme.slotDescFill, 1);
  gfx.lineStyle(1.8, theme.slotDescStroke, 0.95);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.descY, SLOT_RECT.w, SLOT_RECT.descH, 14);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.descY, SLOT_RECT.w, SLOT_RECT.descH, 14);

  // 상단 돔 & 하단 모서리 반짝이 스파클
  drawSparkle(gfx, 0, -162, 10, 3.6, theme.outerStroke, 0.95);
  drawSparkle(gfx, -78, -148, 5, 1.9, theme.accentGlow, 0.85);
  drawSparkle(gfx, 78, -148, 5, 1.9, theme.accentGlow, 0.85);
  drawSparkle(gfx, 0, 160, 7, 2.5, theme.accentGlow, 0.85);
}

function drawObstacleFront(gfx, theme, outerPts, innerPts) {
  tracePoly(gfx, outerPts);
  gfx.fillStyle(theme.base, 1);
  gfx.fillPath();
  gfx.lineStyle(5, theme.outerStroke, 1);
  gfx.strokePath();

  tracePoly(gfx, innerPts);
  gfx.fillStyle(theme.innerBg, 1);
  gfx.fillPath();
  gfx.lineStyle(1.8, theme.innerStroke, 0.95);
  gfx.strokePath();

  // 상·하단 사선 경고 띠
  drawHazardBar(gfx, -94, 94, -161, -149, 11, 22, 8, 0x111114, 0xdc2626);
  drawHazardBar(gfx, -94, 94, 150, 162, 11, 22, 8, 0x111114, 0xdc2626);

  // 슬롯 3개 (제목 / 이미지 / 설명)
  gfx.fillStyle(theme.slotTitleFill, 1);
  gfx.lineStyle(2, theme.slotTitleStroke, 1);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.titleY, SLOT_RECT.w, SLOT_RECT.titleH, 5);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.titleY, SLOT_RECT.w, SLOT_RECT.titleH, 5);

  gfx.fillStyle(theme.slotImgFill, 1);
  gfx.lineStyle(2, theme.slotImgStroke, 1);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.imgY, SLOT_RECT.w, SLOT_RECT.imgH, 6);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.imgY, SLOT_RECT.w, SLOT_RECT.imgH, 6);

  // 이미지 슬롯 네 모서리 타깃 L-브래킷
  const lx = SLOT_RECT.x + 10;
  const rx = SLOT_RECT.x + SLOT_RECT.w - 10;
  const ty = SLOT_RECT.imgY + 10;
  const by = SLOT_RECT.imgY + SLOT_RECT.imgH - 10;
  const bl = 13;
  gfx.lineStyle(2.2, theme.accentGlow, 0.65);
  gfx.beginPath();
  gfx.moveTo(lx, ty + bl); gfx.lineTo(lx, ty); gfx.lineTo(lx + bl, ty);
  gfx.moveTo(rx - bl, ty); gfx.lineTo(rx, ty); gfx.lineTo(rx, ty + bl);
  gfx.moveTo(lx, by - bl); gfx.lineTo(lx, by); gfx.lineTo(lx + bl, by);
  gfx.moveTo(rx - bl, by); gfx.lineTo(rx, by); gfx.lineTo(rx, by - bl);
  gfx.strokePath();

  gfx.fillStyle(theme.slotDescFill, 1);
  gfx.lineStyle(1.8, theme.slotDescStroke, 0.95);
  gfx.fillRoundedRect(SLOT_RECT.x, SLOT_RECT.descY, SLOT_RECT.w, SLOT_RECT.descH, 5);
  gfx.strokeRoundedRect(SLOT_RECT.x, SLOT_RECT.descY, SLOT_RECT.w, SLOT_RECT.descH, 5);

  // 좌우 상·하 볼트 장식
  [
    { x: -106, y: -154 },
    { x: 106, y: -154 },
    { x: -106, y: 156 },
    { x: 106, y: 156 }
  ].forEach((pt) => {
    gfx.fillStyle(0x2b0d12, 1);
    gfx.fillCircle(pt.x, pt.y, 3.6);
    gfx.lineStyle(1.2, theme.outerStroke, 0.9);
    gfx.strokeCircle(pt.x, pt.y, 3.6);
  });
}

// ===== 카드 비주얼 생성 =====
function buildCardVisual(scene, data, index, total, targetX, onPick) {
  const cardType = CARD_THEMES[data.type] ? data.type : 'upgrade';
  const baseTheme = CARD_THEMES[cardType];
  const theme = data.accent ? { ...baseTheme, outerStroke: data.accent } : baseTheme;

  const startTilt = index === 0 ? -9 : index === 2 ? 9 : -4;
  const outerPts = getCardPoints(cardType, theme.hw, theme.hh);
  const innerPts = getCardPoints(cardType, theme.hw - 10, theme.hh - 10);
  const hoverPts = getCardPoints(cardType, theme.hw + 4, theme.hh + 4);

  const container = scene.add.container(targetX, -300);
  container.setAngle(startTilt);
  container.setScale(0.92, 1.08);

  // 착지/뒤집기 시 밖으로 퍼지는 타입 색상 광원
  const haloGfx = scene.add.graphics();
  tracePoly(haloGfx, outerPts);
  haloGfx.lineStyle(6, theme.accentGlow, 1);
  haloGfx.strokePath();
  haloGfx.setAlpha(0);

  const floatGroup = scene.add.container(0, 0);

  // 실루엣에 맞춘 카드 그림자
  const shadowGfx = scene.add.graphics();
  tracePoly(shadowGfx, offsetPts(outerPts, 4, 14));
  shadowGfx.fillStyle(0x0f172a, 0.36);
  shadowGfx.fillPath();

  // 카드 뒷면
  const backGroup = scene.add.container(0, 0);
  const backGfx = scene.add.graphics();
  if (cardType === 'curse') drawCurseBack(backGfx, theme, outerPts, innerPts);
  else if (cardType === 'obstacle') drawObstacleBack(backGfx, theme, outerPts, innerPts);
  else drawUpgradeBack(backGfx, theme, outerPts, innerPts);
  backGroup.add(backGfx);

  // 카드 앞면 (제목 / 이미지 / 설명 빈 슬롯)
  const frontGroup = scene.add.container(0, 0);
  frontGroup.setVisible(false);

  const frontGfx = scene.add.graphics();
  if (cardType === 'curse') drawCurseFront(frontGfx, theme, outerPts, innerPts);
  else if (cardType === 'obstacle') drawObstacleFront(frontGfx, theme, outerPts, innerPts);
  else drawUpgradeFront(frontGfx, theme, outerPts, innerPts);

  const titleText = scene.add
    .text(0, SLOT_RECT.titleY + SLOT_RECT.titleH * 0.5, data.title || '', {
      fontFamily: '"Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: theme.titleColor,
      align: 'center'
    })
    .setOrigin(0.5);

  const imageSlot = scene.add.container(0, SLOT_RECT.imgY + SLOT_RECT.imgH * 0.5);
  if (data.imageKey && scene.textures.exists(data.imageKey)) {
    const img = scene.add.image(0, 0, data.imageKey);
    const fitScale = Math.min(166 / img.width, 122 / img.height);
    img.setScale(fitScale);
    imageSlot.add(img);
  }

  const descText = scene.add
    .text(0, SLOT_RECT.descY + SLOT_RECT.descH * 0.5, data.description || '', {
      fontFamily: '"Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
      fontSize: '14px',
      color: theme.descColor,
      align: 'center',
      lineSpacing: 4,
      wordWrap: { width: 170 }
    })
    .setOrigin(0.5);

  const hoverRing = scene.add.graphics();
  tracePoly(hoverRing, hoverPts);
  hoverRing.lineStyle(4, theme.hoverStroke, 1);
  hoverRing.strokePath();
  hoverRing.setAlpha(0);

  frontGroup.add([frontGfx, titleText, imageSlot, descText, hoverRing]);

  // 뒤집기·선택 반짝임 플래시 (카드 실루엣과 동일)
  const flashGfx = scene.add.graphics();
  tracePoly(flashGfx, outerPts);
  flashGfx.fillStyle(theme.flashColor, 1);
  flashGfx.fillPath();
  flashGfx.setAlpha(0);

  const hitZone = scene.add
    .rectangle(0, 0, theme.hw * 2, theme.hh * 2, 0x000000, 0)
    .setInteractive({ useHandCursor: true });

  floatGroup.add([shadowGfx, backGroup, frontGroup, flashGfx, hitZone]);
  container.add([haloGfx, floatGroup]);

  const card = {
    index,
    type: cardType,
    data,
    targetX,
    targetY: CARD_REST_Y,
    container,
    haloGfx,
    floatGroup,
    backGroup,
    frontGroup,
    titleText,
    imageSlot,
    descText,
    hoverRing,
    flashGfx,
    hitZone,
    ready: false,
    hovered: false
  };

  hitZone.on('pointerover', () => {
    if (!card.ready) return;
    card.hovered = true;
    scene.tweens.killTweensOf(card.container);
    scene.tweens.killTweensOf(card.hoverRing);
    scene.tweens.add({
      targets: card.container,
      y: card.targetY - 12,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 140,
      ease: 'Quad.easeOut'
    });
    scene.tweens.add({
      targets: card.hoverRing,
      alpha: 1,
      duration: 140,
      ease: 'Quad.easeOut'
    });
  });

  hitZone.on('pointerout', () => {
    if (!card.ready) return;
    card.hovered = false;
    scene.tweens.killTweensOf(card.container);
    scene.tweens.killTweensOf(card.hoverRing);
    scene.tweens.add({
      targets: card.container,
      y: card.targetY,
      scaleX: 1,
      scaleY: 1,
      duration: 160,
      ease: 'Quad.easeOut'
    });
    scene.tweens.add({
      targets: card.hoverRing,
      alpha: 0,
      duration: 160,
      ease: 'Quad.easeOut'
    });
  });

  hitZone.on('pointerdown', () => {
    if (!card.ready) return;
    onPick(card);
  });

  return card;
}
