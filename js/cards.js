// ===== 카드 선택 연출 상수 & 카드 비주얼 생성 =====
const CARD_W = 252;
const CARD_H = 364;
const CARD_R = 20;
const CARD_GAP = 44;
const CARD_REST_Y = GAME_H * 0.52;

const EMPTY_CARDS = [
  { title: '', imageKey: null, description: '', accent: 0x3b82f6 }, 
  { title: '', imageKey: null, description: '', accent: 0x3b82f6 },
  { title: '', imageKey: null, description: '', accent: 0x3b82f6 }
];

function buildCardVisual(scene, data, index, total, targetX, onPick) {
  const accent = data.accent ?? 0x3b82f6;
  const startTilt = index === 0 ? -9 : index === 2 ? 9 : -4;
  const halfW = CARD_W * 0.5;
  const halfH = CARD_H * 0.5;

  const container = scene.add.container(targetX, -280);
  container.setAngle(startTilt);
  container.setScale(0.92, 1.08);

  const haloGfx = scene.add.graphics();
  haloGfx.lineStyle(5, 0xfef08a, 1);
  haloGfx.strokeRoundedRect(-halfW, -halfH, CARD_W, CARD_H, CARD_R);
  haloGfx.setAlpha(0);

  const floatGroup = scene.add.container(0, 0);

  const shadowGfx = scene.add.graphics();
  shadowGfx.fillStyle(0x0f172a, 0.34);
  shadowGfx.fillRoundedRect(-halfW + 4, -halfH + 14, CARD_W, CARD_H, CARD_R);

  // 카드 뒷면
  const backGroup = scene.add.container(0, 0);
  const backGfx = scene.add.graphics();
  backGfx.fillStyle(0x1e293b, 1);
  backGfx.fillRoundedRect(-halfW, -halfH, CARD_W, CARD_H, CARD_R);
  backGfx.lineStyle(5, 0x94a3b8, 1);
  backGfx.strokeRoundedRect(-halfW, -halfH, CARD_W, CARD_H, CARD_R);

  backGfx.fillStyle(0x273549, 1);
  backGfx.fillRoundedRect(-halfW + 14, -halfH + 14, CARD_W - 28, CARD_H - 28, 13);
  backGfx.lineStyle(2, 0x64748b, 0.7);
  backGfx.strokeRoundedRect(-halfW + 14, -halfH + 14, CARD_W - 28, CARD_H - 28, 13);

  backGfx.lineStyle(1.5, 0x3b82f6, 0.16);
  for (let offset = -120; offset <= 120; offset += 28) {
    backGfx.beginPath();
    backGfx.moveTo(offset - 36, -halfH + 28);
    backGfx.lineTo(offset + 36, halfH - 28);
    backGfx.strokePath();
  }

  backGfx.fillStyle(0x334155, 1);
  backGfx.lineStyle(2.5, 0xfbbf24, 0.85);
  backGfx.beginPath();
  backGfx.moveTo(0, -42);
  backGfx.lineTo(30, 0);
  backGfx.lineTo(0, 42);
  backGfx.lineTo(-30, 0);
  backGfx.closePath();
  backGfx.fillPath();
  backGfx.strokePath();

  backGfx.fillStyle(0xfef08a, 0.85);
  backGfx.beginPath();
  backGfx.moveTo(0, -18);
  backGfx.lineTo(13, 0);
  backGfx.lineTo(0, 18);
  backGfx.lineTo(-13, 0);
  backGfx.closePath();
  backGfx.fillPath();

  backGroup.add(backGfx);

  // 카드 앞면 (제목 / 이미지 / 설명 3개 빈 슬롯)
  const frontGroup = scene.add.container(0, 0);
  frontGroup.setVisible(false);

  const frontGfx = scene.add.graphics();
  frontGfx.fillStyle(0xf8fafc, 1);
  frontGfx.fillRoundedRect(-halfW, -halfH, CARD_W, CARD_H, CARD_R);
  frontGfx.lineStyle(5, accent, 1);
  frontGfx.strokeRoundedRect(-halfW, -halfH, CARD_W, CARD_H, CARD_R);

  frontGfx.lineStyle(1.5, 0xffffff, 0.9);
  frontGfx.strokeRoundedRect(-halfW + 7, -halfH + 7, CARD_W - 14, CARD_H - 14, 15);

  frontGfx.fillStyle(0xeef2f7, 1);
  frontGfx.lineStyle(1.5, 0xcbd5e1, 1);
  frontGfx.fillRoundedRect(-106, -158, 212, 46, 11);
  frontGfx.strokeRoundedRect(-106, -158, 212, 46, 11);

  frontGfx.fillStyle(0xe2e8f0, 0.92);
  frontGfx.lineStyle(1.5, 0xcbd5e1, 1);
  frontGfx.fillRoundedRect(-106, -98, 212, 154, 14);
  frontGfx.strokeRoundedRect(-106, -98, 212, 154, 14);

  frontGfx.fillStyle(0xf1f5f9, 1);
  frontGfx.lineStyle(1.5, 0xcbd5e1, 1);
  frontGfx.fillRoundedRect(-106, 70, 212, 88, 12);
  frontGfx.strokeRoundedRect(-106, 70, 212, 88, 12);

  const titleText = scene.add
    .text(0, -135, data.title || '', {
      fontFamily: '"Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
      fontSize: '21px',
      fontStyle: 'bold',
      color: '#0f172a',
      align: 'center'
    })
    .setOrigin(0.5);

  const imageSlot = scene.add.container(0, -21);
  if (data.imageKey && scene.textures.exists(data.imageKey)) {
    const img = scene.add.image(0, 0, data.imageKey);
    const fitScale = Math.min(188 / img.width, 130 / img.height);
    img.setScale(fitScale);
    imageSlot.add(img);
  }

  const descText = scene.add
    .text(0, 114, data.description || '', {
      fontFamily: '"Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
      fontSize: '14px',
      color: '#334155',
      align: 'center',
      lineSpacing: 4,
      wordWrap: { width: 192 }
    })
    .setOrigin(0.5);

  const hoverRing = scene.add.graphics();
  hoverRing.lineStyle(4, 0xfbbf24, 1);
  hoverRing.strokeRoundedRect(-halfW - 3, -halfH - 3, CARD_W + 6, CARD_H + 6, CARD_R + 3);
  hoverRing.setAlpha(0);

  frontGroup.add([frontGfx, titleText, imageSlot, descText, hoverRing]);

  const flashGfx = scene.add.graphics();
  flashGfx.fillStyle(0xffffff, 1);
  flashGfx.fillRoundedRect(-halfW, -halfH, CARD_W, CARD_H, CARD_R);
  flashGfx.setAlpha(0);

  const hitZone = scene.add
    .rectangle(0, 0, CARD_W, CARD_H, 0x000000, 0)
    .setInteractive({ useHandCursor: true });

  floatGroup.add([shadowGfx, backGroup, frontGroup, flashGfx, hitZone]);
  container.add([haloGfx, floatGroup]);

  const card = {
    index,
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
