
// ===== 장애물: 분화 (경고 박스/X + X-Z 타일 기둥 폭발) =====
(function () {
  const CRATER_CFG = {
    tickInterval: 2,          // 0.5초 × 2 = 1.0초마다 1개 생성
    prepDuration: 1.35,       // 준비 단계 (투명 기둥 축소 + 네온 주황→노랑)
    snapDuration: 0.09,       // 투명도 50% → 0%(불투명) & 타일 전체 크기로 급팽창
    shrinkDuration: 0.55,     // 폭발 지속 시간 동안 기둥 축소
    boxBurstDuration: 0.42,   // 터질 때 박스가 커지며 투명해지는 시간
    xSpinDuration: 0.28,      // X 소환 스핀 시간
    xStartSpin: -0.95,        // X 시작 각도(라디안, 약 -54°에서 살짝 스핀)
    xFadeDuration: 0.18,      // 터질 때 X가 사라지는 시간

    pillarStartHalf: 0.50,    // 시작 X-Z 반폭 (0.50 = 타일 1칸 전체)
    pillarMidHalf: 0.14,      // 준비 단계 끝 X-Z 반폭
    pillarBurstHalf: 0.54,    // 폭발 시 X-Z 반폭 (타일 1칸을 살짝 넘게 잡아먹음)
    pillarStartAlpha: 0.06,   // 시작 불투명도 (투명도 94%)
    pillarMidAlpha: 0.50,     // 준비 끝 불투명도 (투명도 50%)
    pillarHeight: 780,        // 기둥 높이 (화면 위까지 뚫고 올라감)

    hitHalf: 0.48,            // 피격 판정 반폭
    damage: 25,               // 피격 피해량

    // 색상: 네온 주황 → 밝은 노랑 → 폭발 섬광
    orangeCore: 0xff5e00,
    orangeGlow: 0xffa726,
    orangeSide: 0xd94800,
    orangeBack: 0xb83600,

    yellowCore: 0xffe600,
    yellowGlow: 0xfff59d,
    yellowSide: 0xe6be00,
    yellowBack: 0xc29800,

    burstCore: 0xfff8d6,
    burstSide: 0xffc83d
  };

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

  function easeOutBack(t) {
    const k = clamp01(t);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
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

  function projectTilePt(cx, cy, lx, ly, angle = 0) {
    if (angle === 0) {
      return gridToScreen(cx + lx, cy + ly);
    }
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return gridToScreen(cx + lx * cos - ly * sin, cy + lx * sin + ly * cos);
  }

  // ===== 바닥 경고: 원근 박스 테두리 + 단일 12꼭짓점 X (스핀 지원) =====
  function drawWarningFloor(gfx, cx, cy, state) {
    gfx.clear();
    const centerScale = gridToScreen(cx, cy).scale;

    // 1) 박스 테두리 (준비: 네온 주황→노랑 / 폭발: 커지면서 투명해짐)
    if (state.boxAlpha > 0.005) {
      const outerHalf = 0.485 * state.boxScale;
      const thick = 0.098 * state.boxThickScale * state.boxScale;
      const innerHalf = Math.max(0.04, outerHalf - thick);
      const midHalf = (outerHalf + innerHalf) * 0.5;

      const o0 = gridToScreen(cx - outerHalf, cy - outerHalf);
      const o1 = gridToScreen(cx + outerHalf, cy - outerHalf);
      const o2 = gridToScreen(cx + outerHalf, cy + outerHalf);
      const o3 = gridToScreen(cx - outerHalf, cy + outerHalf);

      const i0 = gridToScreen(cx - innerHalf, cy - innerHalf);
      const i1 = gridToScreen(cx + innerHalf, cy - innerHalf);
      const i2 = gridToScreen(cx + innerHalf, cy + innerHalf);
      const i3 = gridToScreen(cx - innerHalf, cy + innerHalf);

      const midPts = [
        gridToScreen(cx - midHalf, cy - midHalf),
        gridToScreen(cx + midHalf, cy - midHalf),
        gridToScreen(cx + midHalf, cy + midHalf),
        gridToScreen(cx - midHalf, cy + midHalf)
      ];

      // 바깥쪽 네온 발광 (2중 글로우)
      traceScreenPoly(gfx, midPts);
      gfx.lineStyle(22 * centerScale * state.boxThickScale, state.glowColor, state.boxAlpha * 0.22);
      gfx.strokePath();

      traceScreenPoly(gfx, midPts);
      gfx.lineStyle(12 * centerScale * state.boxThickScale, state.glowColor, state.boxAlpha * 0.36);
      gfx.strokePath();

      // 4개 사다리꼴 스트립으로 겹침 없는 원근 테두리 채우기
      gfx.fillStyle(state.coreColor, state.boxAlpha * 0.94);
      traceScreenPoly(gfx, [o0, o1, i1, i0]);
      gfx.fillPath();
      traceScreenPoly(gfx, [o1, o2, i2, i1]);
      gfx.fillPath();
      traceScreenPoly(gfx, [o2, o3, i3, i2]);
      gfx.fillPath();
      traceScreenPoly(gfx, [o3, o0, i0, i3]);
      gfx.fillPath();

      // 밝은 중심 코어 라인
      traceScreenPoly(gfx, midPts);
      gfx.lineStyle(2.4 * centerScale, 0xfffde7, state.boxAlpha * 0.52);
      gfx.strokePath();
    }

    // 2) 중앙 X 표시 (12꼭짓점 단일 다각형 -> 반투명 겹침 없음)
    if (state.xAlpha > 0.005) {
      const len = 0.265 * state.xScale;
      const t = 0.068 * state.xScale;
      const angle = Math.PI * 0.25 + state.xAngle;

      const localPlus = [
        [-t, -len], [t, -len], [t, -t],
        [len, -t], [len, t], [t, t],
        [t, len], [-t, len], [-t, t],
        [-len, t], [-len, -t], [-t, -t]
      ];
      const screenPts = localPlus.map(([lx, ly]) => projectTilePt(cx, cy, lx, ly, angle));

      // 바깥쪽 네온 발광
      traceScreenPoly(gfx, screenPts);
      gfx.lineStyle(14 * centerScale, state.glowColor, state.xAlpha * 0.22);
      gfx.strokePath();

      traceScreenPoly(gfx, screenPts);
      gfx.lineStyle(6 * centerScale, state.glowColor, state.xAlpha * 0.42);
      gfx.strokePath();

      // 본체 채우기 & 미세 하이라이트
      traceScreenPoly(gfx, screenPts);
      gfx.fillStyle(lerpColorHex(state.coreColor, 0xfffde7, 0.22), state.xAlpha * 0.96);
      gfx.fillPath();
      gfx.lineStyle(1.4 * centerScale, 0xffffff, state.xAlpha * 0.36);
      gfx.strokePath();
    }
  }

  // ===== 3D 타일 X-Z 기둥 =====
  function drawPillar(gfx, cx, cy, halfXZ, alpha, phase, phaseT) {
    gfx.clear();
    if (halfXZ <= 0.004 || alpha <= 0.004) return;

    const h = CRATER_CFG.pillarHeight;
    const bTL = gridToScreen(cx - halfXZ, cy - halfXZ);
    const bTR = gridToScreen(cx + halfXZ, cy - halfXZ);
    const bBR = gridToScreen(cx + halfXZ, cy + halfXZ);
    const bBL = gridToScreen(cx - halfXZ, cy + halfXZ);

    const tTL = { x: bTL.x, y: bTL.y - h };
    const tTR = { x: bTR.x, y: bTR.y - h };
    const tBR = { x: bBR.x, y: bBR.y - h };
    const tBL = { x: bBL.x, y: bBL.y - h };

    let coreColor, sideColor, backColor, edgeColor, innerStripeAlpha;
    if (phase === 'prep') {
      coreColor = lerpColorHex(CRATER_CFG.orangeCore, CRATER_CFG.yellowCore, phaseT);
      sideColor = lerpColorHex(CRATER_CFG.orangeSide, CRATER_CFG.yellowSide, phaseT);
      backColor = lerpColorHex(CRATER_CFG.orangeBack, CRATER_CFG.yellowBack, phaseT);
      edgeColor = lerpColorHex(CRATER_CFG.orangeGlow, CRATER_CFG.yellowGlow, phaseT);
      innerStripeAlpha = alpha * 0.22;
    } else if (phase === 'snap') {
      coreColor = lerpColorHex(CRATER_CFG.yellowCore, CRATER_CFG.burstCore, phaseT);
      sideColor = lerpColorHex(CRATER_CFG.yellowSide, CRATER_CFG.burstSide, phaseT);
      backColor = sideColor;
      edgeColor = 0xffffff;
      innerStripeAlpha = alpha * 0.48;
    } else {
      const coolT = clamp01(phaseT);
      coreColor = lerpColorHex(CRATER_CFG.burstCore, CRATER_CFG.orangeCore, easeInQuad(coolT));
      sideColor = lerpColorHex(CRATER_CFG.burstSide, CRATER_CFG.orangeSide, easeInQuad(coolT));
      backColor = sideColor;
      edgeColor = lerpColorHex(0xffffff, CRATER_CFG.orangeGlow, coolT);
      innerStripeAlpha = alpha * 0.36;
    }

    // 불투명해질수록(투명도 0% 근처) 안쪽 뒷면·숨은 옆면을 자연스럽게 감춤
    const innerFade = 1 - clamp01((alpha - 0.72) / 0.26);
    const solidBlend = clamp01((alpha - 0.5) / 0.5);
    const showOuterRight = bTR.x > bBR.x;
    const showOuterLeft = bTL.x < bBL.x;

    // 1) 바닥 사각 접지면
    traceScreenPoly(gfx, [bTL, bTR, bBR, bBL]);
    gfx.fillStyle(coreColor, lerpColorHex ? alpha * (0.48 + 0.52 * solidBlend) : alpha);
    gfx.fillPath();

    // 2) 뒷면 (반투명일 때만)
    if (innerFade > 0.01) {
      traceScreenPoly(gfx, [bTL, bTR, tTR, tTL]);
      gfx.fillStyle(backColor, alpha * 0.48 * innerFade);
      gfx.fillPath();
    }

    // 3) 왼쪽 면 / 오른쪽 면 (카메라 시선 기준 바깥쪽 면은 불투명해도 유지)
    const leftAlpha = showOuterLeft
      ? lerpNum(alpha * 0.72, alpha, solidBlend)
      : alpha * 0.62 * innerFade;
    if (leftAlpha > 0.01) {
      traceScreenPoly(gfx, [bBL, bTL, tTL, tBL]);
      gfx.fillStyle(sideColor, leftAlpha);
      gfx.fillPath();
    }

    const rightAlpha = showOuterRight
      ? lerpNum(alpha * 0.72, alpha, solidBlend)
      : alpha * 0.62 * innerFade;
    if (rightAlpha > 0.01) {
      traceScreenPoly(gfx, [bBR, bTR, tTR, tBR]);
      gfx.fillStyle(sideColor, rightAlpha);
      gfx.fillPath();
    }

    // 4) 앞면 본체
    traceScreenPoly(gfx, [bBL, bBR, tBR, tBL]);
    gfx.fillStyle(coreColor, lerpNum(alpha * 0.88, alpha, solidBlend));
    gfx.fillPath();

    // 5) 앞면 중앙 하이라이트 광선 (기둥 에너지감)
    if (halfXZ > 0.03) {
      const innerH = halfXZ * 0.52;
      const sL = gridToScreen(cx - innerH, cy + halfXZ);
      const sR = gridToScreen(cx + innerH, cy + halfXZ);
      traceScreenPoly(gfx, [
        sL,
        sR,
        { x: sR.x, y: sR.y - h },
        { x: sL.x, y: sL.y - h }
      ]);
      gfx.fillStyle(0xffffff, innerStripeAlpha);
      gfx.fillPath();
    }

    // 6) 각진 기둥 모서리 라인
    if (innerFade > 0.05) {
      gfx.lineStyle(1.4, edgeColor, alpha * 0.42 * innerFade);
      gfx.beginPath();
      gfx.moveTo(bTL.x, bTL.y); gfx.lineTo(tTL.x, tTL.y);
      gfx.moveTo(bTR.x, bTR.y); gfx.lineTo(tTR.x, tTR.y);
      gfx.strokePath();
    }

    gfx.lineStyle(2.0, edgeColor, Math.min(1, alpha * 1.05));
    gfx.beginPath();
    gfx.moveTo(bBL.x, bBL.y); gfx.lineTo(tBL.x, tBL.y);
    gfx.moveTo(bBR.x, bBR.y); gfx.lineTo(tBR.x, tBR.y);
    if (showOuterLeft) {
      gfx.moveTo(bTL.x, bTL.y); gfx.lineTo(tTL.x, tTL.y);
    }
    if (showOuterRight) {
      gfx.moveTo(bTR.x, bTR.y); gfx.lineTo(tTR.x, tTR.y);
    }
    gfx.strokePath();

    // 7) 바닥 테두리 림
    traceScreenPoly(gfx, [bTL, bTR, bBR, bBL]);
    gfx.lineStyle(2.0, edgeColor, Math.min(1, alpha * 0.9));
    gfx.strokePath();
  }

  function pickRandomFreeTile() {
    const used = new Set();
    const actives = window.ObstacleManager.getActive('crater');
    for (let i = 0; i < actives.length; i++) {
      if (actives[i].phase === 'prep' || actives[i].phase === 'snap') {
        used.add(`${actives[i].col},${actives[i].row}`);
      }
    }

    const free = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!used.has(`${c},${r}`)) free.push({ col: c, row: r });
      }
    }

    if (free.length > 0) {
      return free[Math.floor(Math.random() * free.length)];
    }
    return {
      col: Math.floor(Math.random() * GRID_SIZE),
      row: Math.floor(Math.random() * GRID_SIZE)
    };
  }

  window.ObstacleManager.register({
    id: 'crater',

    onAttackTick(scene, ctx) {
      if (ctx.tick % CRATER_CFG.tickInterval === 0) {
        const tile = pickRandomFreeTile();
        window.ObstacleManager.spawn(scene, 'crater', tile);
      }
    },

    create(scene, options = {}) {
      const col = Number.isInteger(options.col)
        ? Phaser.Math.Clamp(options.col, 0, GRID_SIZE - 1)
        : pickRandomFreeTile().col;
      const row = Number.isInteger(options.row)
        ? Phaser.Math.Clamp(options.row, 0, GRID_SIZE - 1)
        : pickRandomFreeTile().row;

      const cx = col + 0.5;
      const cy = row + 0.5;

      const groundGfx = scene.add.graphics().setDepth(15);
      const pillarGfx = scene.add.graphics().setDepth(100 + cy * 10 + 1);

      const inst = {
        col,
        row,
        cx,
        cy,
        elapsed: 0,
        burstElapsed: 0,
        phase: 'prep', // 'prep' -> 'snap' -> 'shrink'
        hasHit: false,
        done: false,
        groundGfx,
        pillarGfx,

        update(sc, dt) {
          if (this.done) return;
          this.elapsed += dt;

          const prepD = CRATER_CFG.prepDuration;
          const snapD = CRATER_CFG.snapDuration;
          const shrinkD = CRATER_CFG.shrinkDuration;

          // --- 바닥 경고 상태 계산 ---
          let coreColor, glowColor;
          let boxScale = 1;
          let boxAlpha = 1;
          let boxThickScale = 1;
          let xScale = 1;
          let xAngle = 0;
          let xAlpha = 1;

          // --- 기둥 상태 계산 ---
          let pillarHalf = 0;
          let pillarAlpha = 0;
          let phaseT = 0;

          if (this.elapsed < prepD) {
            this.phase = 'prep';
            phaseT = this.elapsed / prepD;

            // 경고 색: 네온 주황 -> 노란색
            coreColor = lerpColorHex(CRATER_CFG.orangeCore, CRATER_CFG.yellowCore, phaseT);
            glowColor = lerpColorHex(CRATER_CFG.orangeGlow, CRATER_CFG.yellowGlow, phaseT);

            // 박스: 빠르게 나타나서 살짝 숨쉬기
            boxAlpha = clamp01(this.elapsed / 0.11);

            // X: 소환 시 살짝 스핀 + 탄력 팝인
            const spinT = clamp01(this.elapsed / CRATER_CFG.xSpinDuration);
            xAngle = CRATER_CFG.xStartSpin * (1 - easeOutCubic(spinT));
            xScale = lerpNum(0.32, 1.0, easeOutBack(spinT));
            xAlpha = clamp01(this.elapsed / 0.12);

            // 투명 기둥: 타일 1칸(0.50)에서 줄어들면서 투명도 94% -> 50%
            pillarHalf = lerpNum(CRATER_CFG.pillarStartHalf, CRATER_CFG.pillarMidHalf, phaseT);
            pillarAlpha = lerpNum(CRATER_CFG.pillarStartAlpha, CRATER_CFG.pillarMidAlpha, phaseT);
          } else {
            this.burstElapsed = this.elapsed - prepD;
            const bTime = this.burstElapsed;

            coreColor = CRATER_CFG.yellowCore;
            glowColor = CRATER_CFG.burstCore;

            // 박스: 터질 때 커지면서 투명해지는 이펙트
            const boxBurstT = clamp01(bTime / CRATER_CFG.boxBurstDuration);
            const boxEase = easeOutCubic(boxBurstT);
            boxScale = lerpNum(1.0, 1.44, boxEase);
            boxAlpha = 1 - boxEase;
            boxThickScale = lerpNum(1.0, 0.55, boxEase);

            // X: 폭발과 동시에 살짝 커지며 빠르게 소멸
            const xFadeT = clamp01(bTime / CRATER_CFG.xFadeDuration);
            xScale = lerpNum(1.0, 1.2, easeOutCubic(xFadeT));
            xAlpha = 1 - easeOutCubic(xFadeT);

            if (bTime < snapD) {
              this.phase = 'snap';
              phaseT = bTime / snapD;
              const snapEase = easeOutCubic(phaseT);

              // 투명도 50% -> 0%(완전 불투명), 타일 전체를 잡아먹을 정도로 급팽창
              pillarAlpha = lerpNum(CRATER_CFG.pillarMidAlpha, 1.0, snapEase);
              pillarHalf = lerpNum(CRATER_CFG.pillarMidHalf, CRATER_CFG.pillarBurstHalf, snapEase);

              if (!this.hasHit && phaseT >= 0.45) {
                this.tryHitPlayer(sc);
              }
            } else if (bTime < snapD + shrinkD) {
              this.phase = 'shrink';
              phaseT = (bTime - snapD) / shrinkD;

              // 지속 시간 동안 작아짐 (끝부분에만 살짝 부드럽게 페이드아웃)
              pillarHalf = lerpNum(CRATER_CFG.pillarBurstHalf, 0, easeInQuad(phaseT));
              pillarAlpha = phaseT < 0.72 ? 1.0 : lerpNum(1.0, 0.0, (phaseT - 0.72) / 0.28);

              if (!this.hasHit && pillarHalf >= 0.22) {
                this.tryHitPlayer(sc);
              }
            } else {
              this.phase = 'done';
              pillarHalf = 0;
              pillarAlpha = 0;
            }

            // 폭발 직후 카메라 미세 흔들림 (딱 1번)
            if (!this._shook) {
              this._shook = true;
              sc.cameras.main.shake(95, 0.0032);
            }

            if (bTime >= Math.max(snapD + shrinkD, CRATER_CFG.boxBurstDuration)) {
              this.done = true;
            }
          }

          drawWarningFloor(this.groundGfx, this.cx, this.cy, {
            coreColor,
            glowColor,
            boxScale,
            boxAlpha,
            boxThickScale,
            xScale,
            xAngle,
            xAlpha
          });

          drawPillar(this.pillarGfx, this.cx, this.cy, pillarHalf, pillarAlpha, this.phase, phaseT);
        },

        tryHitPlayer(sc) {
          const p = sc.player;
          if (!p) return;
          if (
            Math.abs(p.gx - this.cx) <= CRATER_CFG.hitHalf &&
            Math.abs(p.gy - this.cy) <= CRATER_CFG.hitHalf
          ) {
            this.hasHit = true;
            if (typeof sc.takeDamage === 'function') {
              sc.takeDamage(CRATER_CFG.damage);
            }
          }
        },

        destroy() {
          if (this.groundGfx) this.groundGfx.destroy();
          if (this.pillarGfx) this.pillarGfx.destroy();
        }
      };

      // 생성 첫 프레임 즉시 그려서 깜빡임 방지
      inst.update(scene, 0);
      return inst;
    }
  });
})();
