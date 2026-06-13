# BUILDLOG — COUNTER ATTACK!

> Living status doc. Updated after every task. After context compaction: read this + CLAUDE.md + the plan, then continue.

## 🚧 PHASE 2 IN PROGRESS (2026-06-12) — twist systems shipping atop the kitchen slice

**Status:** Phase 1 complete + **six Phase-2 systems shipped this session**, each tested & committed. 88 unit/integration tests green (was 68), balance gate still passes all 5 levels, build/smoke/shots clean. Full ledger of done-vs-deferred in **`CUTS.md`**.

**Shipped this session (in order):**
1. **buildSpots** — pre-installed tower mounts; the fix that closed the Phase-1 balance gate (towers were silently failing to mount on RNG clutter). sim+render+UI.
2. **Grudge System (§2.6)** — escaped cake-biters return crowned, named, buffed, bountied. `sim/grudges.ts`, crown render, forecast taunt.
3. **Director AI (§2.13)** — adaptive counter-packs + forecast/recap narration; aggression scales with difficulty (0 on Houseguest keeps the tuned curve pristine). `sim/director.ts`.
4. **All 8 spells (§10)** — timestop/cleanse/gamble/repair/handBuff implemented; frozen-time vignette, taser Hand, chain lightning.
5. **Random Events (§11)** — 5 mid-wave curveballs, gated to Homeowner+. `sim/events.ts`.
6. **Shinies + Critterdex (§2.5, §18)** — RNG-free shiny rolls + a kid's-journal collection screen with kill/shiny tallies (persisted).

**Hard-won invariant (cost me one balance regression to learn):** cosmetic/random additions must NOT consume the gameplay RNG, or they reshuffle the seed-sensitive balance outcomes. Director notes, shiny rolls, and Houseguest event-scheduling are all RNG-free / early-return. Keep it that way.

**Content tally vs. spec:** towers 8/24 · critters 14/30 · spells 8/8 ✅ · bosses 1/9 · levels 5/43 · mutations 8. The remaining content (worlds 2–9, full roster, bosses, jarring, pets, roguelike, multiplayer, easter eggs) is **deferred and documented in CUTS.md** — the architecture supports it; it's a multi-session content+art effort, not blocked work.

**NEXT (when resumed):** highest-value low-risk increments are more mutation cards (re-verify balance — adding to the pool shifts the draft shuffle), then a content batch (towers/critters with new trait support) in tuned increments, then Pets (opt-in, keep out of the balance harness), then a second world to prove the multi-room render pipeline.

---

## ✅ PHASE 1 COMPLETE (2026-06-12) — Kitchen vertical slice shipped & balanced

**What works:** full deterministic sim, 8 towers, 12 critters + Crumb King boss, 5 kitchen levels, crumb/scent economy, clutter mazing, **buildSpots**, the Hand (5 verbs), 3 spells, mutation draft, full toy-box renderer + diegetic UI + Kitchen-Sink audio. Playable end-to-end. **76 tests green** (68 unit + 8 balance). Typecheck clean, `npm run build` produces deployable `dist/`, smoke OK, screenshots reviewed.

**Balance gate PASSED (all 5 levels, 3 seeds each, houseguest):**
- kitchen-1: W(3b) W(3b) W(3b) · kitchen-2: W(5b) W(3b) W(4b) · kitchen-3: W(5b) W(4b) W(2b)
- kitchen-4: W(5b) W(6b) W(3b) · kitchen-5: W(6b) W(6b) W(5b) (par BEATS the Crumb King)
- HARD checks: single unupgraded spritz LOSES kitchen-1 ✅ · par on condemned LOSES kitchen-5 ✅
- perf: 0.06ms/tick @ 300 critters ✅ (gate <8ms)

### Root-cause + fix (the balance blocker)
The real bug was **not** overtuned waves — it was **silent tower-placement failure**. Towers (except floor-mount) could only mount on clutter, and the clutter draft is RNG. Several tetromino shapes (`pasta-j`, `sponge-s`) don't even cover their own anchor tile, so a tower placed on that anchor silently failed to mount. Diagnostic proof: kitchen-5 par built **0 towers** on some seeds (2 clutter placed, both towers failed) → instant wave-0 loss. The whole defense was hostage to draft RNG.

**Fix = implement `buildSpots`** (the plan's intended design, line 22): each level has pre-installed mount points (sturdy furniture) where towers place directly, no clutter needed; clutter becomes strategic *extension*, not a hard requirement. Non-blocking (zero pathfinding risk). Touched: `types.ts` (LevelDef.buildSpots), `grid.ts` (isBuildSpot), `towers.ts` (placement branch + elevated height), `clutter.ts` (reject overlap), `game.ts` (ghost validity), `renderer.ts` (wooden-pedestal visuals), all 5 kitchen levels. With reliable placement, real wave tuning was minor: +flies in kitchen-1 (so a lone tower leaks), softened kitchen-5's 24-worker mega-wave, +15 startCrumbs kitchen-4. Par strategies rewritten to mount on buildSpots and pick correct damage types (dust bunnies resist swat / weak spray; slugs+snails weak heat).

**Also fixed:** a pre-existing `tsc` error in balance.test.ts (`def.tiers[tw.tier]` indexing a 3-tuple) that was silently breaking `npm run build`.

**NEXT → Phase 2 (The Full House):** worlds 2-9, 16 more towers, 18 more critters, bosses 2-9 + EXTERMINATOR, pets, jarring/Critterdex, grudges, Director AI, random events, Oh-Crap scenarios, difficulty tiers, House Rules. Build to finished+committed quality; log honest cuts in CUTS.md.

**Key commands:** `npx vitest run tests/balance.test.ts 2>&1 | Select-String 'kitchen-\d:|Tests '` shows per-level W/L. Difficulty mults in `src/sim/sim.ts` DIFFICULTY.

---

## Status: Phase 1 — sim core DONE (57 tests), now content features + renderer

| Phase | Status |
|---|---|
| P1 Vertical Slice (kitchen) | ✅ sim core (T2-T6) · ⏳ content features → content → renderer → UI → audio → balance |
| P2 Full House | not started |
| P3 Hooks (roguelike/meta) | not started |
| P4 Soul (eggs/polish) | not started |
| P5 Block Party (multiplayer) | not started |

### Sim contracts that exist (post-compaction cheat sheet)
- `Sim(level, {seed, difficulty, content})` · `command()` · `tick(): SimEvent[]` · `debugSpawn/debugDamage`
- Systems: grid (Dijkstra cake+exit fields, chew-through), waves, critters (walk/climb/fall/flung/chew/eatCake/flee/playDead), towers (projectile/slam/cone/aura/trap/push/beam), projectiles (homing+arc), crumbs (sweep/eat-evolve), hand (flick/squash/sweep/carry/highFive/rearm), spells (bolt/lane/momHand), mutations, scent (25/50/75/100 thresholds, scouts, THE SWARM)
- Key consts: SIM_DT 1/30 · BUILD_TIME 25s · CHEW_COST 15 · scent cap 200 crumb-value

## Decisions log
- 2026-06-12: Stack pinned — three ^0.165, vite 5, vitest 1.6, playwright (chromium) for screenshot evaluation. Base './' for itch.io compatibility.
- 2026-06-12: Sim tick 30Hz; surface-grid + BFS flowfield pathing; fliers steer free. Critters = InstancedMesh per species; towers = individual animated Groups.
- 2026-06-12: All assets procedural (models from primitives, faces from canvas textures, audio synthesized). Zero asset files.

## Evaluation findings & improvements
- **Renderer milestone (screenshot eval rounds 1-3):** Toy-box diorama works — warm toon kitchen, glowing cake HP, charming critter bestiary (all 13 species read distinctly), boss model lands. FIXED during eval: (1) critters pathed under kitchen island through solid cabinet → furniture now blocks floor beneath (shelves stay open) — better mazing too; (2) demo placements silently failed (clutter-hand validation — correct behavior, bad demo); (3) ants invisible at gameplay zoom → +35% critter scale, brighter palette; (4) camera framed too far → tightened; (5) towers too small → +28% scale; (6) bullet ant read as a carrot → stretch reduced; (7) gnome/rick are floorMount — placement on clutter correctly rejected.
- Render notes: smoke test = screenshot-luminance (readPixels needs preserveDrawingBuffer — avoided); renderer.info.autoReset=false for full-frame draw-call counts (~133 calls in build scene).
- CUT (P1): dustpan prop — sweeping collects directly into the Hand (sim already works this way; revisit in P2 polish).

## Cuts
(none yet — see CUTS.md if created)
