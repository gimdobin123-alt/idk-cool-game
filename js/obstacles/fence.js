// ===== 장애물: 울타리 (4방향 짧은 선 스탬프 → 모서리 확장 → 유지 → 페이드아웃) =====
(function () {
  const FENCE_CFG = {
    tickInterval: 3,          // 0.5초 × 3 = 1.5초마다 1개 소환
    maxActive: 3,             // 동시에 유지할 최대 울타리 수 (초과 시 가장 오래된 울타리 페이드아웃)

    stampDuration: 0.42,      // 4방향 짧은 선이 찍혀 있는 시간 (아직 무피해)
    extendDuration: 0.30,     // 짧은 선이 양옆 모서리로 늘어나는 시간
    lockFlashDuration: 0.18,  // 닫히는 순간 짧은 강조 발광 시간
    activeDurationSec: 4.5,   // 유지 시간 (시간이 지나면 페이드아웃)
    fadeDuration: 0.45,       // 사라지는 페이드아웃 시간

    // 타일 위 테두리 모양 (넓은 번짐·흰색 막 없는 선명한 시안 테두리)
    outerHalf: 0.485,         // 타일 중심 → 외곽선 거리
    thick: 0.072,             // 테두리 두께
    dashHalf: 0.068,          // 초기 짧은 선의 반길이 (전체 길이 = 0.136 타일)

    // 판정 (칸 안/밖은 안전, 테두리 선만 피해)
    hitMargin: 0.08,          // 테두리 두께 양쪽에 더해지는 여유 판정 폭 (타일 단위)
    hitCooldown: 0.55,        // 같은 울타리에서 연속 피격 방지 간격(초)
    damage: 15,               // 피격 피해량
    allowJumpOver: true,      // true: 점프로 뛰어넘기 가능 / false: 점프해도 피격
    jumpClearWz: 12,          // 이 높이보다 발이 높으면 통과

    // 색상 (시안 계열 단일 톤)
    prepColor: 0x38bdf8,
    activeColor: 0x22e8ff,
    lockFlashColor: 0x67f3ff,
    rimColor: 0x0891b2
  };

  let spawnSeq = 0;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    const u = 1 - clamp01(t);
    return 1 - u * u * u;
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

  function traceScreenPoly(gfx, pts) {
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      gfx.lineTo(pts[i].x, pts[i].y);
    }
    gfx.closePath();
  }

  function findFenceAt(tx, ty) {
    const actives = window.ObstacleManager.getActive('fence');
    for (let i = 0; i < actives.length; i++) {
      const f = actives[i];
      if (f && !f.done && f.phase !== 'fade' && f.tx === tx && f.ty === ty) {
        return f;
      }
    }
    return null;
  }

  function fadeOldestIfNeeded(maxKeep) {
    const nonFading = window.ObstacleManager.getActive('fence')
      .filter((f) => f && !f.done && f.phase !== 'fade')
      .sort((a, b) => a.seq - b.seq);

    const overflow = nonFading.length - maxKeep;
    for (let i = 0; i < overflow; i++) {
      nonFading[i].startFade();
    }
  }

  function drawFence(gfx, cx, cy, outerSpan, color, alpha) {
    gfx.clear();
    if (alpha <= 0.005 || outerSpan <= 0.005) return;

    const oH = FENCE_CFG.outerHalf;
    const iH = Math.max(0.04, oH - FENCE_CFG.thick);
    const oS = Math.min(outerSpan, oH);
    // 모서리가 맞닿기 전까지는 직각 끝, 맞닿는 구간부터 45° 이음새로 자동 정리 (겹침 0%)
    const iS = Math.min(oS, iH);

    const centerScale = gridToScreen(cx, cy).scale;
    const rimW = 1.2 * centerScale;
    const rimAlpha = alpha * 0.72;

    const topPoly = [
      gridToScreen(cx - oS, cy - oH),
      gridToScreen(cx + oS, cy - oH),
      gridToScreen(cx + iS, cy - iH),
      gridToScreen(cx - iS, cy - iH)
    ];
    const bottomPoly = [
      gridToScreen(cx - iS, cy + iH),
      gridToScreen(cx + iS, cy + iH),
      gridToScreen(cx + oS, cy + oH),
      gridToScreen(cx - oS, cy + oH)
    ];
    const leftPoly = [
      gridToScreen(cx - oH, cy - oS),
      gridToScreen(cx - iH, cy - iS),
      gridToScreen(cx - iH, cy + iS),
      gridToScreen(cx - oH, cy + oS)
    ];
    const rightPoly = [
      gridToScreen(cx + iH, cy - iS),
      gridToScreen(cx + oH, cy - oS),
      gridToScreen(cx + oH, cy + oS),
      gridToScreen(cx + iH, cy + iS)
    ];

    const polys = [topPoly, bottomPoly, leftPoly, rightPoly];
    gfx.fillStyle(color, alpha);
    for (let i = 0; i < polys.length; i++) {
      traceScreenPoly(gfx, polys[i]);
      gfx.fillPath();
    }

    // 닫힌 사각형은 모서리 대각선 이음새가 안 보이게 외곽·내곽만 한 번씩 테두리 처리
    gfx.lineStyle(rimW, FENCE_CFG.rimColor, rimAlpha);
    if (oS >= oH - 0.001) {
      traceScreenPoly(gfx, [topPoly[0], topPoly[1], bottomPoly[2], bottomPoly[3]]);
      gfx.strokePath();
      traceScreenPoly(gfx, [topPoly[3], topPoly[2], bottomPoly[1], bottomPoly[0]]);
      gfx.strokePath();
    } else {
      for (let i = 0; i < polys.length; i++) {
        traceScreenPoly(gfx, polys[i]);
        gfx.strokePath();
      }
    }
  }

  window.ObstacleManager.register({
    id: 'fence',

    onAttackTick(scene, ctx) {
      if (ctx.tick === 0) {
        spawnSeq = 0;
      }
      if (ctx.tick % FENCE_CFG.tickInterval !== 0) return;

      const p = ctx.player || scene.player;
      const baseTx = Phaser.Math.Clamp(Math.floor(p ? p.gx : GRID_SIZE * 0.5), 0, GRID_SIZE - 1);
      const baseTy = Phaser.Math.Clamp(Math.floor(p ? p.gy : GRID_SIZE * 0.5), 0, GRID_SIZE - 1);

      let targetTx = baseTx;
      let targetTy = baseTy;

      // 현재 칸에 이미 울타리가 있으면 인접한 빈 칸 중 하나에 생성
      if (findFenceAt(baseTx, baseTy)) {
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let i = dirs.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = dirs[i];
          dirs[i] = dirs[j];
          dirs[j] = tmp;
        }
        let found = false;
        for (let i = 0; i < dirs.length; i++) {
          const nx = baseTx + dirs[i][0];
          const ny = baseTy + dirs[i][1];
          if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE && !findFenceAt(nx, ny)) {
            targetTx = nx;
            targetTy = ny;
            found = true;
            break;
          }
        }
        if (!found) return;
      }

      window.ObstacleManager.spawn(scene, 'fence', {
        gx: targetTx + 0.5,
        gy: targetTy + 0.5,
        replaceSameTile: false
      });
    },

    create(scene, options = {}) {
      const rawGx = typeof options.gx === 'number' ? options.gx : scene.player.gx;
      const rawGy = typeof options.gy === 'number' ? options.gy : scene.player.gy;
      const tx = Phaser.Math.Clamp(Math.floor(rawGx), 0, GRID_SIZE - 1);
      const ty = Phaser.Math.Clamp(Math.floor(rawGy), 0, GRID_SIZE - 1);
      const cx = tx + 0.5;
      const cy = ty + 0.5;

      // 수동 소환(0키) 등으로 같은 칸에 다시 만들면 기존 울타리는 페이드아웃
      if (options.replaceSameTile !== false) {
        const existing = findFenceAt(tx, ty);
        if (existing) existing.startFade();
      }

      // 최대 유지 개수를 넘어가면 가장 오래된 울타리를 페이드아웃 (새 울타리 자리 1개 확보)
      fadeOldestIfNeeded(Math.max(0, FENCE_CFG.maxActive - 1));

      const gfx = scene.add.graphics().setDepth(88);

      const inst = {
        seq: ++spawnSeq,
        tx,
        ty,
        cx,
        cy,
        phase: 'stamp', // 'stamp' -> 'extend' -> 'active' -> 'fade'
        elapsed: 0,
        activeElapsed: 0,
        fadeElapsed: 0,
        hitCooldownLeft: 0,
        lastOuterSpan: FENCE_CFG.dashHalf * 0.35,
        lastColor: FENCE_CFG.prepColor,
        lastAlpha: 0,
        fadeStartSpan: FENCE_CFG.outerHalf,
        fadeStartColor: FENCE_CFG.activeColor,
        fadeStartAlpha: 1,
        done: false,
        gfx,

        startFade() {
          if (this.phase === 'fade' || this.done) return;
          this.phase = 'fade';
          this.fadeElapsed = 0;
          this.fadeStartSpan = this.lastOuterSpan;
          this.fadeStartColor = this.lastColor;
          this.fadeStartAlpha = this.lastAlpha;
        },

        tryHitPlayer(sc) {
          if (this.hitCooldownLeft > 0) return;
          const p = sc.player;
          if (!p) return;

          const pWz = typeof p.wz === 'number' ? p.wz : 0;
          if (FENCE_CFG.allowJumpOver && pWz > FENCE_CFG.jumpClearWz) return;

          const innerHalf = Math.max(0.04, FENCE_CFG.outerHalf - FENCE_CFG.thick);
          const midH = (FENCE_CFG.outerHalf + innerHalf) * 0.5;
          const halfBand = FENCE_CFG.thick * 0.5 + FENCE_CFG.hitMargin;
          const edgeLimit = FENCE_CFG.outerHalf + FENCE_CFG.hitMargin;

          const dx = Math.abs(p.gx - this.cx);
          const dy = Math.abs(p.gy - this.cy);

          const onVertEdge = Math.abs(dx - midH) <= halfBand && dy <= edgeLimit;
          const onHoriEdge = Math.abs(dy - midH) <= halfBand && dx <= edgeLimit;

          if (onVertEdge || onHoriEdge) {
            this.hitCooldownLeft = FENCE_CFG.hitCooldown;
            if (typeof sc.takeDamage === 'function') {
              sc.takeDamage(FENCE_CFG.damage);
            }
          }
        },

        update(sc, dt) {
          if (this.done) return;

          if (this.hitCooldownLeft > 0) {
            this.hitCooldownLeft = Math.max(0, this.hitCooldownLeft - dt);
          }

          // 라운드가 끝나는 중에는 깔끔하게 페이드아웃
          if (sc.roundEnding && this.phase !== 'fade') {
            this.startFade();
          }

          if (this.phase === 'fade') {
            this.fadeElapsed += dt;
            const t = clamp01(this.fadeElapsed / FENCE_CFG.fadeDuration);
            const alpha = this.fadeStartAlpha * (1 - t);
            this.lastAlpha = alpha;

            drawFence(this.gfx, this.cx, this.cy, this.fadeStartSpan, this.fadeStartColor, alpha);
            if (t >= 1) {
              this.done = true;
              this.gfx.clear();
            }
            return;
          }

          this.elapsed += dt;
          const stampD = FENCE_CFG.stampDuration;
          const extendD = FENCE_CFG.extendDuration;

          if (this.elapsed < stampD) {
            this.phase = 'stamp';
            const popT = easeOutCubic(this.elapsed / 0.08);
            const span = FENCE_CFG.dashHalf * lerp(0.35, 1, popT);
            const alpha = lerp(0.25, 0.88, popT);

            this.lastOuterSpan = span;
            this.lastColor = FENCE_CFG.prepColor;
            this.lastAlpha = alpha;
            drawFence(this.gfx, this.cx, this.cy, span, FENCE_CFG.prepColor, alpha);
            return;
          }

          if (this.elapsed < stampD + extendD) {
            this.phase = 'extend';
            const e = easeOutCubic((this.elapsed - stampD) / extendD);
            const span = lerp(FENCE_CFG.dashHalf, FENCE_CFG.outerHalf, e);
            const color = lerpColorHex(FENCE_CFG.prepColor, FENCE_CFG.activeColor, e * 0.45);
            const alpha = lerp(0.88, 0.96, e);

            this.lastOuterSpan = span;
            this.lastColor = color;
            this.lastAlpha = alpha;
            drawFence(this.gfx, this.cx, this.cy, span, color, alpha);
            return;
          }

          if (this.phase !== 'active') {
            this.phase = 'active';
            this.activeElapsed = 0;
          } else {
            this.activeElapsed += dt;
          }

          const flashT = clamp01(this.activeElapsed / FENCE_CFG.lockFlashDuration);
          const color = lerpColorHex(FENCE_CFG.lockFlashColor, FENCE_CFG.activeColor, flashT);
          const alpha = 0.96;

          this.lastOuterSpan = FENCE_CFG.outerHalf;
          this.lastColor = color;
          this.lastAlpha = alpha;
          drawFence(this.gfx, this.cx, this.cy, FENCE_CFG.outerHalf, color, alpha);

          this.tryHitPlayer(sc);

          if (this.activeElapsed >= FENCE_CFG.activeDurationSec) {
            this.startFade();
          }
        },

        destroy() {
          if (this.gfx) this.gfx.destroy();
        }
      };

      inst.update(scene, 0);
      return inst;
    }
  });
})();
