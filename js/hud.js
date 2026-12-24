// ===== HUD DOM 컨트롤러 =====
const hudDom = {
  attackBar: document.getElementById('attack-bar'),
  bottomHud: document.getElementById('bottom-hud'),
  livesWrap: document.getElementById('lives-wrap'),
  hpFrame: document.getElementById('hp-frame'),
  hpTrail: document.getElementById('hp-trail'),
  hpFill: document.getElementById('hp-fill'),
  hpTicks: document.getElementById('hp-ticks'),
  hpText: document.getElementById('hp-text'),
  lastMaxHp: null,
  trailTimer: null
};

const HEART_SVG_MARKUP = `
  <svg class="heart-icon" viewBox="0 0 32 30" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 26.8C16 26.8 3.2 18.8 3.2 9.9C3.2 5.9 6.3 2.8 10.1 2.8C12.7 2.8 14.9 4.2 16 6.3C17.1 4.2 19.3 2.8 21.9 2.8C25.7 2.8 28.8 5.9 28.8 9.9C28.8 18.8 16 26.8 16 26.8Z"
          fill="url(#hudHeartGrad)" stroke="#0f172a" stroke-width="2.5" stroke-linejoin="round" />
    <ellipse cx="10.2" cy="8.4" rx="2.7" ry="1.5" transform="rotate(-28 10.2 8.4)" fill="#ffffff" fill-opacity="0.58" />
    <circle cx="14.2" cy="11.2" r="0.9" fill="#ffffff" fill-opacity="0.38" />
  </svg>
`;

function updateAttackBarDOM(remaining, inRound = true) {
  if (!inRound) {
    hudDom.attackBar.textContent = '...';
    return;
  }
  const count = Math.max(0, Math.floor(remaining));
  hudDom.attackBar.textContent = `${count} attacks remaining.`;
}

function updateLivesDOM(lives, prevLives = lives) {
  const safeLives = Math.max(0, Math.floor(lives));
  const wrap = hudDom.livesWrap;
  wrap.innerHTML = '';

  if (safeLives === 0) {
    wrap.insertAdjacentHTML('beforeend', HEART_SVG_MARKUP);
    wrap.lastElementChild.classList.add('heart-empty');
    return;
  }

  if (safeLives > 5) {
    wrap.insertAdjacentHTML('beforeend', HEART_SVG_MARKUP);
    if (safeLives > prevLives) wrap.lastElementChild.classList.add('heart-pop');
    const badge = document.createElement('span');
    badge.className = 'lives-count-badge';
    badge.textContent = `×${safeLives}`;
    wrap.appendChild(badge);
    return;
  }

  for (let i = 0; i < safeLives; i++) {
    wrap.insertAdjacentHTML('beforeend', HEART_SVG_MARKUP);
    const svg = wrap.lastElementChild;
    if (safeLives === 1) {
      svg.classList.add('heart-danger');
    } else if (safeLives > prevLives && i === safeLives - 1) {
      svg.classList.add('heart-pop');
    }
  }
}

function rebuildHpTicks(maxHp) {
  if (hudDom.lastMaxHp === maxHp) return;
  hudDom.lastMaxHp = maxHp;
  hudDom.hpTicks.innerHTML = '';
  for (let v = 25; v < maxHp; v += 25) {
    const tick = document.createElement('span');
    tick.className = 'hp-tick';
    tick.style.left = `${(v / maxHp) * 100}%`;
    hudDom.hpTicks.appendChild(tick);
  }
}

function updateHpDOM(hp, maxHp, prevHp = hp) {
  const safeMax = Math.max(1, Math.round(maxHp));
  const safeHp = Math.max(0, Math.min(safeMax, hp));
  const pct = (safeHp / safeMax) * 100;

  rebuildHpTicks(safeMax);

  hudDom.hpFill.classList.remove('hp-mid', 'hp-low');
  if (pct <= 25) hudDom.hpFill.classList.add('hp-low');
  else if (pct <= 55) hudDom.hpFill.classList.add('hp-mid');

  hudDom.hpFill.style.width = `${pct}%`;
  hudDom.hpText.textContent = `${Math.floor(safeHp)} / ${safeMax}`;

  if (hudDom.trailTimer) {
    clearTimeout(hudDom.trailTimer);
    hudDom.trailTimer = null;
  }

  if (safeHp < prevHp) {
    hudDom.hpFrame.classList.remove('hp-shake', 'hp-heal');
    void hudDom.hpFrame.offsetWidth;
    hudDom.hpFrame.classList.add('hp-shake');

    hudDom.trailTimer = setTimeout(() => {
      hudDom.hpTrail.style.width = `${pct}%`;
    }, 140);
  } else {
    hudDom.hpTrail.style.width = `${pct}%`;
    if (safeHp > prevHp) {
      hudDom.hpFrame.classList.remove('hp-shake', 'hp-heal');
      void hudDom.hpFrame.offsetWidth;
      hudDom.hpFrame.classList.add('hp-heal');
    }
  }
}

function setBottomHudDim(isDim) {
  hudDom.bottomHud.classList.toggle('hud-dim', Boolean(isDim));
}
