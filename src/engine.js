/**
 * Pure Snakes & Ladders game rules engine & boustrophedon coordinate math.
 */

export const BOARD_MAPS = {
  classic: {
    label: 'Emerald Canopy (Balanced)',
    ladders: {
      4: 25,
      9: 31,
      21: 42,
      28: 76,
      36: 57,
      51: 67,
      71: 92,
      80: 99
    },
    snakes: {
      17: 7,
      34: 12,
      54: 32,
      62: 19,
      64: 44,
      87: 38,
      95: 75,
      98: 79
    },
    powerTiles: {
      14: 'shield',
      35: 'boost',
      59: 'reroll',
      82: 'shield'
    }
  },
  highstakes: {
    label: 'Serpent Gauntlet (High Stakes)',
    ladders: {
      3: 22,
      8: 30,
      20: 41,
      33: 69,
      50: 72,
      63: 84,
      74: 93
    },
    snakes: {
      16: 5,
      27: 11,
      43: 18,
      56: 37,
      66: 45,
      78: 40,
      89: 52,
      96: 58,
      99: 61
    },
    powerTiles: {
      14: 'boost',
      35: 'shield',
      59: 'reroll',
      82: 'boost'
    }
  },
  twintowers: {
    label: 'Twin Towers (Rapid Climbs)',
    ladders: {
      5: 26,
      11: 49,
      22: 58,
      44: 77,
      53: 88,
      68: 94
    },
    snakes: {
      29: 9,
      46: 15,
      64: 24,
      73: 39,
      85: 42,
      97: 61
    },
    powerTiles: {
      14: 'shield',
      35: 'reroll',
      59: 'boost',
      82: 'shield'
    }
  },
  monsoon: {
    label: 'Monsoon Citadel (Portals & Traps)',
    ladders: {
      6: 27,
      13: 48,
      25: 55,
      41: 79,
      52: 84,
      70: 93
    },
    snakes: {
      29: 8,
      46: 19,
      63: 31,
      76: 37,
      89: 50,
      96: 60,
      98: 67
    },
    powerTiles: {
      15: 'shield',
      34: 'warp',
      54: 'trap',
      68: 'reroll',
      81: 'boost',
      87: 'shield'
    }
  }
};

export const DEFAULT_PLAYERS = [
  { id: 0, color: 'coral', name: 'Crimson', type: 'human' },
  { id: 1, color: 'cyan', name: 'Viper AI', type: 'ai' },
  { id: 2, color: 'amber', name: 'Solaris AI', type: 'off' },
  { id: 3, color: 'violet', name: 'Nebula AI', type: 'off' }
];

export function squareToGrid(square) {
  const clamped = Math.max(1, Math.min(100, square));
  const rowFromBottom = Math.floor((clamped - 1) / 10);
  const row = 9 - rowFromBottom;
  const offset = (clamped - 1) % 10;
  const col = rowFromBottom % 2 === 0 ? offset : 9 - offset;
  return { row, col };
}

export function squareToSvgPoint(square) {
  const { row, col } = squareToGrid(square);
  return {
    x: col * 100 + 50,
    y: row * 100 + 50
  };
}

export class SnakeLadderEngine {
  constructor(config = {}) {
    this.configure(config);
  }

  configure({
    players,
    mapId = 'classic',
    bounceOvershoot = true,
    bonusOnSix = true,
    arcadeTiles = true
  } = {}) {
    const source = players || DEFAULT_PLAYERS;
    this.players = source.map((p, idx) => ({
      id: idx,
      color: DEFAULT_PLAYERS[idx].color,
      name: (p.name || DEFAULT_PLAYERS[idx].name).trim().slice(0, 14) || DEFAULT_PLAYERS[idx].name,
      type: p.type || 'off'
    }));

    this.activeIds = this.players.filter((p) => p.type !== 'off').map((p) => p.id);
    if (this.activeIds.length < 2) {
      this.players[0].type = 'human';
      this.players[1].type = 'ai';
      this.activeIds = [0, 1];
    }

    this.mapId = BOARD_MAPS[mapId] ? mapId : 'classic';
    this.map = BOARD_MAPS[this.mapId];
    this.bounceOvershoot = Boolean(bounceOvershoot);
    this.bonusOnSix = Boolean(bonusOnSix);
    this.arcadeTiles = Boolean(arcadeTiles);

    this.reset();
  }

  reset() {
    this.positions = [0, 0, 0, 0];
    this.shields = [false, false, false, false];
    this.charms = [1, 1, 1, 1];
    this.stats = [0, 1, 2, 3].map(() => ({
      rolls: 0,
      sixes: 0,
      ladders: 0,
      snakes: 0,
      blocked: 0,
      bestClimb: 0
    }));
    this.currentSeatPos = 0;
    this.currentPlayer = this.activeIds[0];
    this.consecutiveSixes = 0;
    this.diceValue = 0;
    this.phase = 'WAIT_ROLL';
    this.rankings = [];
    this.turnCount = 0;
  }

  exportSnapshot() {
    return {
      v: 2,
      players: this.players,
      mapId: this.mapId,
      bounceOvershoot: this.bounceOvershoot,
      bonusOnSix: this.bonusOnSix,
      arcadeTiles: this.arcadeTiles,
      positions: [...this.positions],
      shields: [...this.shields],
      charms: [...this.charms],
      stats: this.stats.map((s) => ({ ...s })),
      currentSeatPos: this.currentSeatPos,
      currentPlayer: this.currentPlayer,
      consecutiveSixes: this.consecutiveSixes,
      diceValue: this.diceValue,
      phase: this.phase === 'ANIMATING' ? 'WAIT_ROLL' : this.phase,
      rankings: [...this.rankings],
      turnCount: this.turnCount
    };
  }

  importSnapshot(snap) {
    if (!snap || snap.v !== 2 || !Array.isArray(snap.positions)) return false;
    this.configure({
      players: snap.players,
      mapId: snap.mapId,
      bounceOvershoot: snap.bounceOvershoot,
      bonusOnSix: snap.bonusOnSix,
      arcadeTiles: snap.arcadeTiles
    });
    this.positions = [...snap.positions];
    this.shields = [...snap.shields];
    this.charms = Array.isArray(snap.charms) ? [...snap.charms] : [1, 1, 1, 1];
    this.stats = snap.stats.map((s) => ({ ...s }));
    this.currentSeatPos = snap.currentSeatPos ?? 0;
    this.currentPlayer = snap.currentPlayer ?? this.activeIds[0];
    this.consecutiveSixes = snap.consecutiveSixes ?? 0;
    this.diceValue = snap.diceValue ?? 0;
    this.phase = snap.phase === 'GAME_OVER' ? 'GAME_OVER' : 'WAIT_ROLL';
    this.rankings = Array.isArray(snap.rankings) ? [...snap.rankings] : [];
    this.turnCount = snap.turnCount ?? 0;
    return true;
  }

  getActivePlayer() {
    return this.players[this.currentPlayer];
  }

  rollAndResolve(forcedValue = null, useGraceCharm = false) {
    if (this.phase !== 'WAIT_ROLL') return null;

    const pIdx = this.currentPlayer;
    const value = forcedValue ?? (Math.floor(Math.random() * 6) + 1);
    let charmUsed = false;
    let tempTurnShield = false;
    if (useGraceCharm && this.charms[pIdx] > 0) {
      this.charms[pIdx] -= 1;
      charmUsed = true;
      tempTurnShield = true;
    }
    const effectiveSteps = charmUsed ? Math.min(7, value + 1) : value;
    this.diceValue = value;
    this.turnCount += 1;
    this.stats[pIdx].rolls += 1;

    if (value === 6) {
      this.stats[pIdx].sixes += 1;
      this.consecutiveSixes += 1;
    } else {
      this.consecutiveSixes = 0;
    }

    if (this.bonusOnSix && this.consecutiveSixes >= 3) {
      this.consecutiveSixes = 0;
      return {
        playerIdx: pIdx,
        value,
        forfeitedThreeSixes: true,
        from: this.positions[pIdx],
        hopPath: [],
        landedTile: this.positions[pIdx],
        transition: null,
        powerUp: null,
        finalTile: this.positions[pIdx],
        bonusTurn: false,
        won: false
      };
    }

    const start = this.positions[pIdx];
    const hopPath = [];
    let bounced = false;
    let landedTile = start;

    if (start + effectiveSteps <= 100) {
      for (let s = start + 1; s <= start + effectiveSteps; s++) {
        hopPath.push(s);
      }
      landedTile = start + effectiveSteps;
    } else if (this.bounceOvershoot) {
      bounced = true;
      for (let s = start + 1; s <= 100; s++) {
        hopPath.push(s);
      }
      const overshoot = start + effectiveSteps - 100;
      for (let b = 1; b <= overshoot; b++) {
        hopPath.push(100 - b);
      }
      landedTile = 100 - overshoot;
    } else {
      landedTile = start;
    }

    let finalTile = landedTile;
    let transition = null;
    let powerUp = null;
    let extraRollFromPower = false;

    if (landedTile !== start || bounced) {
      if (this.map.ladders[landedTile]) {
        const dest = this.map.ladders[landedTile];
        transition = { type: 'ladder', from: landedTile, to: dest };
        finalTile = dest;
        this.stats[pIdx].ladders += 1;
        this.stats[pIdx].bestClimb = Math.max(this.stats[pIdx].bestClimb, dest - landedTile);
      } else if (this.map.snakes[landedTile]) {
        const dest = this.map.snakes[landedTile];
        if (this.shields[pIdx] || tempTurnShield) {
          if (!tempTurnShield) this.shields[pIdx] = false;
          this.stats[pIdx].blocked += 1;
          transition = { type: 'shielded', from: landedTile, to: landedTile };
        } else {
          transition = { type: 'snake', from: landedTile, to: dest };
          finalTile = dest;
          this.stats[pIdx].snakes += 1;
        }
      } else if (this.arcadeTiles && this.map.powerTiles[landedTile]) {
        const kind = this.map.powerTiles[landedTile];
        powerUp = kind;
        if (kind === 'shield') {
          this.shields[pIdx] = true;
        } else if (kind === 'boost' || kind === 'warp') {
          const stepDelta = kind === 'warp' ? 5 : 3;
          const boosted = Math.min(100, landedTile + stepDelta);
          for (let s = landedTile + 1; s <= boosted; s++) {
            hopPath.push(s);
          }
          finalTile = boosted;
        } else if (kind === 'trap') {
          if (this.shields[pIdx] || tempTurnShield) {
            if (!tempTurnShield) this.shields[pIdx] = false;
            this.stats[pIdx].blocked += 1;
            powerUp = 'trap_blocked';
          } else {
            const dropped = Math.max(1, landedTile - 3);
            for (let s = landedTile - 1; s >= dropped; s--) {
              hopPath.push(s);
            }
            finalTile = dropped;
          }
        } else if (kind === 'reroll') {
          extraRollFromPower = true;
        }
      }
    }

    this.positions[pIdx] = finalTile;

    let won = false;
    if (finalTile === 100) {
      if (!this.rankings.includes(pIdx)) {
        this.rankings.push(pIdx);
      }
      won = true;
      const rest = this.activeIds
        .filter((id) => !this.rankings.includes(id))
        .sort((a, b) => this.positions[b] - this.positions[a]);
      this.rankings.push(...rest);
      this.phase = 'GAME_OVER';
    }

    const bonusTurn = !won && ((this.bonusOnSix && value === 6) || extraRollFromPower);

    return {
      playerIdx: pIdx,
      value,
      charmUsed,
      forfeitedThreeSixes: false,
      from: start,
      hopPath,
      bounced,
      landedTile,
      transition,
      powerUp,
      finalTile,
      bonusTurn,
      won
    };
  }

  advanceTurn() {
    if (this.phase === 'GAME_OVER') return this.currentPlayer;
    this.currentSeatPos = (this.currentSeatPos + 1) % this.activeIds.length;
    this.currentPlayer = this.activeIds[this.currentSeatPos];
    this.consecutiveSixes = 0;
    this.diceValue = 0;
    this.phase = 'WAIT_ROLL';
    return this.currentPlayer;
  }
}
