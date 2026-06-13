import type { Critter, Grudge } from './types';
import type { SimCtx } from './sim';
import { spawnCritter } from './critters';

/**
 * The Grudge System (GAME-PROMPT §2.6): any critter that bites the cake and escapes alive
 * returns next wave as a named, crowned mini-elite — buffed and bountied, taunting you on the
 * forecast. Shadow-of-Mordor for bugs. Killing one is a celebration.
 */

const MAX_ACTIVE_GRUDGES = 4;

const FIRST_NAMES = [
  'Greg', 'Janet', 'Brad', 'Karen', 'Dwayne', 'Mildred', 'Chad', 'Brenda',
  'Kevin', 'Patricia', 'Gary', 'Sharon', 'Todd', 'Deborah', 'Lonnie', 'Babs',
];
const EPITHETS = [
  'the Glutton', 'the Unkillable', 'the Crumbsnatcher', 'the Smug', 'the Returned',
  'the Inevitable', 'the Frosting Thief', 'the Persistent', 'Two-Bites', 'the Greedy',
  'Esquire', 'the Bold', 'the Lucky', 'who Remembers',
];

function makeName(ctx: SimCtx): string {
  const first = ctx.rng.pick(FIRST_NAMES);
  const epithet = ctx.rng.pick(EPITHETS);
  return `${first} ${epithet}`;
}

/** Buff multipliers for a grudge with `escapes` getaways under its belt. */
export function grudgeBuffs(escapes: number): { hp: number; speed: number; size: number; bounty: number } {
  return {
    hp: 1.8 + 0.7 * (escapes - 1),
    speed: 1.08,
    size: 1.4,
    bounty: 4 + 2 * escapes,
  };
}

/** A cake-biter just escaped at an exit — crown it (or re-crown an existing grudge). */
export function registerEscape(ctx: SimCtx, cr: Critter): void {
  const def = ctx.content.critters[cr.def];
  if (!def || def.boss) return;
  if (cr.bitesDone <= 0) return; // only critters that actually bit the cake earn a grudge

  if (cr.crowned) {
    const g = ctx.state.grudges.find((x) => x.name === cr.crowned);
    if (g) {
      g.escapes++;
      g.pending = true;
      g.alive = false;
      ctx.emit({ t: 'grudgeFormed', name: g.name, def: g.def });
      return;
    }
  }

  const activeOrPending = ctx.state.grudges.filter((g) => g.alive || g.pending).length;
  if (activeOrPending >= MAX_ACTIVE_GRUDGES) return;

  const grudge: Grudge = { name: makeName(ctx), def: cr.def, escapes: 1, pending: true, alive: false };
  ctx.state.grudges.push(grudge);
  ctx.emit({ t: 'grudgeFormed', name: grudge.name, def: grudge.def });
}

/** Spawn every pending grudge as a crowned elite. Called at the start of each wave. */
export function spawnPendingGrudges(ctx: SimCtx): void {
  for (const g of ctx.state.grudges) {
    if (!g.pending) continue;
    g.pending = false;
    g.alive = true;
    const spawn = ctx.rng.pick(ctx.level.spawns);
    const cr = spawnCritter(ctx, g.def, spawn.tile, { crowned: { name: g.name, escapes: g.escapes } });
    void cr;
    ctx.emit({ t: 'grudgeReturns', name: g.name, def: g.def, escapes: g.escapes });
  }
}

/** A crowned critter died — resolve the grudge with a celebration + jackpot bounty. */
export function resolveGrudgeKill(ctx: SimCtx, cr: Critter): number {
  if (!cr.crowned) return 0;
  const g = ctx.state.grudges.find((x) => x.name === cr.crowned);
  if (!g) return 0;
  const idx = ctx.state.grudges.indexOf(g);
  if (idx >= 0) ctx.state.grudges.splice(idx, 1);
  const bounty = Math.round(ctx.content.critters[cr.def].bounty * grudgeBuffs(g.escapes).bounty);
  ctx.emit({ t: 'grudgeSlain', name: g.name, bounty });
  return bounty;
}
