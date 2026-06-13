import type { SimCtx } from './sim';
import { spawnCritter } from './critters';

/**
 * Random Events (GAME-PROMPT §11) — mid-wave curveballs. Porch roulette: some gifts, some hazards.
 * Gated behind directorAggression > 0 so the hand-tuned Houseguest curve is never perturbed (and no
 * RNG is consumed there — determinism + balance stay pristine). They ramp in on Homeowner+.
 */

interface GameEvent {
  id: string;
  text: string;
  good: boolean;
  apply(ctx: SimCtx): void;
}

/** A non-boss, non-flying critter that belongs to this level (for on-theme ambushes). */
function groundPick(ctx: SimCtx): string | null {
  const set = new Set<string>();
  for (const w of ctx.level.waves) {
    for (const e of w.entries) {
      const d = ctx.content.critters[e.critter];
      if (d && !d.boss && !d.flying) set.add(e.critter);
    }
  }
  const arr = [...set];
  return arr.length ? ctx.rng.pick(arr) : null;
}

function flierPick(ctx: SimCtx): string | null {
  const set = new Set<string>();
  for (const w of ctx.level.waves) {
    for (const e of w.entries) {
      const d = ctx.content.critters[e.critter];
      if (d && !d.boss && d.flying) set.add(e.critter);
    }
  }
  const arr = [...set];
  return arr.length ? ctx.rng.pick(arr) : null;
}

const EVENTS: GameEvent[] = [
  {
    id: 'crumb-avalanche', good: true,
    text: '🏺 CRUMB AVALANCHE! A shelf tipped — sweep the jackpot before the swarm smells it!',
    apply(ctx) {
      const spawn = ctx.rng.pick(ctx.level.spawns);
      const base = ctx.grid.worldOf(spawn.tile);
      for (let i = 0; i < 10; i++) {
        ctx.dropCrumbs({ x: base.x + ctx.rng.range(-1.5, 1.5), y: base.y, z: base.z + ctx.rng.range(-1.5, 1.5) }, spawn.tile.s, 9);
      }
    },
  },
  {
    id: 'doorbell', good: true,
    text: '🔔 DOORBELL! You signed for it without looking...',
    apply(ctx) {
      if (ctx.rng.chance(0.62)) {
        const jackpot = 70 + ctx.rng.int(0, 70);
        ctx.state.crumbs += jackpot;
        ctx.emit({ t: 'crumbBank', amount: jackpot, total: ctx.state.crumbs });
      } else {
        const def = groundPick(ctx);
        const spawn = ctx.rng.pick(ctx.level.spawns);
        if (def) for (let i = 0; i < 5; i++) spawnCritter(ctx, def, spawn.tile);
      }
    },
  },
  {
    id: 'power-outage', good: false,
    text: '💡 POWER OUTAGE! Some towers flicker out — fix the breaker (wait it out)!',
    apply(ctx) {
      const towers = [...ctx.state.towers.values()];
      const n = Math.min(towers.length, 3);
      for (let i = 0; i < n; i++) {
        const tw = ctx.rng.pick(towers);
        tw.disabled = Math.max(tw.disabled, 6);
        ctx.emit({ t: 'towerDisabled', id: tw.id, seconds: 6 });
      }
    },
  },
  {
    id: 'open-window', good: false,
    text: '🪟 OPEN WINDOW GUST! Fliers surge in on the breeze!',
    apply(ctx) {
      const flier = flierPick(ctx) ?? groundPick(ctx);
      const spawn = ctx.rng.pick(ctx.level.spawns);
      if (flier) for (let i = 0; i < 6; i++) spawnCritter(ctx, flier, spawn.tile);
    },
  },
  {
    id: 'tv-truce', good: true,
    text: '📺 TV TIME! The critters stop to watch — your towers keep working. Enjoy it.',
    apply(ctx) {
      for (const cr of ctx.state.critters.values()) {
        cr.statuses.stunned = Math.max(cr.statuses.stunned ?? 0, 3.5);
      }
    },
  },
];

/** Schedules at most a couple of events per level, during assault, on Homeowner+. */
export class EventDirector {
  private nextAt = -1;
  private fired = 0;
  private maxEvents = 2;

  update(ctx: SimCtx): void {
    if (ctx.diff.directorAggression <= 0) return;        // off on Houseguest (no RNG consumed)
    if (ctx.state.phase !== 'assault' || ctx.state.waveIndex < 1) { this.nextAt = -1; return; }
    if (this.fired >= this.maxEvents) return;
    if (this.nextAt < 0) this.nextAt = ctx.state.time + ctx.rng.range(8, 20);
    if (ctx.state.time >= this.nextAt) {
      const ev = ctx.rng.pick(EVENTS);
      ev.apply(ctx);
      ctx.emit({ t: 'randomEvent', id: ev.id, text: ev.text, good: ev.good });
      this.fired++;
      this.nextAt = ctx.state.time + ctx.rng.range(22, 40);
    }
  }
}
