import { SnakeLadderEngine, DEFAULT_PLAYERS } from './engine.js';
import { BoardRenderer, renderDiePips } from './renderer.js';
import { SoundEngine } from './audio.js';

class SnakeLadderApp {
  constructor() {
    this.engine = new SnakeLadderEngine();
    this.sound = new SoundEngine();

    this.renderer = new BoardRenderer(
      document.getElementById('board-grid'),
      document.getElementById('board-svg'),
      document.getElementById('token-layer'),
      document.getElementById('confetti-canvas')
    );

    this.diceBtn = document.getElementById('dice-btn');
    this.dieFace = document.getElementById('die-face');
    this.diceHint = document.getElementById('dice-hint');
    this.statusBanner = document.getElementById('status-banner');
    this.logList = document.getElementById('turn-log');
    this.rollHistoryEl = document.getElementById('roll-history');
    this.liveRegion = document.getElementById('sr-announcer');

    this.rosterCards = [0, 1, 2, 3].map((i) => document.getElementById(`roster-${i}`));

    this.setupDialog = document.getElementById('setup-dialog');
    this.rulesDialog = document.getElementById('rules-dialog');
    this.victoryDialog = document.getElementById('victory-dialog');

    this.rollHistory = [];
    this.aiTimer = null;
    this.fastMode = localStorage.getItem('sal_fast') === 'true';

    this.initTheme();
    this.bindControls();
    this.startNewMatch(this.loadSavedConfig());
  }

  initTheme() {
    const saved = localStorage.getItem('sal_theme') || 'emerald';
    document.documentElement.dataset.theme = saved;
    this.updateThemeBtn(saved);
  }

  updateThemeBtn(theme) {
    const labels = {
      emerald: '🎨 Emerald',
      neon: '🎨 Neon',
      parchment: '🎨 Parchment'
    };
    document.getElementById('theme-btn').textContent = labels[theme] || '🎨 Theme';
  }

  loadSavedConfig() {
    try {
      const raw = localStorage.getItem('sal_config');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore invalid config
    }
    return {
      players: DEFAULT_PLAYERS,
      mapId: 'classic',
      bounceOvershoot: true,
      bonusOnSix: true,
      arcadeTiles: true
    };
  }

  bindControls() {
    this.diceBtn.addEventListener('click', () => {
      if (this.engine.phase === 'WAIT_ROLL' && this.engine.getActivePlayer().type === 'human') {
        this.performTurn();
      }
    });

    document.getElementById('new-match-btn').addEventListener('click', () => {
      this.populateSetupForm();
      this.setupDialog.showModal();
    });

    document.getElementById('rules-btn').addEventListener('click', () => {
      this.rulesDialog.showModal();
    });

    document.getElementById('mute-btn').addEventListener('click', () => {
      this.syncMuteBtn(this.sound.toggleMute());
    });
    this.syncMuteBtn(this.sound.muted);

    const speedBtn = document.getElementById('speed-btn');
    speedBtn.setAttribute('aria-pressed', String(this.fastMode));
    speedBtn.textContent = this.fastMode ? '⚡ 2× Speed' : '▶ 1× Speed';
    speedBtn.addEventListener('click', () => {
      this.fastMode = !this.fastMode;
      localStorage.setItem('sal_fast', String(this.fastMode));
      speedBtn.setAttribute('aria-pressed', String(this.fastMode));
      speedBtn.textContent = this.fastMode ? '⚡ 2× Speed' : '▶ 1× Speed';
    });

    document.getElementById('theme-btn').addEventListener('click', () => {
      const order = ['emerald', 'neon', 'parchment'];
      const cur = document.documentElement.dataset.theme || 'emerald';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      document.documentElement.dataset.theme = next;
      localStorage.setItem('sal_theme', next);
      this.updateThemeBtn(next);
    });

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => this.applyPreset(btn.dataset.preset));
    });

    document.getElementById('setup-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const players = [0, 1, 2, 3].map((idx) => ({
        id: idx,
        color: DEFAULT_PLAYERS[idx].color,
        name: document.getElementById(`seat-name-${idx}`).value.trim() || DEFAULT_PLAYERS[idx].name,
        type: document.getElementById(`seat-type-${idx}`).value
      }));
      const activeCount = players.filter((p) => p.type !== 'off').length;
      const errEl = document.getElementById('setup-error');
      if (activeCount < 2) {
        errEl.textContent = 'Select at least 2 active players to start.';
        errEl.hidden = false;
        return;
      }
      errEl.hidden = true;
      const config = {
        players,
        mapId: document.getElementById('map-select').value,
        bounceOvershoot: document.getElementById('rule-bounce').checked,
        bonusOnSix: document.getElementById('rule-six-bonus').checked,
        arcadeTiles: document.getElementById('rule-arcade').checked
      };
      localStorage.setItem('sal_config', JSON.stringify(config));
      this.setupDialog.close();
      this.startNewMatch(config);
    });

    document.getElementById('rematch-btn').addEventListener('click', () => {
      this.victoryDialog.close();
      this.startNewMatch(this.loadSavedConfig());
    });

    document.getElementById('victory-setup-btn').addEventListener('click', () => {
      this.victoryDialog.close();
      this.populateSetupForm();
      this.setupDialog.showModal();
    });

    [this.setupDialog, this.rulesDialog, this.victoryDialog].forEach((dlg) => {
      dlg.addEventListener('close', () => {
        dlg.returnValue = '';
      });
    });

    document.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.target.closest('input, select, textarea')) return;
      if (e.code === 'Space') {
        if (this.engine.phase === 'WAIT_ROLL' && this.engine.getActivePlayer().type === 'human') {
          e.preventDefault();
          this.performTurn();
        }
      } else if (e.key.toLowerCase() === 'm') {
        this.syncMuteBtn(this.sound.toggleMute());
      }
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      }
    }
  }

  syncMuteBtn(muted) {
    const btn = document.getElementById('mute-btn');
    btn.setAttribute('aria-pressed', String(muted));
    btn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  }

  applyPreset(preset) {
    const map = {
      '1v1': ['human', 'ai', 'off', 'off'],
      '1v3': ['human', 'ai', 'ai', 'ai'],
      '2p': ['human', 'human', 'off', 'off'],
      '4p': ['human', 'human', 'human', 'human']
    }[preset];
    if (!map) return;
    map.forEach((type, idx) => {
      document.getElementById(`seat-type-${idx}`).value = type;
    });
    document.getElementById('setup-error').hidden = true;
  }

  populateSetupForm() {
    this.engine.players.forEach((p, idx) => {
      document.getElementById(`seat-name-${idx}`).value = p.name;
      document.getElementById(`seat-type-${idx}`).value = p.type;
    });
    document.getElementById('map-select').value = this.engine.mapId;
    document.getElementById('rule-bounce').checked = this.engine.bounceOvershoot;
    document.getElementById('rule-six-bonus').checked = this.engine.bonusOnSix;
    document.getElementById('rule-arcade').checked = this.engine.arcadeTiles;
    document.getElementById('setup-error').hidden = true;
  }

  startNewMatch(config) {
    clearTimeout(this.aiTimer);
    this.engine.configure(config);
    this.rollHistory = [];
    this.logList.innerHTML = '';
    this.rollHistoryEl.innerHTML = '';
    renderDiePips(this.dieFace, 6);

    this.renderer.buildBoard(this.engine);
    this.updateHUD();
    this.pushLog(`Match started on ${this.engine.map.label}.`, 'system');
    this.maybeTriggerAI();
  }

  updateHUD() {
    const active = this.engine.getActivePlayer();

    this.rosterCards.forEach((card, idx) => {
      const p = this.engine.players[idx];
      const off = p.type === 'off';
      card.classList.toggle('is-off', off);
      card.classList.toggle('is-active', idx === this.engine.currentPlayer && this.engine.phase !== 'GAME_OVER');

      const pos = this.engine.positions[idx];
      const st = this.engine.stats[idx];
      card.querySelector('.roster-name').textContent = p.name;
      card.querySelector('.roster-badge').textContent = off
        ? 'OFF'
        : this.engine.shields[idx]
          ? '🛡️ SHIELD'
          : p.type === 'ai'
            ? 'BOT'
            : 'YOU';
      card.querySelector('.roster-pos').textContent = off ? '—' : pos === 0 ? 'Start' : `Tile ${pos}`;
      card.querySelector('.progress-fill').style.width = `${off ? 0 : pos}%`;
      card.querySelector('.roster-stat').textContent = off ? '' : `🪜 ${st.ladders} · 🐍 ${st.snakes}`;
    });

    this.diceBtn.dataset.color = active.color;
    this.diceBtn.disabled = !(this.engine.phase === 'WAIT_ROLL' && active.type === 'human');

    if (this.engine.phase === 'WAIT_ROLL') {
      this.diceHint.textContent = active.type === 'human' ? 'Roll (Space)' : `${active.name} rolling…`;
      this.setStatus(`${active.name}'s turn — Roll the die!`);
    }
  }

  setStatus(text) {
    this.statusBanner.textContent = text;
    this.liveRegion.textContent = text;
  }

  pushLog(text, color = 'system') {
    const li = document.createElement('li');
    li.className = `log-item log-${color}`;
    li.textContent = text;
    this.logList.prepend(li);
    while (this.logList.children.length > 18) {
      this.logList.lastElementChild.remove();
    }
  }

  pushRollChip(value, color) {
    this.rollHistory.unshift({ value, color });
    if (this.rollHistory.length > 7) this.rollHistory.pop();
    this.rollHistoryEl.innerHTML = this.rollHistory
      .map((item) => `<span class="roll-chip chip-${item.color}">${item.value}</span>`)
      .join('');
  }

  async performTurn() {
    if (this.engine.phase !== 'WAIT_ROLL') return;
    const player = this.engine.getActivePlayer();

    this.engine.phase = 'ANIMATING';
    this.diceBtn.disabled = true;
    this.diceBtn.classList.add('rolling');

    const ticks = this.fastMode ? 5 : 9;
    const tickMs = this.fastMode ? 28 : 42;
    for (let i = 0; i < ticks; i++) {
      renderDiePips(this.dieFace, Math.floor(Math.random() * 6) + 1);
      this.sound.diceTick();
      await this.pause(tickMs);
    }

    this.diceBtn.classList.remove('rolling');
    this.engine.phase = 'WAIT_ROLL';
    const res = this.engine.rollAndResolve();
    renderDiePips(this.dieFace, res.value);
    this.pushRollChip(res.value, player.color);
    this.sound.diceLand(res.value === 6);

    if (res.forfeitedThreeSixes) {
      this.setStatus(`${player.name} rolled three 6s — turn forfeited!`);
      this.pushLog(`${player.name} rolled 6-6-6 (turn lost).`, player.color);
      await this.pause(this.fastMode ? 420 : 800);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
      return;
    }

    if (res.hopPath.length === 0) {
      this.sound.bounce();
      this.setStatus(`${player.name} rolled ${res.value} — needs exact ${100 - res.from} to finish.`);
      this.pushLog(`${player.name} rolled ${res.value} (overshot 100).`, player.color);
      await this.pause(this.fastMode ? 360 : 680);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
      return;
    }

    this.setStatus(`${player.name} rolled ${res.value} → moving to ${res.landedTile}`);
    await this.renderer.animateHops(
      this.engine,
      player.id,
      res.hopPath,
      this.fastMode,
      (step) => this.sound.hop(step),
      () => this.sound.bounce()
    );

    if (res.transition) {
      if (res.transition.type === 'ladder') {
        const gain = res.transition.to - res.transition.from;
        this.sound.ladderClimb();
        this.setStatus(`${player.name} climbed a ladder (${res.transition.from} → ${res.transition.to})!`);
        this.renderer.spawnFloatingTag(res.transition.to, `+${gain} 🪜`, 'ladder');
        await this.renderer.animateLadderClimb(player.id, res.transition.from, res.transition.to, this.fastMode);
        this.pushLog(`${player.name} climbed ladder ${res.transition.from} → ${res.transition.to} (+${gain})!`, player.color);
      } else if (res.transition.type === 'snake') {
        const drop = res.transition.from - res.transition.to;
        this.sound.snakeSlide();
        this.setStatus(`Oh no! ${player.name} bitten by a snake (${res.transition.from} → ${res.transition.to})!`);
        this.renderer.spawnFloatingTag(res.transition.to, `-${drop} 🐍`, 'snake');
        await this.renderer.animateSnakeSlide(player.id, res.transition.from, res.transition.to, this.fastMode);
        this.pushLog(`${player.name} slid down snake ${res.transition.from} → ${res.transition.to} (-${drop}).`, player.color);
      } else if (res.transition.type === 'shielded') {
        this.sound.shieldBlock();
        this.renderer.spawnFloatingTag(res.transition.from, '🛡️ Blocked!', 'power');
        this.setStatus(`${player.name}'s Snake Shield blocked the bite at ${res.transition.from}!`);
        this.pushLog(`${player.name} blocked snake at ${res.transition.from} with Shield!`, player.color);
      }
    } else if (res.powerUp) {
      this.sound.powerUp();
      const labels = {
        shield: '🛡️ Snake Shield Ready!',
        boost: '⚡ Turbo +3 Boost!',
        reroll: '🎲 Extra Roll Earned!'
      };
      this.renderer.spawnFloatingTag(res.finalTile, labels[res.powerUp], 'power');
      this.setStatus(`${player.name} triggered ${labels[res.powerUp]}`);
      this.pushLog(`${player.name} picked up ${labels[res.powerUp]}`, player.color);
    } else {
      this.pushLog(`${player.name} rolled ${res.value} → tile ${res.finalTile}.`, player.color);
    }

    this.renderer.syncTokens(this.engine);

    if (res.won) {
      this.sound.victory();
      this.updateHUD();
      this.showVictoryModal();
      return;
    }

    if (res.bonusTurn) {
      this.engine.phase = 'WAIT_ROLL';
      this.updateHUD();
      this.setStatus(`Bonus roll for ${player.name}!`);
      this.maybeTriggerAI();
    } else {
      await this.pause(this.fastMode ? 180 : 340);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
    }
  }

  maybeTriggerAI() {
    clearTimeout(this.aiTimer);
    if (this.engine.phase !== 'WAIT_ROLL') return;
    if (this.engine.getActivePlayer().type !== 'ai') return;
    this.aiTimer = setTimeout(() => {
      this.performTurn();
    }, this.fastMode ? 280 : 540);
  }

  showVictoryModal() {
    this.renderer.launchConfetti();
    const winner = this.engine.players[this.engine.rankings[0]];
    document.getElementById('victory-headline').textContent = `${winner.name} Reached the Summit!`;

    const medals = ['🥇 1st Place', '🥈 2nd Place', '🥉 3rd Place', '4th Place'];
    document.getElementById('podium-body').innerHTML = this.engine.rankings
      .map((pId, rank) => {
        const p = this.engine.players[pId];
        const st = this.engine.stats[pId];
        return `
          <tr>
            <td><strong>${medals[rank]}</strong></td>
            <td><span class="dot dot-${p.color}"></span>${p.name}</td>
            <td>${this.engine.positions[pId]}/100</td>
            <td>${st.ladders}</td>
            <td>${st.snakes}</td>
          </tr>`;
      })
      .join('');

    this.victoryDialog.showModal();
  }

  pause(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.snakeLadderApp = new SnakeLadderApp();
});
