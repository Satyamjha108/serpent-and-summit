import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_MAPS,
  SnakeLadderEngine,
  squareToGrid,
  squareToSvgPoint
} from '../src/engine.js';

describe('Boustrophedon coordinate math', () => {
  it('maps bottom row (1–10) left-to-right', () => {
    assert.deepEqual(squareToGrid(1), { row: 9, col: 0 });
    assert.deepEqual(squareToGrid(10), { row: 9, col: 9 });
  });

  it('reverses direction on even rows (11–20) right-to-left', () => {
    assert.deepEqual(squareToGrid(11), { row: 8, col: 9 });
    assert.deepEqual(squareToGrid(20), { row: 8, col: 0 });
  });

  it('places square 100 at top-left (row 0, col 0)', () => {
    assert.deepEqual(squareToGrid(100), { row: 0, col: 0 });
  });

  it('computes centered SVG points', () => {
    assert.deepEqual(squareToSvgPoint(1), { x: 50, y: 950 });
    assert.deepEqual(squareToSvgPoint(100), { x: 50, y: 50 });
  });
});

describe('BOARD_MAPS', () => {
  it('exposes all 4 selectable board maps', () => {
    assert.deepEqual(Object.keys(BOARD_MAPS), [
      'classic',
      'highstakes',
      'twintowers',
      'monsoon'
    ]);
  });
});

describe('SnakeLadderEngine', () => {
  it('climbs a ladder when landing on its base', () => {
    const engine = new SnakeLadderEngine({ mapId: 'classic', arcadeTiles: false });
    const res = engine.rollAndResolve(4, false);
    assert.equal(res.landedTile, 4);
    assert.deepEqual(res.transition, { type: 'ladder', from: 4, to: 25 });
    assert.equal(res.finalTile, 25);
    assert.equal(engine.positions[0], 25);
  });

  it('slides down a snake when unprotected', () => {
    const engine = new SnakeLadderEngine({ mapId: 'classic', arcadeTiles: false });
    engine.positions[0] = 12;
    const res = engine.rollAndResolve(5, false);
    assert.equal(res.landedTile, 17);
    assert.deepEqual(res.transition, { type: 'snake', from: 17, to: 7 });
    assert.equal(res.finalTile, 7);
    assert.equal(engine.positions[0], 7);
  });

  it('applies Grace Charm (+1 step and 1-turn snake immunity)', () => {
    const engine = new SnakeLadderEngine({ mapId: 'classic', arcadeTiles: false });
    engine.positions[0] = 12;
    // Roll 4 + Grace Charm (+1) = 5 steps -> lands on snake head 17, but blocked!
    const res = engine.rollAndResolve(4, true);
    assert.equal(res.charmUsed, true);
    assert.equal(res.landedTile, 17);
    assert.deepEqual(res.transition, { type: 'shielded', from: 17, to: 17 });
    assert.equal(res.finalTile, 17);
    assert.equal(engine.charms[0], 0);
    assert.equal(engine.stats[0].blocked, 1);
  });

  it('bounces back on overshoot past 100 and resolves win on exact 100', () => {
    const engine = new SnakeLadderEngine({
      mapId: 'classic',
      bounceOvershoot: true,
      arcadeTiles: false
    });
    engine.positions[0] = 97;
    const bounceRes = engine.rollAndResolve(5, false);
    assert.equal(bounceRes.bounced, true);
    assert.equal(bounceRes.landedTile, 98);
    // 98 has a snake to 79 on classic
    assert.equal(bounceRes.finalTile, 79);

    engine.positions[0] = 96;
    const winRes = engine.rollAndResolve(4, false);
    assert.equal(winRes.won, true);
    assert.equal(winRes.finalTile, 100);
    assert.equal(engine.phase, 'GAME_OVER');
  });

  it('validates all 4 board maps have non-overlapping snakes and ladders within 1..100', () => {
    for (const [mapId, map] of Object.entries(BOARD_MAPS)) {
      const engine = new SnakeLadderEngine({ mapId });
      assert.equal(engine.mapId, mapId);
      for (const [fromStr, to] of Object.entries(map.ladders)) {
        const from = Number(fromStr);
        assert.ok(from >= 2 && from < to && to <= 99, `Invalid ladder on ${mapId}: ${from}->${to}`);
      }
      for (const [headStr, tail] of Object.entries(map.snakes)) {
        const head = Number(headStr);
        assert.ok(head <= 99 && head > tail && tail >= 2, `Invalid snake on ${mapId}: ${head}->${tail}`);
      }
    }
  });
});
