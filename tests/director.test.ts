import { describe, it, expect } from 'vitest';
import { Sim } from '../src/sim/sim';
import type { DifficultyId, SimEvent } from '../src/sim/types';
import { tinyLevel, testContent } from './fixtures';

/** Count critters spawned during the first wave for a given difficulty + identical build. */
function spawnCount(difficulty: DifficultyId): number {
  const level = tinyLevel({
    buildSpots: [{ s: 0, c: 3, r: 3 }, { s: 0, c: 4, r: 3 }],
    cakeSlices: 99,
    waves: [
      { entries: [
        { critter: 'test-ant', count: 4, interval: 0.4, spawn: 'door', delay: 0 },
        { critter: 'test-fly', count: 2, interval: 0.5, spawn: 'door', delay: 0 },
        { critter: 'test-roach', count: 2, interval: 0.6, spawn: 'door', delay: 0 },
      ] },
    ],
  });
  const sim = new Sim(level, { seed: 5, difficulty, content: testContent() });
  // build: two swatters (swat damage, ground-only => no anti-air, single damage type)
  sim.state.crumbs = 500;
  sim.command({ type: 'placeTower', def: 'test-swatter', at: { s: 0, c: 3, r: 3 } });
  sim.command({ type: 'placeTower', def: 'test-swatter', at: { s: 0, c: 4, r: 3 } });
  sim.tick();
  sim.command({ type: 'callWave' });
  let spawns = 0;
  for (let t = 0; t < 1200; t++) {
    const events: SimEvent[] = sim.tick();
    for (const ev of events) if (ev.t === 'spawn') spawns++;
    if (sim.state.phase === 'build' || sim.state.phase === 'won' || sim.state.phase === 'lost') break;
  }
  return spawns;
}

describe('Director AI', () => {
  it('adds no spawns on Houseguest (hand-tuned curve preserved)', () => {
    // base wave = 4 + 2 + 2 = 8 critters, no Director additions
    expect(spawnCount('houseguest')).toBe(8);
  });

  it('composes counter-packs on harder tiers (more critters than the authored wave)', () => {
    const base = spawnCount('houseguest');
    const landlord = spawnCount('landlord');
    expect(landlord).toBeGreaterThan(base); // Director sent fliers (open skies) + swat-resistant roaches
  });

  it('narrates the forecast based on the build, RNG-free (determinism safe)', () => {
    // identical seed+commands on two sims must yield identical director notes
    const make = () => {
      const level = tinyLevel({ buildSpots: [{ s: 0, c: 3, r: 3 }], cakeSlices: 99 });
      const sim = new Sim(level, { seed: 9, difficulty: 'landlord', content: testContent() });
      sim.state.crumbs = 500;
      sim.command({ type: 'placeTower', def: 'test-swatter', at: { s: 0, c: 3, r: 3 } });
      sim.tick();
      sim.command({ type: 'callWave' });
      for (let t = 0; t < 1500; t++) { sim.tick(); if (sim.state.phase === 'build') break; }
      return sim.state.directorNote;
    };
    const a = make();
    const b = make();
    expect(a).toBe(b);
    expect(a).toBe('clear skies (for them)'); // ground-only swatter => open skies
  });
});
