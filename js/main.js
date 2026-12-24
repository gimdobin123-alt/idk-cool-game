// ===== Phaser 메인 씬 =====
const ATTACK_TICK_SEC = 0.5;

class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  create() {
    buildArenaTexture(this, 'arenaMap');
    this.add.image(GAME_W * 0.5, GAME_H * 0.5, 'arenaMap').setDepth(0);

    this.startBtn = createStartButton(this, 3.5, 2.5);

    this.player = {
      gx: 3.5,
      gy: 3.5,
      wz: 0,
      vz: 0,
      dir: 'down',
      moveSpeed: 2.8,
      jumpVel: 360,
      gravity: 1050,
      margin: 0.28,
      avatarScale: 1.28
    };

    // 라운드 상태 (초기엔 라운드 밖 -> 상단 '...' 표시)
    this.inRound = false;
    this.roundEnding = false;
    this.attackTickAccum = 0;
    this.roundTickCount = 0;
    this.playerHitCooldown = 0;

    ObstacleManager.clearAll();
    ObstacleManager.enable('crater', true);
    ObstacleManager.enable('laser', true);
    ObstacleManager.enable('fence', true);

    this.initHudState();

    this.playerLocked = false;
    this.cardOverlay = null;
    this.cardItems = [];
    this.cardSelectActive = false;
    this.cardSelectReady = false;
    this.pendingTimers = [];

    this.avatar = createR6Avatar(this);
    this.syncAvatarTransform();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      W: Phaser.Input.Keyboard.KeyCodes.W,
      A: Phaser.Input.Keyboard.KeyCodes.A,
      S: Phaser.Input.Keyboard.KeyCodes.S,
      D: Phaser.Input.Keyboard.KeyCodes.D,
      SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
      R: Phaser.Input.Keyboard.KeyCodes.R,
      ONE: Phaser.Input.Keyboard.KeyCodes.ONE,
      TWO: Phaser.Input.Keyboard.KeyCodes.TWO,
      THREE: Phaser.Input.Keyboard.KeyCodes.THREE,
      FOUR: Phaser.Input.Keyboard.KeyCodes.FOUR,
      FIVE: Phaser.Input.Keyboard.KeyCodes.FIVE,
      SIX: Phaser.Input.Keyboard.KeyCodes.SIX,
      SEVEN: Phaser.Input.Keyboard.KeyCodes.SEVEN,
      EIGHT: Phaser.Input.Keyboard.KeyCodes.EIGHT,
      NINE: Phaser.Input.Keyboard.KeyCodes.NINE,
      ZERO: Phaser.Input.Keyboard.KeyCodes.ZERO
    });

    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT
    ]);
  }

  initHudState() {
    this.hud = {
      attacksRemaining: 60,
      maxAttacks: 60,
      revives: 1,
      hp: 100,
      maxHp: 100
    };
    updateAttackBarDOM(this.hud.attacksRemaining, this.inRound);
    updateLivesDOM(1 + this.hud.revives);
    updateHpDOM(this.hud.hp, this.hud.maxHp, this.hud.hp);
    setBottomHudDim(false);
  }

  setAttacksUI(remaining) {
    this.hud.attacksRemaining = Math.max(0, remaining);
    updateAttackBarDOM(this.hud.attacksRemaining, this.inRound);
  }

  setRevivesUI(revives) {
    const prevLives = 1 + this.hud.revives;
    this.hud.revives = Math.max(-1, revives);
    updateLivesDOM(1 + this.hud.revives, prevLives);
  }

  setHpUI(nextHp, nextMaxHp = this.hud.maxHp) {
    const prevHp = this.hud.hp;
    this.hud.maxHp = Math.max(25, nextMaxHp);
    this.hud.hp = Phaser.Math.Clamp(nextHp, 0, this.hud.maxHp);
    updateHpDOM(this.hud.hp, this.hud.maxHp, prevHp);
  }

  startRound(totalAttacks = 60) {
    this.inRound = true;
    this.roundEnding = false;
    this.attackTickAccum = 0;
    this.roundTickCount = 0;
    this.hud.maxAttacks = totalAttacks;
    this.setAttacksUI(totalAttacks);
  }

  endRound(clearObstacles = false) {
    this.inRound = false;
    this.roundEnding = false;
    this.attackTickAccum = 0;
    if (clearObstacles) {
      ObstacleManager.clearAll();
    }
    updateAttackBarDOM(this.hud.attacksRemaining, false);
  }

  stepAttackTick() {
    if (!this.inRound || this.roundEnding) return;

    this.setAttacksUI(this.hud.attacksRemaining - 1);
    ObstacleManager.onAttackTick(this, {
      tick: this.roundTickCount,
      attacksRemaining: this.hud.attacksRemaining,
      player: this.player
    });
    this.roundTickCount += 1;

    if (this.hud.attacksRemaining <= 0) {
      this.roundEnding = true;
    }
  }

  takeDamage(amount) {
    if (this.playerHitCooldown > 0 || amount <= 0) return false;

    const nextHp = this.hud.hp - amount;
    this.playerHitCooldown = 0.45;
    this.cameras.main.shake(110, 0.0045);

    if (nextHp <= 0) {
      if (this.hud.revives > 0) {
        this.setRevivesUI(this.hud.revives - 1);
        this.setHpUI(this.hud.maxHp, this.hud.maxHp);
        this.playerHitCooldown = 1.1;
      } else {
        this.setHpUI(0);
        this.setRevivesUI(-1);
        this.endRound(false);
      }
      return true;
    }

    this.setHpUI(nextHp);
    return true;
  }

  scheduleCardTimer(delayMs, callback) {
    const timer = this.time.delayedCall(delayMs, callback);
    this.pendingTimers.push(timer);
    return timer;
  }

  clearPendingCardTimers() {
    this.pendingTimers.forEach((t) => {
      if (t && !t.hasDispatched) t.remove(false);
    });
    this.pendingTimers = [];
  }

  pressStartButton() {
    const btn = this.startBtn;
    if (!btn.active || btn.pressing) return;

    btn.active = false;
    btn.pressing = true;
    this.playerLocked = true;

    this.tweens.killTweensOf(btn.pulseRing);
    this.tweens.add({
      targets: btn.pulseRing,
      alpha: 0,
      duration: 80,
      ease: 'Quad.easeOut'
    });

    this.tweens.add({
      targets: btn.pressState,
      h: 1.5,
      duration: 85,
      ease: 'Quad.easeIn',
      onUpdate: () => {
        if (btn.container.active) {
          btn.setCapHeight(btn.pressState.h);
        }
      }
    });
    this.tweens.add({
      targets: btn.capFlash,
      alpha: { from: 0.78, to: 0 },
      duration: 180,
      ease: 'Quad.easeOut'
    });

    this.scheduleCardTimer(95, () => {
      spawnButtonBurst(this, btn.x, btn.y - btn.baseH, btn.container.depth);
      this.tweens.add({
        targets: btn.container,
        scaleX: 0.05,
        scaleY: 0.05,
        alpha: 0,
        duration: 120,
        ease: 'Quad.easeIn',
        onComplete: () => {
          btn.container.setVisible(false);
        }
      });
    });

    this.scheduleCardTimer(230, () => {
      // 카드 선택이 끝나면 테스트 라운드 시작
      this.openCardSelect(EMPTY_CARDS, () => {
        this.startRound(60);
      });
    });
  }

  openCardSelect(cards = EMPTY_CARDS, onSelect = null) {
    this.destroyCardOverlay();
    this.cardSelectActive = true;
    this.cardSelectReady = false;
    this.playerLocked = true;
    setBottomHudDim(true);

    const overlay = this.add.container(0, 0).setDepth(1000);
    this.cardOverlay = overlay;

    const backdrop = this.add
      .rectangle(GAME_W * 0.5, GAME_H * 0.5, GAME_W, GAME_H, 0x0f172a, 1)
      .setAlpha(0)
      .setInteractive();
    overlay.add(backdrop);

    this.tweens.add({
      targets: backdrop,
      alpha: 0.56,
      duration: 250,
      ease: 'Quad.easeOut'
    });

    const total = cards.length;
    const stepX = CARD_W + CARD_GAP;
    const startX = GAME_W * 0.5 - ((total - 1) * stepX) * 0.5;

    const cardItems = cards.map((cardData, i) => {
      const targetX = startX + i * stepX;
      const card = buildCardVisual(this, cardData, i, total, targetX, (pickedCard) => {
        this.handleCardPicked(pickedCard, onSelect);
      });
      overlay.add(card.container);
      return card;
    });

    this.cardItems = cardItems;

    const dropStagger = 110;
    const flipBaseDelay = 700;
    const flipStagger = 140;

    cardItems.forEach((card, i) => {
      const dropDelay = 60 + i * dropStagger;

      this.tweens.add({
        targets: card.container,
        y: card.targetY + 20,
        duration: 330,
        delay: dropDelay,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          card.haloGfx.setScale(1).setAlpha(0.55);
          this.tweens.add({
            targets: card.haloGfx,
            scaleX: 1.15,
            scaleY: 1.12,
            alpha: 0,
            duration: 280,
            ease: 'Quad.easeOut'
          });

          this.tweens.add({
            targets: card.container,
            scaleX: 1.07,
            scaleY: 0.92,
            duration: 75,
            ease: 'Quad.easeOut',
            onComplete: () => {
              this.tweens.add({
                targets: card.container,
                y: card.targetY,
                angle: 0,
                scaleX: 1,
                scaleY: 1,
                duration: 180,
                ease: 'Back.easeOut'
              });
            }
          });
        }
      });

      const flipDelay = flipBaseDelay + i * flipStagger;
      this.scheduleCardTimer(flipDelay, () => {
        if (!this.cardSelectActive) return;

        this.tweens.add({
          targets: card.container,
          scaleX: 0,
          scaleY: 1.07,
          y: card.targetY - 18,
          duration: 135,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            card.backGroup.setVisible(false);
            card.frontGroup.setVisible(true);
            card.flashGfx.setAlpha(0.82);

            this.tweens.add({
              targets: card.flashGfx,
              alpha: 0,
              duration: 260,
              ease: 'Quad.easeOut'
            });

            card.haloGfx.setScale(1).setAlpha(0.75);
            this.tweens.add({
              targets: card.haloGfx,
              scaleX: 1.18,
              scaleY: 1.14,
              alpha: 0,
              duration: 360,
              ease: 'Quad.easeOut'
            });

            this.tweens.add({
              targets: card.container,
              scaleX: 1,
              scaleY: 1,
              y: card.targetY,
              duration: 195,
              ease: 'Back.easeOut',
              onComplete: () => {
                card.ready = true;
                if (i === cardItems.length - 1) {
                  this.cardSelectReady = true;
                }
              }
            });
          }
        });
      });
    });
  }

  handleCardPicked(pickedCard, onSelect) {
    if (!this.cardSelectReady) return;
    this.cardSelectReady = false;

    this.cardItems.forEach((card) => {
      card.ready = false;
      this.tweens.killTweensOf(card.container);
      this.tweens.killTweensOf(card.hoverRing);

      if (card === pickedCard) {
        card.flashGfx.setAlpha(0.65);
        this.tweens.add({
          targets: card.flashGfx,
          alpha: 0,
          duration: 260,
          ease: 'Quad.easeOut'
        });
        this.tweens.add({
          targets: card.container,
          scaleX: 1.14,
          scaleY: 1.14,
          y: card.targetY - 14,
          duration: 180,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.tweens.add({
              targets: card.container,
              scaleX: 0.96,
              scaleY: 0.96,
              alpha: 0,
              duration: 200,
              ease: 'Quad.easeIn'
            });
          }
        });
      } else {
        this.tweens.add({
          targets: card.container,
          scaleX: 0.85,
          scaleY: 0.85,
          y: card.targetY + 34,
          alpha: 0,
          duration: 220,
          ease: 'Quad.easeIn'
        });
      }
    });

    this.scheduleCardTimer(320, () => {
      const overlay = this.cardOverlay;
      this.tweens.add({
        targets: overlay,
        alpha: 0,
        duration: 200,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.destroyCardOverlay();
          this.playerLocked = false;
          if (typeof onSelect === 'function') {
            onSelect(pickedCard.index, pickedCard.data);
          }
        }
      });
    });
  }

  destroyCardOverlay() {
    this.clearPendingCardTimers();
    if (this.cardOverlay) {
      this.cardOverlay.destroy(true);
      this.cardOverlay = null;
    }
    this.cardItems = [];
    this.cardSelectActive = false;
    this.cardSelectReady = false;
    setBottomHudDim(false);
  }

  resetStartButtonForTest() {
    this.destroyCardOverlay();
    this.endRound(true);

    this.tweens.killTweensOf(this.startBtn.container);
    this.tweens.killTweensOf(this.startBtn.capGroup);
    this.tweens.killTweensOf(this.startBtn.capFlash);
    this.tweens.killTweensOf(this.startBtn.pulseRing);
    this.tweens.killTweensOf(this.startBtn.pressState);

    if (this.startBtn.container) {
      this.startBtn.container.destroy(true);
    }
    this.startBtn = createStartButton(this, 3.5, 2.5);

    this.player.gx = 3.5;
    this.player.gy = 3.5;
    this.player.wz = 0;
    this.player.vz = 0;
    this.player.dir = 'down';
    this.playerLocked = false;
    this.playerHitCooldown = 0;
    this.avatar.body.setAlpha(1);
    this.initHudState();
    this.syncAvatarTransform();
  }

  syncAvatarTransform() {
    const p = this.player;
    const proj = gridToScreen(p.gx, p.gy);

    this.avatar.container.setPosition(proj.x, proj.y);
    this.avatar.container.setScale(proj.scale * p.avatarScale);
    this.avatar.container.setDepth(100 + p.gy * 10);

    this.avatar.body.y = -p.wz;
    const shadowRatio = Math.max(0.45, 1 - p.wz / 130);
    this.avatar.shadow.setScale(shadowRatio);
    this.avatar.shadow.setAlpha(0.36 * shadowRatio);
  }

  update(time, delta) {
    const dt = Math.min(0.05, Math.max(0.001, delta / 1000));
    const p = this.player;

    if (Phaser.Input.Keyboard.JustDown(this.keys.R)) {
      this.resetStartButtonForTest();
      return;
    }

    // 임시 HUD·장애물 테스트 키
    if (Phaser.Input.Keyboard.JustDown(this.keys.ONE)) {
      this.setHpUI(this.hud.hp - 30);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.TWO)) {
      this.setHpUI(this.hud.hp + 25);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.THREE)) {
      this.setRevivesUI(this.hud.revives - 1);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.FOUR)) {
      this.setRevivesUI(this.hud.revives + 1);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.FIVE)) {
      this.setAttacksUI(this.hud.attacksRemaining - 1);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.SIX)) {
      this.setHpUI(this.hud.hp + 25, this.hud.maxHp + 25);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.SEVEN)) {
      ObstacleManager.spawn(this, 'crater', {
        col: Phaser.Math.Clamp(Math.floor(p.gx), 0, GRID_SIZE - 1),
        row: Phaser.Math.Clamp(Math.floor(p.gy), 0, GRID_SIZE - 1)
      });
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.EIGHT)) {
      if (this.inRound) this.endRound(true);
      else this.startRound(60);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.NINE)) {
      ObstacleManager.spawn(this, 'laser', { gx: p.gx, gy: p.gy });
    }
        if (Phaser.Input.Keyboard.JustDown(this.keys.ZERO)) {
      ObstacleManager.spawn(this, 'fence', { gx: p.gx, gy: p.gy });
    }


    // 피격 무적 시간 점멸
    if (this.playerHitCooldown > 0) {
      this.playerHitCooldown = Math.max(0, this.playerHitCooldown - dt);
      this.avatar.body.setAlpha(
        this.playerHitCooldown > 0 ? (Math.sin(time * 0.045) > 0 ? 0.42 : 1) : 1
      );
    }

    // 라운드 중 0.5초 공격 틱
    if (this.inRound && !this.roundEnding) {
      this.attackTickAccum += dt;
      while (this.attackTickAccum >= ATTACK_TICK_SEC && this.inRound && !this.roundEnding) {
        this.attackTickAccum -= ATTACK_TICK_SEC;
        this.stepAttackTick();
      }
    }

    // 활성 장애물 업데이트
    ObstacleManager.update(this, dt, time);

    // 마지막 공격이 끝나고 화면의 장애물이 모두 사라지면 라운드 종료('...')
    if (this.inRound && this.roundEnding && ObstacleManager.getActiveCount() === 0) {
      this.endRound(false);
    }

    if (this.startBtn && this.startBtn.active) {
      const wave = (Math.sin(time * 0.005) + 1) * 0.5;
      this.startBtn.pulseRing.setScale(0.95 + wave * 0.24);
      this.startBtn.pulseRing.setAlpha(0.14 + (1 - wave) * 0.34);
    }

    if (this.cardSelectReady) {
      this.cardItems.forEach((card) => {
        if (!card.hovered) {
          card.floatGroup.y = Math.sin(time * 0.0032 + card.index * 1.1) * 4;
        }
      });
    }

    let isMoving = false;

    if (!this.playerLocked) {
      const left = this.cursors.left.isDown || this.keys.A.isDown;
      const right = this.cursors.right.isDown || this.keys.D.isDown;
      const up = this.cursors.up.isDown || this.keys.W.isDown;
      const down = this.cursors.down.isDown || this.keys.S.isDown;

      let vx = (right ? 1 : 0) - (left ? 1 : 0);
      let vy = (down ? 1 : 0) - (up ? 1 : 0);
      isMoving = vx !== 0 || vy !== 0;

      if (isMoving) {
        const len = Math.hypot(vx, vy);
        vx /= len;
        vy /= len;

        p.gx = Phaser.Math.Clamp(p.gx + vx * p.moveSpeed * dt, p.margin, GRID_SIZE - p.margin);
        p.gy = Phaser.Math.Clamp(p.gy + vy * p.moveSpeed * dt, p.margin, GRID_SIZE - p.margin);

        if (vx < 0) p.dir = 'left';
        else if (vx > 0) p.dir = 'right';
        else if (vy < 0) p.dir = 'up';
        else if (vy > 0) p.dir = 'down';
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE) && p.wz === 0) {
        p.vz = p.jumpVel;
      }
    }

    if (p.wz > 0 || p.vz > 0) {
      p.vz -= p.gravity * dt;
      p.wz += p.vz * dt;
      if (p.wz <= 0) {
        p.wz = 0;
        p.vz = 0;
      }
    }

    if (this.startBtn && this.startBtn.active && p.wz <= 10) {
      const dist = Math.hypot(p.gx - this.startBtn.gx, p.gy - this.startBtn.gy);
      if (dist <= this.startBtn.triggerRadius) {
        this.pressStartButton();
      }
    }

    this.syncAvatarTransform();
    animateR6(this.avatar, p.dir, isMoving, p.wz, false, time, dt);
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-wrap',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#cde9fa',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [MainScene]
});
