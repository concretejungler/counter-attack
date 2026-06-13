# CUTS.md — honest scope accounting

Per `GAME-PROMPT.md` §0.2: *"If a feature must be cut for scope, log it in `CUTS.md` with a reason — never ship it half-done."* This file is the honest ledger of what ships finished vs. what is deferred, and why. Nothing here is shipped half-done: each item is either complete or explicitly not started.

`GAME-PROMPT.md` specifies a genuinely enormous game (40+ levels, 24 towers, 30 critters, 9 bosses, a Slay-the-Spire roguelike, four multiplayer modes, 18 easter eggs, full meta-progression). Built to its own "no placeholder anything" bar that is a multi-month effort for a team. This ledger reflects an autonomous build session that **closed Phase 1** and **shipped six Phase-2 systems to finished, tested, committed quality**, then logged the rest honestly here.

---

## ✅ SHIPPED & VERIFIED (tests green, build clean, screenshots reviewed)

### Phase 1 — The Vertical Slice (COMPLETE)
- Deterministic 30Hz sim; render/UI/audio layers; full kitchen world (5 levels).
- **8 towers**, **12 fightable critters + Crumb King boss**, crumb/scent economy, clutter mazing, **buildSpots** (pre-installed mounts — the fix that closed the balance gate), the Hand (5 verbs), mutation draft.
- **Balance gate passes**: par play wins all 5 levels (3 seeds, houseguest, 3–6 bites); a lone tower loses 1-1; par loses 1-5 on Condemned; 300-critter stress at 0.06 ms/tick.

### Phase 2 — systems shipped this session
- **Grudge System (§2.6)** — cake-biters that escape return as named, crowned, buffed mini-elites with jackpot bounties; forecast taunts; floating crown render.
- **Director AI (§2.13)** — L4D-style adaptive infestation: profiles your build, composes counter-packs (resisters / fliers / sprinters), narrates the forecast + Death Recap. Aggression scales with difficulty (0 on Houseguest → 1.6 on Condemned).
- **All 8 Household Sorceries (§10)** — added Five-Second Rule (timestop), New Lemon Scent (cleanse), Mystery Leftovers (gamble), Insurance Claim (repair), Static Discharge (taser Hand) atop the existing three.
- **Random Events (§11)** — five mid-wave curveballs (Crumb Avalanche, Doorbell, Power Outage, Open Window Gust, TV Truce); gated to Homeowner+ so the tuned curve is untouched.
- **Shinies (§2.5)** — 1-in-40 sparkle + Pavlovian chime, RNG-free so it never perturbs determinism.
- **Critterdex (§18)** — kid's-journal collection screen tracking kills + shinies per species, persisted.

**Architectural guarantees upheld throughout:** deterministic fixed-timestep sim, seeded-RNG-only, zero three.js in sim/content (source-scan enforced), command-in/event-out. Every gameplay-affecting addition was carefully kept out of the cosmetic RNG path so the balance gate and determinism tests stay green.

---

## ⏳ DEFERRED — not started (reason: session scope vs. the full 5-phase spec)

The architecture cleanly supports all of these; they are future work, not blocked work.

### Phase 2 — remaining content & systems
- **Worlds 2–9 + 35 more levels (§14).** Reason: each room theme (living room, bathroom, garage, …) is a bespoke procedural render environment (`render/room.ts`) — the single heaviest art-pipeline task. Deferred wholesale rather than shipping ugly rooms.
- **16 more towers / 18 more critters / bosses 2–9 + EXTERMINATOR (§5, §7, §8).** Reason: each needs a procedural model builder + balance integration; the balance gate is seed-sensitive, so content must be added in tuned batches, not dumped.
- **Jarring + jarred unique towers (§2.5).** Shiny spawns + Critterdex tracking ship; the capture mechanic (weaken <20% HP, jar via a Hand channel) and the jarred-tower roster are deferred.
- **Pets (§9)** — cat/dog/goldfish chaos agents. Reason: balance-affecting per-run companions + new models; deferred rather than ship one and stub two.
- **House Rules + cake flavors (§4, §13)** — depend on the Brownie Points meta-currency (Phase 3), so deferred with it. Difficulty tiers (Houseguest→Condemned) **are** shipped and selectable.
- **Combo Journal, Tower Mastery, Grudge persistence across levels.**

### Phase 3 — The Hooks (not started)
Infestation roguelike (node map, tower-card deck, 40 relics, curses, Weird Closet, Garage Sale), Endless, Daily Chores, Junk Drawer meta-tree, 150 achievements, photo mode.

### Phase 4 — The Soul (not started)
The 18 easter eggs (§20), seasonal content, secret levels, boss leitmotifs, full accessibility suite (colorblind patterns, arachnophobia mode, shake/flash sliders, remap, UI scale — note: shake toggle + volume already exist), perf hardening.

### Phase 5 — The Block Party (not started)
All four multiplayer modes over WebRTC + sandbox editor. *Mitigated by design:* the sim is deterministic, seeded, command-in/event-out from day one, so lockstep netcode bolts on without a sim rewrite.

---

## Definition of done — status
✅ one command runs it (`npm run dev`) · ✅ one command builds the deployable bundle (`npm run build` → `dist/`) · ✅ no placeholder art/sound/text in shipped scope · ✅ shipped systems are reachable in play · ⏳ full §28 acceptance (every tower/critter/boss/egg reachable) requires the deferred content above.
