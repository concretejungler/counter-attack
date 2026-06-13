import type { SimCtx } from './sim';
import { damageCritter, spawnCritter } from './critters';

export function updateSpells(ctx: SimCtx, dt: number): void {
  for (const k of Object.keys(ctx.state.spellCds)) {
    if (ctx.state.spellCds[k] > 0) ctx.state.spellCds[k] = Math.max(0, ctx.state.spellCds[k] - dt);
  }
  if (ctx.state.timestop > 0) ctx.state.timestop = Math.max(0, ctx.state.timestop - dt);
  if (ctx.state.handZapT > 0) ctx.state.handZapT = Math.max(0, ctx.state.handZapT - dt);
}

export function applyCast(ctx: SimCtx, spellId: string, surface?: number, x?: number, z?: number): void {
  const def = ctx.content.spells[spellId];
  if (!def) return;
  if ((ctx.state.spellCds[spellId] ?? 0) > 0) return;
  if (ctx.state.mana < def.cost) return;
  ctx.state.mana -= def.cost;
  ctx.state.spellCds[spellId] = def.cooldown;
  const at = x !== undefined && z !== undefined ? { x, y: 0, z } : null;
  ctx.emit({ t: 'spellCast', spell: spellId, at });

  switch (def.kind) {
    case 'bolt': {
      if (at === null) return;
      const radius = def.radius ?? 1.5;
      for (const cr of [...ctx.state.critters.values()]) {
        if (surface !== undefined && cr.surface !== surface) continue;
        if (Math.hypot(cr.pos.x - at.x, cr.pos.z - at.z) > radius) continue;
        damageCritter(ctx, cr, def.power, 'zap', 'spell');
      }
      return;
    }
    case 'lane': {
      // the Forbidden Slipper sweeps an entire column, every surface
      if (at === null) return;
      const half = def.radius ?? 1.0;
      for (const cr of [...ctx.state.critters.values()]) {
        if (Math.abs(cr.pos.x - at.x) > half) continue;
        damageCritter(ctx, cr, def.power, 'swat', 'spell');
      }
      return;
    }
    case 'momHand': {
      // MOOOOM! — wipes the lane. No resist helps you against Mom.
      if (at === null) return;
      const half = (def.radius ?? 1.0) * 1.5;
      for (const cr of [...ctx.state.critters.values()]) {
        if (Math.abs(cr.pos.x - at.x) > half) continue;
        damageCritter(ctx, cr, 99999, 'swat', 'spell');
      }
      return;
    }
    case 'timestop': {
      // Five-Second Rule — critters freeze; towers keep firing.
      ctx.state.timestop = Math.max(ctx.state.timestop, def.power || 5);
      return;
    }
    case 'cleanse': {
      // New Lemon Scent — wipe board slime/soak/burn and bank ~50% of the loose crumb value,
      // dropping the Scent Meter the honest way (fewer crumbs on the floor).
      for (const cr of ctx.state.critters.values()) {
        delete cr.statuses.soaked; delete cr.statuses.sticky; delete cr.statuses.burnt;
      }
      const ents = [...ctx.state.crumbEnts.values()].sort((a, b) => b.value - a.value);
      let banked = 0;
      for (let i = 0; i < ents.length; i += 2) { // every other (richest-first) ~= half the value
        banked += ents[i].value;
        ctx.state.crumbEnts.delete(ents[i].id);
      }
      if (banked > 0) {
        ctx.state.crumbs += banked;
        ctx.state.recap.sweeps++;
        ctx.emit({ t: 'crumbBank', amount: banked, total: ctx.state.crumbs });
      }
      return;
    }
    case 'gamble': {
      // Mystery Leftovers — a cursed Tupperware with a random outcome.
      if (at === null) return;
      const roll = ctx.rng.int(0, 3);
      const surf = surface ?? 0;
      if (roll === 0) {
        // crumb jackpot, pre-swept straight into the bank
        const jackpot = 60 + ctx.rng.int(0, 80);
        ctx.state.crumbs += jackpot;
        ctx.emit({ t: 'crumbBank', amount: jackpot, total: ctx.state.crumbs });
      } else if (roll === 1) {
        // friendly gas: confuse + hurt everything nearby
        for (const cr of [...ctx.state.critters.values()]) {
          if (cr.surface !== surf) continue;
          if (Math.hypot(cr.pos.x - at.x, cr.pos.z - at.z) > 2.2) continue;
          cr.statuses.confused = Math.max(cr.statuses.confused ?? 0, 4);
          damageCritter(ctx, cr, 14, 'gas', 'spell');
        }
      } else if (roll === 2) {
        // tower buff: morale up for everyone
        for (const tw of ctx.state.towers.values()) tw.moraleT = Math.max(tw.moraleT, 8);
      } else {
        // ambush! the leftovers were ALIVE
        const swarm = ctx.level.waves[0]?.entries[0]?.critter;
        const tile = ctx.grid.tileOfWorld(surf, at.x, at.z);
        if (swarm && tile) for (let i = 0; i < 4; i++) spawnCritter(ctx, swarm, tile);
      }
      return;
    }
    case 'repair': {
      // Insurance Claim — re-stand every collapsed tower, clear disables, re-armor decoys, re-arm traps.
      for (const tw of ctx.state.towers.values()) {
        if (tw.downed) {
          tw.downed = false;
          const cid = ctx.grid.clutterIdAt(tw.tile);
          const spot = ctx.grid.isBuildSpot(tw.tile);
          tw.pos = { ...tw.pos, y: ctx.grid.worldOf(tw.tile).y + (cid !== null || spot ? 0.85 : 0) };
        }
        tw.disabled = 0;
        tw.armed = true;
        const tdef = ctx.content.towers[tw.def];
        const decoyHp = tdef?.tiers[tw.tier - 1].extra?.decoyHp;
        if (decoyHp) tw.hp = decoyHp;
      }
      return;
    }
    case 'handBuff': {
      // Static Discharge — chain lightning leaps from the cast point, and the Hand becomes a taser.
      ctx.state.handZapT = Math.max(ctx.state.handZapT, 8);
      if (at === null) return;
      chainZap(ctx, at.x, at.z, surface, def.power, 6);
      return;
    }
  }
}

/** Lightning that leaps between the nearest unhit critters. Used by Static Discharge + the taser Hand. */
export function chainZap(ctx: SimCtx, x: number, z: number, surface: number | undefined, power: number, jumps: number): void {
  const hit = new Set<number>();
  let cx = x, cz = z;
  for (let j = 0; j < jumps; j++) {
    let best: { id: number; d: number } | null = null;
    for (const cr of ctx.state.critters.values()) {
      if (hit.has(cr.id)) continue;
      if (surface !== undefined && cr.surface !== surface && j === 0) continue;
      const d = Math.hypot(cr.pos.x - cx, cr.pos.z - cz);
      if (d > 3.2) continue;
      if (!best || d < best.d) best = { id: cr.id, d };
    }
    if (!best) break;
    const cr = ctx.state.critters.get(best.id);
    if (!cr) break;
    hit.add(cr.id);
    cx = cr.pos.x; cz = cr.pos.z;
    damageCritter(ctx, cr, power * (1 - j * 0.1), 'zap', 'chain', { statusId: 'stunned', statusDur: 0.6 });
  }
}
