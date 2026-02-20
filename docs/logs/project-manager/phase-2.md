# Project Manager — Phase 2 Activity Log

> Polymer Wars — Phase 2: Combat & Buildings

---

## Phase 2 Checklist (from README.md §12)

| # | Task | Status | Notes |
|---|---|---|---|
| 1 | Barracks + infantry training | ✅ Done | TrainingSystem.ts handles queue, costs, spawn |
| 2 | A* pathfinding for units | ✅ Done | Pathfinder.ts + MovementSystem.ts |
| 3 | Combat system (targeting, damage, death) | ⚠️ Partial | Basic DPS works, but missing: turret auto-attack, attack-move, suicide bomber AOE, right-click attack |
| 4 | Vehicle Factory + vehicles | ✅ Done | All 3 vehicle types trainable |
| 5 | Tower Turret + Bunker Turret | ⚠️ Partial | Can be built, HP exists, but turrets don't auto-fire |
| 6 | Building upgrades (HQ tiers, production speed) | ⚠️ Partial | HQ tier upgrade done, production speed upgrade NOT done |
| 7 | Unit selection (box select, ctrl-group) | ✅ Done | Box select + Ctrl+0-9 groups + double-tap camera jump |
| 8 | Minimap | ✅ Done | 160px overview, click-to-jump, fog-aware |
| 9 | Resource bar HUD | ✅ Done | Top bar with soft/hard/unit count |

## Identified Bugs & Gaps

### P0 — Blockers (must fix before Phase 2 gate)

1. **Turret auto-attack** — Tower/Bunker turrets are inert. Need DPS/range constants + auto-targeting in CombatSystem. (§4.5)
2. **Attack-move** — ATTACK command doesn't path unit toward target. Units stand still. (§11.4)
3. **Right-click attack** — Client only sends MOVE on right-click, never ATTACK. Need hit-test against enemies. (§5)
4. **Scavenger training bug** — HUD routes Scavenger to Barracks but server requires HQ. Silently fails. (§5.3)

### P1 — Must-have (Phase 2 quality)

5. **Suicide Bomber AOE** — Should explode on contact, deal burst AOE, then die. Currently uses continuous DPS. (§5.1)
6. **Building construction broadcast** — Server doesn't broadcast when building finishes construction. (§4)
7. **Turret balance constants** — Need TOWER_TURRET_DPS, TOWER_TURRET_RANGE, BUNKER_TURRET_DPS, BUNKER_TURRET_RANGE in BALANCE.

### P2 — Should-have

8. **Production speed upgrade** — README mentions upgradeable processor speed but not implemented yet.
9. **Chase targeting** — Units should re-path toward moving attack targets periodically.

## Completed This Session (2026-02-20)

### Batch 1 — Features
- ✅ Client-side Interpolation (smooth unit movement between server ticks)
- ✅ Ctrl-Group Selection (Ctrl+0-9 assign, 0-9 recall, double-tap center camera)
- ✅ Minimap (terrain, entities, camera viewport, click-to-jump, fog-aware)
- ✅ HQ Upgrade System (server UPGRADE handler + client upgrade panel)
- ✅ Worker Resource Collection (scavenger auto-gather on garbage tiles, auto-deliver to processor/HQ)
- ✅ Train hotkeys changed to Shift+1-7 (avoid ctrl-group conflict)

### Batch 2 — Bug Fixes & Combat Polish
- ✅ **Fix P0: Scavenger training bug** — Changed `from: "barracks"` → `from: "hq"`, updated UnitDef type and onTrainClick routing
- ✅ **Fix P0: Turret auto-attack** — Added TOWER_TURRET_DPS(12)/RANGE(10), BUNKER_TURRET_DPS(18)/RANGE(6) constants; turrets auto-target nearest enemy in CombatSystem
- ✅ **Fix P0: Attack-move** — ATTACK handler now pathfinds unit toward target (same as MOVE but preserves attackTargetId)
- ✅ **Fix P0: Right-click attack** — Client hit-tests enemy units/buildings on right-click; sends ATTACK if enemy found, MOVE otherwise; red attack indicator visual
- ✅ **Fix P1: Suicide Bomber AOE** — Bomber detonates on contact: 80 burst damage in 3-tile radius with distance falloff, then self-destructs
- ✅ **Fix P1: Building construction broadcast** — Server now broadcasts STATE_DELTA with `isConstructing: false` when building finishes construction
- ✅ **Fix P1: Turret balance constants** — Added DPS and range for both turret types to shared BALANCE

## Remaining Tasks (Priority Order)

| Priority | Task | Owner | Est. Effort |
|---|---|---|---|
| P2 | Production speed upgrade | backend-dev | 1 hr |
| P2 | Chase targeting (re-path to moving targets) | backend-dev | 30 min |

## Phase 2 Quality Gate Status

**Criteria**: "Combat works, all buildings functional, basic HUD"

| Criteria | Status |
|---|---|
| Combat works | ✅ Unit combat + turret auto-attack + suicide bomber AOE + attack-move |
| All buildings functional | ✅ HQ (upgrade), Processor (resource gen), Barracks (training), Vehicle Factory (training), Tower/Bunker turrets (auto-fire) |
| Basic HUD | ✅ Resource bar + build panel + train panel + minimap + selection panel + upgrade panel + ctrl-groups |

**Recommendation: READY to produce Phase 2 report and advance to Phase 3.**

P2 "should-have" items (production speed upgrade, chase targeting) can be deferred to Phase 3/4 polish.

## Decisions

- **Train hotkeys**: Changed from 1-7 to Shift+1-7 to avoid conflict with ctrl-groups. Standard RTS approach.
- **Worker collection**: Scavengers auto-gather when idle on GARBAGE_DUMP tiles. Capacity 20, rate 10/s. Fallback delivery to HQ if no processor.
- **Minimap size**: 160px square, positioned top-right below resource bar.

---

*Next action: Fix the 4 P0 blockers, then the 3 P1 items. Once all done, produce Phase 2 report.*
