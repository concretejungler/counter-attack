import { describe, it, expect } from 'vitest';
import { Sim } from '../src/sim/sim';
import type { SimEvent } from '../src/sim/types';
import { tinyLevel, testContent } from './fixtures';

/** Drive a sim with no defenses until `pred` event is seen or tick budget runs out. */
function runUntil(sim: Sim, pred: (ev: SimEvent) => boolean, maxTicks: number, onBuild?: () => void): SimEvent[] {
  const seen: SimEvent[] = [];
  for (let t = 0; t < maxTicks; t++) {
    const events = sim.tick();
    for (const ev of events) {
      seen.push(ev);
      if (ev.t === 'buildPhase') onBuild?.();
      if (pred(ev)) return seen;
    }
  }
  return seen;
}

describe('Grudge system', () => {
  it('a cake-biter that escapes alive forms a named grudge, returns crowned, and is a jackpot when slain', () => {
    const level = tinyLevel({
      waves: [
        { entries: [{ critter: 'test-ant', count: 1, interval: 1, spawn: 'door', delay: 0 }] },
        { entries: [{ critter: 'test-ant', count: 1, interval: 1, spawn: 'door', delay: 0 }] },
      ],
    });
    const sim = new Sim(level, { seed: 7, difficulty: 'houseguest', content: testContent() });

    // wave 0: no towers — the lone ant walks to the cake, bites, and flees back out the door.
    sim.command({ type: 'callWave' });
    const formed = runUntil(sim, (ev) => ev.t === 'grudgeFormed', 3000);
    expect(formed.some((ev) => ev.t === 'grudgeFormed')).toBe(true);
    expect(sim.state.grudges.length).toBe(1);
    const grudge = sim.state.grudges[0];
    expect(grudge.def).toBe('test-ant');
    expect(grudge.escapes).toBe(1);
    expect(grudge.pending).toBe(true);
    expect(sim.state.cakeSlices).toBeLessThan(sim.state.cakeMax); // it really took a bite

    // wave 0 clears (the ant left); on the next wave start the grudge returns crowned.
    let called = false;
    const returned = runUntil(sim, (ev) => ev.t === 'grudgeReturns', 3000, () => {
      if (!called) { called = true; sim.command({ type: 'callWave' }); }
    });
    expect(returned.some((ev) => ev.t === 'grudgeReturns')).toBe(true);
    const crowned = [...sim.state.critters.values()].find((c) => c.crowned);
    expect(crowned).toBeDefined();
    expect(crowned!.crowned).toBe(grudge.name);
    expect(crowned!.elite).toBe(true);
    // crowned = buffed hp (>= 1.8x base of 10)
    expect(crowned!.maxHp).toBeGreaterThanOrEqual(18);

    // slay it: a jackpot bounty drops and the grudge is gone for good.
    const before = sim.state.crumbEnts.size;
    let slain: SimEvent | undefined;
    for (let i = 0; i < 200 && !slain; i++) {
      sim.debugDamage(crowned!.id, 100, 'swat');
      for (const ev of sim.tick()) if (ev.t === 'grudgeSlain') slain = ev;
    }
    expect(slain && slain.t === 'grudgeSlain' && slain.bounty).toBeGreaterThan(10);
    expect(sim.state.grudges.length).toBe(0);
    expect(sim.state.crumbEnts.size).toBeGreaterThan(before); // jackpot crumbs hit the floor
  });

  it('grudges never exceed the active cap', () => {
    const level = tinyLevel({
      waves: [{ entries: [{ critter: 'test-ant', count: 12, interval: 0.2, spawn: 'door', delay: 0 }] }],
      cakeSlices: 99,
    });
    const sim = new Sim(level, { seed: 3, difficulty: 'houseguest', content: testContent() });
    sim.command({ type: 'callWave' });
    runUntil(sim, () => false, 4000);
    expect(sim.state.grudges.length).toBeLessThanOrEqual(4);
  });
});
