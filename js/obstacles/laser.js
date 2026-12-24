// ===== 장애물: 레이저 (소환-소환-발사-발사-기다리기 5틱 사이클 · 높이 wz 추적) =====
(function () {
  const LASER_CFG = {
    cycleLen: 5,              // 0:소환1, 1:소환2, 2:발사1, 3:발사2, 4:기다리기
    fireDelayTicks: 2,        // 소환 후 발사까지 걸리는 공격 수
    prepFallbackSec: 1.0,     // 수동 소환(9키) / 라운드 종료 직전 자동 발사 시간

    snapDuration: 0.06,       // 발사 순간 얇은 선 → 굵고 밝은 빔으로 급팽창
    shrinkDuration: 0.40,     // 지속 시간 동안 작아지며 소멸 (총 0.46s)

    // 높이(wz) 추적 및 상하 회피 판정 (R6 키 58px = 다리 22 + 몸통 22 + 머리 14)
    aimHeightOffset: 33,      // 소환 시 플레이어 발(wz) 기준 조준 높이 (몸통 중앙)
    minBeamZ: 18,             // 바닥에 너무 파묻히지 않는 최소 높이
    maxBeamZ: 120,            // 화면 밖으로 너무 올라가지 않는 최대 높이
    playerHurtHeight: 54,     // 피격 판정용 캐릭터 키 (머리끝 58px보다 약간 너그럽게)

    minCrossAngleRad: 0.52,   // 연속 2개 레이저가 겹치지 않게 최소 약 30° 이상 분리

    // 준비 단계 (얇고 은은한 빨간 선)
    prepOuterHalf: 4.5,
    prepOuterAlpha: 0.22,
    prepCoreHalf: 1.95,
    prepCoreAlpha: 0.74,

    // 발사 단계 (순식간에 굵고 눈부신 빔으로 커진 뒤 축소)
    burstOuterHalf: 38,
    burstBodyHalf: 21,
    burstCoreHalf: 10.5,

    // 판정
    hitHalf: 0.24,            // 레이저 중심선 기준 수평 피격 반폭 (타일 단위)
    hitHalfZ: 6,              // 레이저 중심 높이 기준 수직 피격 반폭 (코어 기준 px)
    damage: 20,               // 피격 피해량

    // 색상
    prepOuterColor: 0xff3b3b,
    prepCoreColor: 0xff5252,
    burstOuterColor: 0xff1744,
    burstBodyColor: 0xff2a2a,
    burstEndColor: 0xd50000,
    burstCoreColor: 0xffffff,
    burstCoreCoolColor: 0xff8a80,
    shadowColor: 0x0f172a
  };

  let lastSpawnAngle = null;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function easeOutCubic(t) {
    const u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInQuad(t) {
    const k = clamp01(t);
    return k * k;
  }

  function lerpColorHex(c1, c2, t) {
    const k = clamp01(t);
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    return (
      (Math.round(r1 + (r2 - r1) * k) << 16) |
      (Math.round(g1 + (g2 - g1) * k) << 8) |
      Math.round(b1 + (b2 - b1) * k)
    );
  }

  // 직선은 180°(π)마다 같은 방향이므로 mod π 기준 최소 각도 차이 반환
  function lineAngleDiff(a, b) {
    let d = Math.abs(a - b) % Math.PI;
    if (d > Math.PI * 0.5) d = Math.PI - d;
    return d;
  }

  function gridToBeamScreen(gx, gy, height) {
    const p = gridToScreen(gx, gy);
    return { x: p.x, y: p.y - height * p.scale, scale: p.scale };
  }

  // 소실점(scale<=0)에 닿지 않게 화면 바깥 안전 박스까지 직선 연장
  function clipLineToBox(cx, cy, dx, dy) {
    const xMin = -6;
    const xMax = GRID_SIZE + 6;
    const yMin = -5;
    const yMax = GRID_SIZE + 4;

    let tMin = -Infinity;
    let tMax = Infinity;

    if (Math.abs(dx) > 1e-6) {
      const tx1 = (xMin - cx) / dx;
      const tx2 = (xMax - cx) / dx;
      tMin = Math.max(tMin, Math.min(tx1, tx2));
      tMax = Math.min(tMax, Math.max(tx1, tx2));
    }
    if (Math.abs(dy) > 1e-6) {
      const ty1 = (yMin - cy) / dy;
      const ty2 = (yMax - cy) / dy;
      tMin = Math.max(tMin, Math.min(ty1, ty2));
      tMax = Math.min(tMax, Math.max(ty1, ty2));
    }

    return {
      ax: cx + dx * tMin,
      ay: cy + dy * tMin,
      bx: cx + dx * tMax,
      by: cy + dy * tMax
    };
  }

  function drawRibbon(gfx, pA, pB, nx, ny, halfW, color, alpha) {
    if (halfW <= 0.1 || alpha <= 0.005) return;
    const hwA = halfW * pA.scale;
    const hwB = halfW * pB.scale;

    gfx.fillStyle(color, alpha);
    gfx.beginPath();
    gfx.moveTo(pA.x + nx * hwA, pA.y + ny * hwA);
    gfx.lineTo(pB.x + nx * hwB, pB.y + ny * hwB);
    gfx.lineTo(pB.x - nx * hwB, pB.y - ny * hwB);
    gfx.lineTo(pA.x - nx * hwA, pA.y - ny * hwA);
    gfx.closePath();
    gfx.fillPath();
  }

  // 바닥 그림자 선 + 조준점 수직 기준선 (2.5D에서 높이 착시 방지)
  function drawFloorGuide(gfx, seg, cx, cy, beamZ, state) {
    gfx.clear();
    if (state.alpha <= 0.005) return;

    const sA = gridToScreen(seg.ax, seg.ay);
    const sB = gridToScreen(seg.bx, seg.by);
    const sdx = sB.x - sA.x;
    const sdy = sB.y - sA.y;
    const len = Math.hypot(sdx, sdy) || 1;
    const nx = -sdy / len;
    const ny = sdx / len;

    drawRibbon(gfx, sA, sB, nx, ny, state.shadowHalf, LASER_CFG.shadowColor, state.shadowAlpha * state.alpha);

    if (state.phase === 'prep') {
      const anchorFloor = gridToScreen(cx, cy);
      const anchorBeam = gridToBeamScreen(cx, cy, beamZ);

      gfx.lineStyle(1.4 * anchorFloor.scale, LASER_CFG.prepCoreColor, 0.36 * state.alpha);
      gfx.beginPath();
      gfx.moveTo(anchorFloor.x, anchorFloor.y);
      gfx.lineTo(anchorBeam.x, anchorBeam.y);
      gfx.strokePath();

      gfx.fillStyle(LASER_CFG.prepCoreColor, 0.45 * state.alpha);
      gfx.fillCircle(anchorFloor.x, anchorFloor.y, 2.8 * anchorFloor.scale);
      gfx.fillCircle(anchorBeam.x, anchorBeam.y, 2.3 * anchorBeam.scale);
    }
  }

  function drawLaser(gfx, seg, beamZ, state) {
    gfx.clear();
    if (state.alpha <= 0.005) return;

    const pA = gridToBeamScreen(seg.ax, seg.ay, beamZ);
    const pB = gridToBeamScreen(seg.bx, seg.by, beamZ);
    const sdx = pB.x - pA.x;
    const sdy = pB.y - pA.y;
    const len = Math.hypot(sdx, sdy) || 1;
    const nx = -sdy / len;
    const ny = sdx / len;

    if (state.phase === 'prep') {
      drawRibbon(gfx, pA, pB, nx, ny, state.outerHalf, LASER_CFG.prepOuterColor, state.outerAlpha * state.alpha);
      drawRibbon(gfx, pA, pB, nx, ny, state.coreHalf, LASER_CFG.prepCoreColor, state.coreAlpha * state.alpha);
      return;
    }

    drawRibbon(gfx, pA, pB, nx, ny, state.outerHalf, LASER_CFG.burstOuterColor, state.outerAlpha * state.alpha);
    drawRibbon(gfx, pA, pB, nx, ny, state.bodyHalf, state.bodyColor, state.bodyAlpha * state.alpha);
    drawRibbon(gfx, pA, pB, nx, ny, state.coreHalf, state.coreColor, state.coreAlpha * state.alpha);
  }

  function pointToLineDistance(px, py, ax, ay, dx, dy) {
    return Math.abs((px - ax) * (-dy) + (py - ay) * dx);
  }

  function pickCrossAngle(step) {
    let angle = Math.random() * Math.PI * 2;
    if (step === 1 && lastSpawnAngle !== null) {
      for (let i = 0; i < 20; i++) {
        if (lineAngleDiff(angle, lastSpawnAngle) >= LASER_CFG.minCrossAngleRad) break;
        angle = Math.random() * Math.PI * 2;
      }
    }
    lastSpawnAngle = angle;
    return angle;
  }

  window.ObstacleManager.register({
    id: 'laser',

    onAttackTick(scene, ctx) {
      if (ctx.tick === 0) {
        lastSpawnAngle = null;
      }

      // 1) 발사 타이밍(소환 후 2공격)이 된 레이저 먼저 발사
      const actives = window.ObstacleManager.getActive('laser');
      for (let i = 0; i < actives.length; i++) {
        const inst = actives[i];
        if (inst.phase === 'prep' && inst.fireTick !== null && ctx.tick >= inst.fireTick) {
          inst.triggerFire();
        }
      }

      // 2) 소환(0) - 소환(1) - 발사(2) - 발사(3) - 기다리기(4)
      const step = ctx.tick % LASER_CFG.cycleLen;
      if (step === 0 || step === 1) {
        const p = ctx.player || scene.player;
        window.ObstacleManager.spawn(scene, 'laser', {
          gx: p ? p.gx : GRID_SIZE * 0.5,
          gy: p ? p.gy : GRID_SIZE * 0.5,
          wz: p && typeof p.wz === 'number' ? p.wz : 0,
          angle: pickCrossAngle(step),
          fireTick: ctx.tick + LASER_CFG.fireDelayTicks
        });
      }
    },

    create(scene, options = {}) {
      const cx = typeof options.gx === 'number'
        ? Phaser.Math.Clamp(options.gx, 0.2, GRID_SIZE - 0.2)
        : scene.player.gx;
      const cy = typeof options.gy === 'number'
        ? Phaser.Math.Clamp(options.gy, 0.2, GRID_SIZE - 0.2)
        : scene.player.gy;
      const spawnPlayerWz = typeof options.wz === 'number'
        ? options.wz
        : (scene.player && typeof scene.player.wz === 'number' ? scene.player.wz : 0);
      const beamZ = typeof options.beamZ === 'number'
        ? Phaser.Math.Clamp(options.beamZ, LASER_CFG.minBeamZ, LASER_CFG.maxBeamZ)
        : Phaser.Math.Clamp(spawnPlayerWz + LASER_CFG.aimHeightOffset, LASER_CFG.minBeamZ, LASER_CFG.maxBeamZ);

      const angle = typeof options.angle === 'number'
        ? options.angle
        : Math.random() * Math.PI * 2;
      const fireTick = typeof options.fireTick === 'number' ? options.fireTick : null;

      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const seg = clipLineToBox(cx, cy, dx, dy);

      const shadowGfx = scene.add.graphics().setDepth(85);
      const beamGfx = scene.add.graphics().setDepth(100 + cy * 10 + 2);

      const tickSec = typeof ATTACK_TICK_SEC === 'number' ? ATTACK_TICK_SEC : 0.5;
      const expectedPrepSec = LASER_CFG.fireDelayTicks * tickSec;

      const inst = {
        cx,
        cy,
        beamZ,
        dx,
        dy,
        angle,
        seg,
        fireTick,
        prepElapsed: 0,
        burstElapsed: 0,
        phase: 'prep', // 'prep' -> 'snap' -> 'shrink'
        hasHit: false,
        done: false,
        shadowGfx,
        beamGfx,

        triggerFire() {
          if (this.phase !== 'prep') return;
          this.phase = 'snap';
          this.burstElapsed = 0;
        },

        updateDepth(sc) {
          const p = sc.player;
          if (!p || typeof p.gy !== 'number') return;

          const pWz = typeof p.wz === 'number' ? p.wz : 0;
          const baseDepth = 100 + this.cy * 10;
          const playerDepth = 100 + p.gy * 10;

          if (pWz > this.beamZ + LASER_CFG.hitHalfZ) {
            // 발이 레이저보다 높음 → 캐릭터 뒤에 그림
            this.beamGfx.setDepth(Math.min(baseDepth, playerDepth) - 1);
          } else if (this.beamZ - LASER_CFG.hitHalfZ > pWz + LASER_CFG.playerHurtHeight) {
            // 레이저가 머리 위 → 캐릭터 앞에 그림
            this.beamGfx.setDepth(Math.max(baseDepth, playerDepth) + 1);
          } else {
            this.beamGfx.setDepth(baseDepth + 2);
          }
        },

        tryHitPlayer(sc) {
          const p = sc.player;
          if (!p) return;

          // 1) 수평 거리 판정
          const dist = pointToLineDistance(p.gx, p.gy, this.cx, this.cy, this.dx, this.dy);
          if (dist > LASER_CFG.hitHalf) return;

          // 2) 수직 높이(wz) 구간 겹침 판정 (발~머리 vs 레이저 아래~위)
          const playerBottom = typeof p.wz === 'number' ? p.wz : 0;
          const playerTop = playerBottom + LASER_CFG.playerHurtHeight;
          const beamBottom = this.beamZ - LASER_CFG.hitHalfZ;
          const beamTop = this.beamZ + LASER_CFG.hitHalfZ;

          if (playerTop >= beamBottom && playerBottom <= beamTop) {
            this.hasHit = true;
            if (typeof sc.takeDamage === 'function') {
              sc.takeDamage(LASER_CFG.damage);
            }
          }
        },

        update(sc, dt) {
          if (this.done) return;

          this.updateDepth(sc);

          if (this.phase === 'prep') {
            this.prepElapsed += dt;

            // 수동 소환(9키)이거나 라운드 마지막 공격 후 틱이 멈췄을 때도 자연스럽게 발사
            const shouldAutoFire = this.fireTick === null || !sc.inRound || sc.roundEnding;
            if (shouldAutoFire && this.prepElapsed >= LASER_CFG.prepFallbackSec) {
              this.triggerFire();
            }
          }

          if (this.phase === 'prep') {
            const fadeIn = clamp01(this.prepElapsed / 0.10);
            const prepT = clamp01(this.prepElapsed / expectedPrepSec);
            const lateBoost = prepT > 0.78 ? (prepT - 0.78) / 0.22 : 0;

            drawFloorGuide(this.shadowGfx, this.seg, this.cx, this.cy, this.beamZ, {
              phase: 'prep',
              alpha: fadeIn,
              shadowHalf: 1.8,
              shadowAlpha: 0.16
            });
            drawLaser(this.beamGfx, this.seg, this.beamZ, {
              phase: 'prep',
              alpha: fadeIn,
              outerHalf: lerpNum(LASER_CFG.prepOuterHalf, LASER_CFG.prepOuterHalf * 1.18, lateBoost),
              outerAlpha: lerpNum(LASER_CFG.prepOuterAlpha, 0.30, lateBoost),
              coreHalf: lerpNum(LASER_CFG.prepCoreHalf, LASER_CFG.prepCoreHalf * 1.24, lateBoost),
              coreAlpha: lerpNum(LASER_CFG.prepCoreAlpha, 0.88, lateBoost)
            });
            return;
          }

          this.burstElapsed += dt;
          const snapD = LASER_CFG.snapDuration;
          const shrinkD = LASER_CFG.shrinkDuration;

          if (this.burstElapsed < snapD) {
            this.phase = 'snap';
            const t = this.burstElapsed / snapD;
            const e = easeOutCubic(t);

            if (!this.hasHit && t >= 0.35) {
              this.tryHitPlayer(sc);
            }

            drawFloorGuide(this.shadowGfx, this.seg, this.cx, this.cy, this.beamZ, {
              phase: 'burst',
              alpha: 1,
              shadowHalf: lerpNum(1.8, 12, e),
              shadowAlpha: lerpNum(0.16, 0.22, e)
            });
            drawLaser(this.beamGfx, this.seg, this.beamZ, {
              phase: 'burst',
              alpha: 1,
              outerHalf: lerpNum(LASER_CFG.prepOuterHalf, LASER_CFG.burstOuterHalf, e),
              outerAlpha: lerpNum(LASER_CFG.prepOuterAlpha, 0.42, e),
              bodyHalf: lerpNum(LASER_CFG.prepCoreHalf, LASER_CFG.burstBodyHalf, e),
              bodyAlpha: lerpNum(LASER_CFG.prepCoreAlpha, 0.98, e),
              bodyColor: LASER_CFG.burstBodyColor,
              coreHalf: lerpNum(LASER_CFG.prepCoreHalf * 0.6, LASER_CFG.burstCoreHalf, e),
              coreAlpha: lerpNum(0.3, 1.0, e),
              coreColor: LASER_CFG.burstCoreColor
            });
          } else if (this.burstElapsed < snapD + shrinkD) {
            this.phase = 'shrink';
            const t = (this.burstElapsed - snapD) / shrinkD;
            const widthK = Math.pow(1 - t, 1.35);
            const alphaFade = t < 0.75 ? 1 : lerpNum(1, 0, (t - 0.75) / 0.25);

            if (!this.hasHit && widthK >= 0.35) {
              this.tryHitPlayer(sc);
            }

            drawFloorGuide(this.shadowGfx, this.seg, this.cx, this.cy, this.beamZ, {
              phase: 'burst',
              alpha: alphaFade,
              shadowHalf: 12 * widthK,
              shadowAlpha: 0.22
            });
            drawLaser(this.beamGfx, this.seg, this.beamZ, {
              phase: 'burst',
              alpha: alphaFade,
              outerHalf: LASER_CFG.burstOuterHalf * widthK,
              outerAlpha: 0.42,
              bodyHalf: LASER_CFG.burstBodyHalf * widthK,
              bodyAlpha: 0.98,
              bodyColor: lerpColorHex(LASER_CFG.burstBodyColor, LASER_CFG.burstEndColor, easeInQuad(t)),
              coreHalf: LASER_CFG.burstCoreHalf * widthK,
              coreAlpha: 1.0,
              coreColor: lerpColorHex(LASER_CFG.burstCoreColor, LASER_CFG.burstCoreCoolColor, t)
            });
          } else {
            this.done = true;
            this.shadowGfx.clear();
            this.beamGfx.clear();
          }
        },

        destroy() {
          if (this.shadowGfx) this.shadowGfx.destroy();
          if (this.beamGfx) this.beamGfx.destroy();
        }
      };

      inst.update(scene, 0);
      return inst;
    }
  });
})();
