# Phase 3 — Advanced Mechanics (Activity Log)

## Plan

Phase 3 implements 6 advanced game mechanics per README §12:

| # | Task | README § | Priority | Status |
|---|---|---|---|---|
| 1 | Diplomacy system (alliance, betray, distress) | §7 | P0 | ✅ |
| 2 | Random events (acid rain, earthquake, garbage ship, toxic storm) | §8.2 | P0 | ✅ |
| 3 | Pollution system + mutant spawning | §8.1 | P0 | ✅ |
| 4 | Super weapons (Tier 3 HQ) | §8.3 | P0 | ✅ |
| 5 | Underground tunnel network for bunker turrets | §4.5.2 | P1 | ✅ |
| 6 | Resource Processor capture mechanic | §4.2 | P1 | ✅ |

## Implementation Order

1. Update shared types (add MUTANT unit, alliance messages, super weapon events)
2. DiplomacySystem.ts (server) + Room ALLY/BETRAY handlers
3. EventSystem.ts (server) + Room integration
4. PollutionSystem.ts (server) + Room integration
5. SuperWeaponSystem.ts (server) + Room SUPER_WEAPON handler
6. Underground tunnel network (teleport between connected bunkers)
7. Resource Processor capture mechanic
8. Client-side: diplomacy panel, event notifications, super weapon targeting
9. Build check + audit

## Dependencies

- Protocol messages ALLY, BETRAY, SUPER_WEAPON already exist (ClientMessageType)
- EVENT_TRIGGERED already exists (ServerMessageType)
- CommandSender already has requestAlliance(), betray(), fireSuperWeapon()
- BALANCE constants for pollution, events, diplomacy, super weapons already defined
- Player.pollution field already exists
- GameEventType and SuperWeaponType enums already exist

## Work Log

### 2026-02-20 — Phase 3 Implementation

**Server systems** (already scaffolded from prior work):
- DiplomacySystem.ts: alliance request/betray/expiry/distress — fully functional
- EventSystem.ts: 4 random events every 90-180s — all implemented
- PollutionSystem.ts: accumulation, speed debuffs, mutant spawning — complete
- SuperWeaponSystem.ts: 3 weapons (molten bomb, EMP, freeze) — complete

**Room.ts integration**: All systems wired into tick loop (steps 0-12) and message handlers (ALLY, BETRAY, DISTRESS_SIGNAL, SUPER_WEAPON, TUNNEL_MOVE).

**Client HUDScene**: Implemented 5 missing methods:
- `createDiplomacyPanel()` — player list with ally/betray buttons, distress signal
- `createSuperWeaponPanel()` — 3 weapon buttons, visible only with Tier 3 HQ
- `setupPhase3Callbacks()` — event toast, distress notification, super weapon alerts
- `updateDiplomacyPanel()` — dynamic player entries, alliance status
- `updateSuperWeaponPanel()` — Tier 3 check, affordability

**Client GameScene**: Added super weapon targeting mode + "U" tunnel hotkey.

**Audit & fixes** (9 bugs found and resolved):
1. Tunnel network: removed `tunnelTo` check, all owned bunkers connected
2. Toxic storm: added `isBlocked` callback to MovementSystem
3. Earthquake: added FogOfWar.revealPosition() for bunker reveal
4. Mutants: compute A* path on spawn for critical-level mutants
5. Bomber AOE: added alliance check to prevent ally damage
6. Building capture: re-tint sprite on ownerId change
7. HUDScene: implemented all Phase 3 UI methods
8. Imports: removed unused type import, added GameEventType
9. Tunnel UI: added "U" hotkey for quick tunnel move

**Final metrics**: 41 files, 7,338 lines. All 3 packages build with 0 errors.

**Quality gate: PASS ✅**
