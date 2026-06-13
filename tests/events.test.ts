import { describe, it, expect } from 'vitest';
import { Sim } from '../src/sim/sim';
import type { DifficultyId, SimEvent } from '../src/sim/types';
import { tinyLevel, testContent } from './fixtures';

/** Auto-advance waves; collect every randomEvent seen across a whole level. */
function collectEvents(difficulty: DifficultyId): SimEvent[] {
  const level = tinyLevel({
    cakeSlices: 999,
    waves: Array.from({ length: 4 }, () => ({
      entries: [{ critter: 'test-ant', count: 6, interval: 0.6, spawn: 'door', delay: 0 }],
    })),
  });
  const sim = new Sim(level, { seed: 21, difficulty, content: testContent() });
  sim.command({ type: 'callWave' });
  const events: SimEvent[] = [];
  for (let t = 0; t < 8000; t++) {
    for (const ev of sim.tick()) {
      events.push(ev);
      if (ev.t === 'buildPhase') sim.command({ type: 'callWave' });
    }
    if (sim.state.phase === 'won' || sim.state.phase === 'lost') break;
  }
  return events;
}

describe('Random events', () => {
  it('never fire on Houseguest (tutorial curve stays pristine)', () => {
    const evs = collectEvents('houseguest');
    expect(evs.filter((e) => e.t === 'randomEvent').length).toBe(0);
  });

  it('fire on Homeowner+ during assault, capped per level', () => {
    const evs = collectEvents('homeowner').filter((e) => e.t === 'randomEvent');
    expect(evs.length).toBeGreaterThanOrEqual(1);
    expect(evs.length).toBeLessThanOrEqual(2); // maxEvents cap
    for (const e of evs) {
      if (e.t === 'randomEvent') expect(typeof e.text).toBe('string');
    }
  });

  it('is deterministic for a given seed + difficulty', () => {
    const a = collectEvents('landlord').filter((e) => e.t === 'randomEvent').map((e) => (e.t === 'randomEvent' ? e.id : ''));
    const b = collectEvents('landlord').filter((e) => e.t === 'randomEvent').map((e) => (e.t === 'randomEvent' ? e.id : ''));
    expect(a).toEqual(b);
  });
});
