import { squareToGrid, squareToSvgPoint } from './engine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const SNAKE_PALETTES = [
  { body: '#ff3b30', stripe: '#fecaca', eye: '#fef08a' },
  { body: '#bf5af2', stripe: '#e9d5ff', eye: '#fde047' },
  { body: '#ff9f0a', stripe: '#fde68a', eye: '#fef9c3' },
  { body: '#ff375f', stripe: '#fbcfe8', eye: '#fef08a' },
  { body: '#30d158', stripe: '#bbf7d0', eye: '#fef08a' }
];

export class BoardRenderer {
  constructor(gridEl, svgEl, tokenLayerEl, boardFrameEl, inspectPillEl, confettiCanvas) {
    this.gridEl = gridEl;
    this.svgEl = svgEl;
    this.tokenLayerEl = tokenLayerEl;
    this.boardFrameEl = boardFrameEl;
    this.inspectPillEl = inspectPillEl;
    this.confettiCanvas = confettiCanvas;
    this.tokenEls = new Map();
    this.snakePaths = new Map();
    this.snakeGroups = new Map();
    this.ladderEls = new Map();
    this.summitTileEl = null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  buildBoard(engine) {
    this.gridEl.innerHTML = '';
    this.svgEl.innerHTML = '';
    this.tokenLayerEl.innerHTML = '';
    this.tokenEls.clear();
    this.snakePaths.clear();
    this.snakeGroups.clear();
    this.ladderEls.clear();
    this.summitTileEl = null;

    const cellsByRC = new Array(100);
    for (let n = 1; n <= 100; n++) {
      const { row, col } = squareToGrid(n);
      cellsByRC[row * 10 + col] = n;
    }

    const powerMeta = {
      shield: { icon: '🛡️', label: 'Snake Shield (blocks next snake bite)' },
      boost: { icon: '⚡', label: 'Turbo Boost (+3 squares)' },
      reroll: { icon: '🎲', label: 'Extra Roll' },
      warp: { icon: '🌀', label: 'Portal Warp (+5 squares)' },
      trap: { icon: '💣', label: 'Venom Trap (-3 squares unless shielded)' }
    };

    const frag = document.createDocumentFragment();
    for (let idx = 0; idx < 100; idx++) {
      const n = cellsByRC[idx];
      const { row, col } = squareToGrid(n);
      const tile = document.createElement('div');
      const isAlt = (row + col) % 2 === 1;
      tile.className = `tile ${isAlt ? 'tile-alt' : 'tile-base'}`;
      tile.dataset.square = String(n);

      if (n === 100) {
        tile.classList.add('tile-summit');
        this.summitTileEl = tile;
      }
      if (n === 1) tile.classList.add('tile-start');

      const ladderDest = engine.map.ladders[n];
      const snakeDest = engine.map.snakes[n];
      const powerKind = engine.arcadeTiles ? engine.map.powerTiles[n] : null;

      if (ladderDest) tile.classList.add('tile-ladder-base');
      if (snakeDest) tile.classList.add('tile-snake-head');

      const numSpan = document.createElement('span');
      numSpan.className = 'tile-num';
      numSpan.textContent = String(n);
      tile.appendChild(numSpan);

      if (n === 100) {
        const crown = document.createElement('span');
        crown.className = 'tile-badge';
        crown.textContent = '👑';
        tile.appendChild(crown);
      } else if (n === 1) {
        const flag = document.createElement('span');
        flag.className = 'tile-badge';
        flag.textContent = '🚩';
        tile.appendChild(flag);
      } else if (powerKind) {
        const meta = powerMeta[powerKind];
        tile.classList.add('tile-power', `power-${powerKind}`);
        const badge = document.createElement('span');
        badge.className = 'tile-badge power-badge';
        badge.textContent = meta.icon;
        tile.appendChild(badge);
      }

      // Interactive hover inspector for snakes, ladders, and power tiles
      if (ladderDest || snakeDest || powerKind) {
        tile.addEventListener('mouseenter', () => {
          if (ladderDest) {
            this.ladderEls.get(`${n}-${ladderDest}`)?.classList.add('highlight');
            this.showInspect(`🪜 Ladder: Tile ${n} → ${ladderDest} (+${ladderDest - n})`);
          } else if (snakeDest) {
            this.snakeGroups.get(`${n}-${snakeDest}`)?.classList.add('highlight');
            this.showInspect(`🐍 Snake: Tile ${n} → ${snakeDest} (-${n - snakeDest})`);
          } else if (powerKind) {
            this.showInspect(`${powerMeta[powerKind].icon} ${powerMeta[powerKind].label}`);
          }
        });
        tile.addEventListener('mouseleave', () => {
          if (ladderDest) this.ladderEls.get(`${n}-${ladderDest}`)?.classList.remove('highlight');
          if (snakeDest) this.snakeGroups.get(`${n}-${snakeDest}`)?.classList.remove('highlight');
          this.hideInspect();
        });
      }

      frag.appendChild(tile);
    }
    this.gridEl.appendChild(frag);

    const defs = document.createElementNS(SVG_NS, 'defs');
    defs.innerHTML = `
      <filter id="piece-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#020617" flood-opacity="0.45"/>
      </filter>
    `;
    this.svgEl.appendChild(defs);

    Object.entries(engine.map.ladders).forEach(([fromStr, to]) => {
      this.drawLadder(Number(fromStr), to);
    });

    Object.entries(engine.map.snakes).forEach(([headStr, tail], index) => {
      this.drawSnake(Number(headStr), tail, SNAKE_PALETTES[index % SNAKE_PALETTES.length]);
    });

    for (const pId of engine.activeIds) {
      const p = engine.players[pId];
      const token = document.createElement('div');
      token.className = `player-token token-${p.color}`;
      token.id = `token-${pId}`;
      token.innerHTML = `<span class="token-core">${p.name.slice(0, 1).toUpperCase()}</span><span class="shield-aura" aria-hidden="true">🛡️</span>`;
      this.tokenLayerEl.appendChild(token);
      this.tokenEls.set(pId, token);
    }

    this.syncTokens(engine);
  }

  showInspect(text) {
    if (!this.inspectPillEl) return;
    this.inspectPillEl.textContent = text;
    this.inspectPillEl.hidden = false;
  }

  hideInspect() {
    if (!this.inspectPillEl) return;
    this.inspectPillEl.hidden = true;
  }

  drawLadder(from, to) {
    const a = squareToSvgPoint(from);
    const b = squareToSvgPoint(to);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const nx = (-dy / len) * 14;
    const ny = (dx / len) * 14;

    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'svg-ladder');
    g.setAttribute('filter', 'url(#piece-shadow)');

    const rail1 = document.createElementNS(SVG_NS, 'line');
    rail1.setAttribute('x1', (a.x + nx).toFixed(1));
    rail1.setAttribute('y1', (a.y + ny).toFixed(1));
    rail1.setAttribute('x2', (b.x + nx).toFixed(1));
    rail1.setAttribute('y2', (b.y + ny).toFixed(1));
    rail1.setAttribute('class', 'ladder-rail');

    const rail2 = document.createElementNS(SVG_NS, 'line');
    rail2.setAttribute('x1', (a.x - nx).toFixed(1));
    rail2.setAttribute('y1', (a.y - ny).toFixed(1));
    rail2.setAttribute('x2', (b.x - nx).toFixed(1));
    rail2.setAttribute('y2', (b.y - ny).toFixed(1));
    rail2.setAttribute('class', 'ladder-rail');

    const steps = Math.max(3, Math.floor(len / 34));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const cx = a.x + dx * t;
      const cy = a.y + dy * t;
      const rung = document.createElementNS(SVG_NS, 'line');
      rung.setAttribute('x1', (cx + nx).toFixed(1));
      rung.setAttribute('y1', (cy + ny).toFixed(1));
      rung.setAttribute('x2', (cx - nx).toFixed(1));
      rung.setAttribute('y2', (cy - ny).toFixed(1));
      rung.setAttribute('class', 'ladder-rung');
      g.appendChild(rung);
    }

    g.appendChild(rail1);
    g.appendChild(rail2);
    this.svgEl.appendChild(g);
    this.ladderEls.set(`${from}-${to}`, g);
  }

  drawSnake(head, tail, palette) {
    const a = squareToSvgPoint(head);
    const b = squareToSvgPoint(tail);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;

    const waves = Math.max(2, Math.round(len / 130));
    const amp = Math.min(44, Math.max(24, len * 0.14));

    let d = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)}`;
    for (let i = 0; i < waves; i++) {
      const t0 = i / waves;
      const t1 = (i + 1) / waves;
      const dir = i % 2 === 0 ? 1 : -1;
      const cp1x = a.x + dx * (t0 + (t1 - t0) * 0.35) + nx * amp * dir;
      const cp1y = a.y + dy * (t0 + (t1 - t0) * 0.35) + ny * amp * dir;
      const cp2x = a.x + dx * (t0 + (t1 - t0) * 0.7) - nx * amp * 0.65 * dir;
      const cp2y = a.y + dy * (t0 + (t1 - t0) * 0.7) - ny * amp * 0.65 * dir;
      const ex = a.x + dx * t1;
      const ey = a.y + dy * t1;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    }

    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'svg-snake');
    g.setAttribute('filter', 'url(#piece-shadow)');

    const body = document.createElementNS(SVG_NS, 'path');
    body.setAttribute('d', d);
    body.setAttribute('fill', 'none');
    body.setAttribute('stroke', palette.body);
    body.setAttribute('stroke-width', '18');
    body.setAttribute('stroke-linecap', 'round');

    const stripe = document.createElementNS(SVG_NS, 'path');
    stripe.setAttribute('d', d);
    stripe.setAttribute('fill', 'none');
    stripe.setAttribute('stroke', palette.stripe);
    stripe.setAttribute('stroke-width', '6');
    stripe.setAttribute('stroke-dasharray', '10 14');
    stripe.setAttribute('stroke-linecap', 'round');

    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const headGroup = document.createElementNS(SVG_NS, 'g');
    headGroup.setAttribute('transform', `translate(${a.x.toFixed(1)}, ${a.y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`);
    headGroup.innerHTML = `
      <path d="M-10,-4 L-24,-10 M-10,4 L-24,10" stroke="#fb7185" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="0" cy="0" rx="15" ry="12" fill="${palette.body}" stroke="#0f172a" stroke-width="2"/>
      <circle cx="-4" cy="-5" r="3.4" fill="${palette.eye}"/>
      <circle cx="-4" cy="5" r="3.4" fill="${palette.eye}"/>
      <circle cx="-4.8" cy="-5" r="1.5" fill="#0f172a"/>
      <circle cx="-4.8" cy="5" r="1.5" fill="#0f172a"/>
    `;

    g.appendChild(body);
    g.appendChild(stripe);
    g.appendChild(headGroup);
    this.svgEl.appendChild(g);
    this.snakePaths.set(`${head}-${tail}`, body);
    this.snakeGroups.set(`${head}-${tail}`, g);
  }

  getCoordsPercent(square, playerIdx, occupancyGroup = null) {
    if (square <= 0) {
      return { x: 4 + playerIdx * 5.2, y: 95.5 };
    }
    const { row, col } = squareToGrid(square);
    let x = col * 10 + 5;
    let y = row * 10 + 5;
    if (occupancyGroup && occupancyGroup.length > 1) {
      const idx = occupancyGroup.indexOf(playerIdx);
      const offsets = [
        [-1.8, -1.8],
        [1.8, -1.8],
        [-1.8, 1.8],
        [1.8, 1.8]
      ];
      x += offsets[idx % 4][0];
      y += offsets[idx % 4][1];
    }
    return { x, y };
  }

  syncTokens(engine) {
    const groups = new Map();
    let anyoneClose = false;
    for (const pId of engine.activeIds) {
      const sq = engine.positions[pId];
      if (sq >= 90 && sq < 100) anyoneClose = true;
      if (!groups.has(sq)) groups.set(sq, []);
      groups.get(sq).push(pId);
    }

    if (this.summitTileEl) {
      this.summitTileEl.classList.toggle('summit-near', anyoneClose && engine.phase !== 'GAME_OVER');
    }

    for (const pId of engine.activeIds) {
      const el = this.tokenEls.get(pId);
      if (!el) continue;
      const sq = engine.positions[pId];
      const pos = this.getCoordsPercent(sq, pId, sq > 0 ? groups.get(sq) : null);
      el.style.left = `${pos.x}%`;
      el.style.top = `${pos.y}%`;
      el.classList.toggle('active-pawn', pId === engine.currentPlayer && engine.phase !== 'GAME_OVER');
      el.classList.toggle('has-shield', engine.shields[pId]);
    }
  }

  async animateHops(engine, playerIdx, hopPath, fastMode, onHop, onBounce) {
    const el = this.tokenEls.get(playerIdx);
    if (!el || hopPath.length === 0) return;
    if (this.reducedMotion) {
      const last = hopPath[hopPath.length - 1];
      const pos = this.getCoordsPercent(last, playerIdx);
      el.style.left = `${pos.x}%`;
      el.style.top = `${pos.y}%`;
      return;
    }

    const stepMs = fastMode ? 85 : 140;
    let passed100 = false;
    for (let i = 0; i < hopPath.length; i++) {
      const sq = hopPath[i];
      const pos = this.getCoordsPercent(sq, playerIdx);
      el.style.left = `${pos.x}%`;
      el.style.top = `${pos.y}%`;
      el.classList.remove('hop');
      void el.offsetWidth;
      el.classList.add('hop');
      if (passed100 && onBounce) {
        onBounce();
        passed100 = false;
      } else if (onHop) {
        onHop(i);
      }
      if (sq === 100 && i < hopPath.length - 1) passed100 = true;
      await new Promise((r) => setTimeout(r, stepMs));
    }
    el.classList.remove('hop');
  }

  async animateLadderClimb(playerIdx, from, to, fastMode) {
    const el = this.tokenEls.get(playerIdx);
    const ladderGroup = this.ladderEls.get(`${from}-${to}`);
    if (ladderGroup) ladderGroup.classList.add('highlight');

    const dest = this.getCoordsPercent(to, playerIdx);
    if (!el || this.reducedMotion) {
      if (el) {
        el.style.left = `${dest.x}%`;
        el.style.top = `${dest.y}%`;
      }
      if (ladderGroup) ladderGroup.classList.remove('highlight');
      return;
    }

    const duration = fastMode ? 320 : 560;
    const startPos = this.getCoordsPercent(from, playerIdx);
    await this.animateLinear(el, startPos, dest, duration);
    if (ladderGroup) ladderGroup.classList.remove('highlight');
  }

  async animateSnakeSlide(playerIdx, head, tail, fastMode) {
    const el = this.tokenEls.get(playerIdx);
    const pathEl = this.snakePaths.get(`${head}-${tail}`);
    const snakeGroup = this.snakeGroups.get(`${head}-${tail}`);
    const dest = this.getCoordsPercent(tail, playerIdx);

    if (snakeGroup) snakeGroup.classList.add('highlight');

    if (!el || !pathEl || this.reducedMotion) {
      if (el) {
        el.style.left = `${dest.x}%`;
        el.style.top = `${dest.y}%`;
      }
      if (snakeGroup) snakeGroup.classList.remove('highlight');
      return;
    }

    const totalLen = pathEl.getTotalLength();
    const duration = fastMode ? 420 : 760;
    el.classList.add('sliding');

    await new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        const rawT = Math.min(1, (now - start) / duration);
        const t = -(Math.cos(Math.PI * rawT) - 1) / 2;
        const pt = pathEl.getPointAtLength(t * totalLen);
        el.style.left = `${(pt.x / 10).toFixed(2)}%`;
        el.style.top = `${(pt.y / 10).toFixed(2)}%`;
        if (rawT < 1) requestAnimationFrame(step);
        else {
          el.classList.remove('sliding');
          resolve();
        }
      };
      requestAnimationFrame(step);
    });

    if (snakeGroup) snakeGroup.classList.remove('highlight');
  }

  animateLinear(el, fromPct, toPct, duration) {
    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        const rawT = Math.min(1, (now - start) / duration);
        const t = 1 - Math.pow(1 - rawT, 3);
        el.style.left = `${(fromPct.x + (toPct.x - fromPct.x) * t).toFixed(2)}%`;
        el.style.top = `${(fromPct.y + (toPct.y - fromPct.y) * t).toFixed(2)}%`;
        if (rawT < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  spawnFloatingTag(square, text, variant = 'ladder') {
    if (this.reducedMotion) return;
    const { row, col } = squareToGrid(square);
    const tag = document.createElement('div');
    tag.className = `float-tag tag-${variant}`;
    tag.textContent = text;
    tag.style.left = `${col * 10 + 5}%`;
    tag.style.top = `${row * 10 + 3}%`;
    this.tokenLayerEl.appendChild(tag);
    setTimeout(() => tag.remove(), 1100);
  }

  spawnEmote(playerIdx, emoji) {
    if (this.reducedMotion) return;
    const tokenEl = this.tokenEls.get(playerIdx);
    if (!tokenEl) return;
    const bubble = document.createElement('div');
    bubble.className = 'emote-bubble';
    bubble.textContent = emoji;
    bubble.style.left = tokenEl.style.left || '8%';
    bubble.style.top = tokenEl.style.top || '92%';
    this.tokenLayerEl.appendChild(bubble);
    setTimeout(() => bubble.remove(), 1450);
  }

  shakeBoard() {
    if (this.reducedMotion || !this.boardFrameEl) return;
    this.boardFrameEl.classList.remove('board-shake');
    void this.boardFrameEl.offsetWidth;
    this.boardFrameEl.classList.add('board-shake');
  }

  launchConfetti() {
    const canvas = this.confettiCanvas;
    if (!canvas || this.reducedMotion) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.hidden = false;

    const colors = ['#fb7185', '#22d3ee', '#fbbf24', '#a78bfa', '#34d399'];
    const particles = Array.from({ length: 140 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 180,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4.4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rot += p.vRot;
        if (p.y < canvas.height + 30) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      frame += 1;
      if (alive && frame < 230) requestAnimationFrame(tick);
      else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.hidden = true;
      }
    };
    requestAnimationFrame(tick);
  }
}

export function setCubeDieFace(cubeEl, value, spinCycles = 0) {
  const faceTargets = {
    1: { x: 0, y: 0 },
    2: { x: 0, y: -90 },
    3: { x: -90, y: 0 },
    4: { x: 90, y: 0 },
    5: { x: 0, y: 90 },
    6: { x: 0, y: 180 }
  };
  const target = faceTargets[value] || faceTargets[1];
  const rx = target.x + spinCycles * 360;
  const ry = target.y + spinCycles * 360;
  cubeEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
}
