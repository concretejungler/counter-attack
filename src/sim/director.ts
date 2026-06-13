import type { DamageType, WaveEntry } from './types';
import type { SimCtx } from './sim';

/**
 * The Director AI (GAME-PROMPT §2.13) — a Left-4-Dead-style adaptive infestation. It studies the
 * player's build (damage-type mix, anti-air coverage, slow density) and recent leaks, then composes
 * counter-packs and telegraphs them through the Critter Forecast with deliberately partial info.
 *
 * On Houseguest (directorAggression 0) it only *narrates* — never adds spawns — so the hand-tuned
 * difficulty curve stays intact. On harder tiers it bites.
 */

interface BuildProfile {
  towers: number;
  dmgMix: Partial<Record<DamageType, number>>;
  antiAir: number;
  slowTowers: number;
  domType: DamageType | null;
}

export class Director {
  private levelPool: string[] | null = null;

  /** Non-boss critters that exist in this level — keeps counters on-theme. */
  private pool(ctx: SimCtx): string[] {
    if (!this.levelPool) {
      const set = new Set<string>();
      for (const w of ctx.level.waves) {
        for (const e of w.entries) {
          const d = ctx.content.critters[e.critter];
          if (d && !d.boss) set.add(e.critter);
        }
      }
      this.levelPool = [...set];
    }
    return this.levelPool;
  }

  private profile(ctx: SimCtx): BuildProfile {
    const dmgMix: Partial<Record<DamageType, number>> = {};
    let towers = 0, antiAir = 0, slowTowers = 0;
    for (const tw of ctx.state.towers.values()) {
      const def = ctx.content.towers[tw.def];
      if (!def) continue;
      towers++;
      dmgMix[def.dmgType] = (dmgMix[def.dmgType] ?? 0) + 1;
      if (def.hitsAir) antiAir++;
      if (def.attack === 'aura' || (def.tiers[tw.tier - 1].extra?.slowPct ?? 0) > 0) slowTowers++;
    }
    let domType: DamageType | null = null;
    let domN = 0;
    for (const [k, v] of Object.entries(dmgMix)) {
      if ((v ?? 0) > domN) { domN = v ?? 0; domType = k as DamageType; }
    }
    return { towers, dmgMix, antiAir, slowTowers, domType };
  }

  /** Update the forecast note from the current build (call at build-phase start). */
  observe(ctx: SimCtx): void {
    this.narrate(ctx, this.profile(ctx), false);
  }

  /** Extra wave entries the Director injects this wave (empty on Houseguest / no towers yet). */
  planWave(ctx: SimCtx, waveIndex: number): WaveEntry[] {
    const aggr = ctx.diff.directorAggression;
    const prof = this.profile(ctx);
    // always leave a note (forecast flavor), even at aggression 0
    this.narrate(ctx, prof, true);
    if (aggr <= 0 || prof.towers === 0) return [];

    const pool = this.pool(ctx);
    const cdef = (id: string) => ctx.content.critters[id];
    const pickWhere = (pred: (id: string) => boolean): string | null => {
      const cands = pool.filter(pred);
      return cands.length ? ctx.rng.pick(cands) : null;
    };
    const spawnId = ctx.rng.pick(ctx.level.spawns).id;
    const recentLeaks = ctx.state.recap.leaksByWave[waveIndex - 1] ?? 0;
    const budget = 2 + Math.round(aggr * 3) + recentLeaks;
    const extras: WaveEntry[] = [];

    // 1) punish a one-note damage build: send something that RESISTS your favorite type
    if (prof.domType && (prof.dmgMix[prof.domType] ?? 0) >= 2) {
      const resister = pickWhere((id) => cdef(id)?.resist === prof.domType && !cdef(id)?.flying);
      if (resister) {
        extras.push({ critter: resister, count: Math.max(2, Math.round(budget * 0.6)), interval: 0.8, spawn: spawnId, delay: ctx.rng.range(2, 6) });
      }
    }
    // 2) open skies: send fliers
    if (prof.antiAir <= 1) {
      const flier = pickWhere((id) => !!cdef(id)?.flying);
      if (flier) {
        extras.push({ critter: flier, count: Math.max(3, budget), interval: 0.5, spawn: spawnId, delay: ctx.rng.range(3, 7) });
      }
    } else if (prof.slowTowers >= 2) {
      // 3) slow-heavy: send a sprinter that outruns the molasses
      const fast = pickWhere((id) => (cdef(id)?.speed ?? 0) >= 3 && !cdef(id)?.flying);
      if (fast) {
        extras.push({ critter: fast, count: Math.max(2, Math.round(budget * 0.5)), interval: 0.7, spawn: spawnId, delay: ctx.rng.range(2, 5) });
      }
    }
    return extras;
  }

  /**
   * Weather-report forecast note with partial information. Deterministic and RNG-FREE on purpose:
   * a cosmetic note must never consume the gameplay RNG (that would perturb spawns/grudges and
   * break determinism + netcode-readiness). Picks the highest-priority applicable warning.
   */
  private narrate(ctx: SimCtx, prof: BuildProfile, record: boolean): void {
    if (prof.towers === 0) { ctx.state.directorNote = ''; return; }
    let note: string;
    if (prof.antiAir <= 1) note = 'clear skies (for them)';
    else if (prof.slowTowers >= 2) note = 'a 30% front of regret, moving fast';
    else if (prof.domType && (prof.dmgMix[prof.domType] ?? 0) >= 2) note = `scattered ${prof.domType}-proof shells`;
    else if (ctx.state.scent >= 50) note = 'elevated stink advisory';
    else note = 'a balanced front — for now';
    ctx.state.directorNote = note;
    if (record) ctx.state.recap.directorNotes.push(note);
  }
}
