import { describe, it, expect } from 'vitest';
import { Sim } from '../src/sim/sim';
import type { ContentDB } from '../src/sim/types';
import { tinyLevel, testContent } from './fixtures';
import { SPELL_DEFS } from '../src/content/spells';

/** Test content with the real Phase-2 spell grimoire bolted onto the test critters/towers. */
function content(): ContentDB {
  const base = testContent();
  return { ...base, spells: { ...base.spells, ...SPELL_DEFS } };
}

function freshSim() {
  const sim = new Sim(tinyLevel({ cakeSlices: 99 }), { seed: 4, difficulty: 'houseguest', content: content() });
  sim.state.mana = 100;
  return sim;
}

describe('Phase 2 spells', () => {
  it('Five-Second Rule freezes critters while time is stopped, then releases them', () => {
    const sim = freshSim();
    const cr = sim.debugSpawn('test-ant', { s: 0, c: 1, r: 1 });
    sim.tick(); // let it start walking
    sim.command({ type: 'castSpell', spell: 'five-second-rule', surface: 0, x: 1, z: 1 });
    sim.tick();
    expect(sim.state.timestop).toBeGreaterThan(4);
    const frozenX = cr.pos.x, frozenZ = cr.pos.z;
    for (let i = 0; i < 30; i++) sim.tick(); // 1s of frozen time
    expect(cr.pos.x).toBeCloseTo(frozenX, 5);
    expect(cr.pos.z).toBeCloseTo(frozenZ, 5);
    for (let i = 0; i < 180; i++) sim.tick(); // wait out the freeze
    expect(sim.state.timestop).toBe(0);
    expect(Math.hypot(cr.pos.x - frozenX, cr.pos.z - frozenZ)).toBeGreaterThan(0.3); // moving again
  });

  it('New Lemon Scent banks loose crumbs into the economy', () => {
    const sim = freshSim();
    for (let i = 0; i < 6; i++) sim.dropCrumbs({ x: 3 + i * 0.3, y: 0, z: 3 }, 0, 10);
    const crumbsBefore = sim.state.crumbs;
    const entsBefore = sim.state.crumbEnts.size;
    sim.command({ type: 'castSpell', spell: 'new-lemon-scent', surface: 0, x: 3, z: 3 });
    sim.tick();
    expect(sim.state.crumbs).toBeGreaterThan(crumbsBefore);
    expect(sim.state.crumbEnts.size).toBeLessThan(entsBefore);
  });

  it('Static Discharge arms the taser Hand and chain-zaps a cluster', () => {
    const sim = freshSim();
    const ids: number[] = [];
    for (let i = 0; i < 5; i++) ids.push(sim.debugSpawn('test-tank', { s: 0, c: 3, r: 3 }).id);
    const hpBefore = ids.map((id) => sim.state.critters.get(id)!.hp);
    sim.command({ type: 'castSpell', spell: 'static-discharge', surface: 0, x: 3.5, z: 3.5 });
    sim.tick();
    expect(sim.state.handZapT).toBeGreaterThan(7);
    const damaged = ids.filter((id) => { const c = sim.state.critters.get(id); return c && c.hp < hpBefore[ids.indexOf(id)]; });
    expect(damaged.length).toBeGreaterThanOrEqual(3); // lightning jumped between several
  });

  it('Insurance Claim re-stands a collapsed tower', () => {
    const sim = freshSim();
    sim.state.crumbs = 500;
    // a floor trap can be placed without clutter; force it 'downed' then repair
    sim.command({ type: 'placeTower', def: 'test-trap', at: { s: 0, c: 2, r: 2 } });
    sim.tick();
    const tw = [...sim.state.towers.values()][0];
    tw.downed = true;
    sim.command({ type: 'castSpell', spell: 'insurance-claim', surface: 0, x: 2, z: 2 });
    sim.tick();
    expect(tw.downed).toBe(false);
  });
});
