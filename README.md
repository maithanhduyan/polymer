# Polymer Wars — Game Design Document (Single Source of Truth)

> **This document is the canonical reference for the entire Polymer Wars project.**
> All AI agents, developers, and stakeholders MUST treat this file as the single source of truth.
> Any change to game design, architecture, or scope MUST be reflected here first.

---

## 1. Project Overview

| Field | Value |
|---|---|
| **Project Name** | Polymer Wars |
| **Tagline** | Post-apocalyptic 2D RTS — The Plastic War |
| **Genre** | Real-Time Strategy (RTS), Multiplayer |
| **Players** | 2–8 simultaneous (per match) |
| **Platform** | Web Browser (Desktop-first, responsive) |
| **Tech Stack** | Phaser 3 (client) + Bun WebSocket (server) + TypeScript |
| **Art Style** | Pixel-art post-apocalyptic |
| **Target MVP** | Playable 8-player match with core mechanics |

---

## 2. Lore & Setting

The world collapsed under mountains of plastic waste. In this post-apocalyptic landscape, **plastic is the only strategic resource**. Eight surviving factions fight over massive garbage dumps to collect, process, and weaponize plastic — building empires from the ruins of consumer civilization.

---

## 3. Resource System

### 3.1 Resource Types

| Resource | Usage | Source |
|---|---|---|
| **Soft Plastic** | Construction, upgrades | Garbage piles, salvage |
| **Hard Plastic** | Military units, weapons | Refined from soft plastic, enemy wreckage |

### 3.2 Resource Sources

- **Central garbage dumps** — contested map objectives
- **Dead unit wreckage** — yields small amounts
- **Destroyed enemy buildings** — yields moderate amounts
- **Random event: Container drops** — large resource deposits fall on map

### 3.3 Resource Processing

Workers collect raw garbage → deliver to **Resource Processor** → converts to Soft Plastic at rate of `X` per `5 seconds` (upgradeable). Soft Plastic can be refined into Hard Plastic at the HQ (Tier 2+).

---

## 4. Buildings

### 4.1 HQ (Headquarters)

| Property | Value |
|---|---|
| **Role** | Command center, tech unlock, win condition |
| **Tiers** | 1 → 2 → 3 |
| **Destruction** | Player is **eliminated** |
| **Abilities** | Unlock stronger units per tier, boost production speed, refine Hard Plastic (Tier 2+) |

### 4.2 Resource Processor (Nhà xay sinh tố)

| Property | Value |
|---|---|
| **Role** | Convert raw garbage → Soft Plastic |
| **Production Rate** | Base: 1 Soft Plastic / 5s |
| **Upgrades** | Speed (+50%, +100%), Stability (reduce overload explosion risk) |
| **Special** | Can be **captured** by enemy if they take control of the area |
| **Risk** | Overloaded processors explode, dealing AOE damage |

### 4.3 Barracks

| Property | Value |
|---|---|
| **Role** | Train infantry units |
| **Units Produced** | Grunt, Sharpshooter, Suicide Bomber |
| **Upgrades** | Polymer Armor, Armor-Piercing Ammo, Movement Speed |

### 4.4 Vehicle Factory

| Property | Value |
|---|---|
| **Role** | Build mechanized units |
| **Units Produced** | Plastic Bulldozer (tank), Hot Plastic Sprayer (AOE), Recycler Drone (flying harvester) |
| **Cost** | High Soft + Hard Plastic |

### 4.5 Turrets (Lô cốt)

#### 4.5.1 Tower Turret (Lô cốt cao)

| Property | Value |
|---|---|
| **Range** | Long |
| **Vision** | Wide |
| **Weakness** | Vehicles destroy easily |

#### 4.5.2 Bunker Turret (Lô cốt ngầm)

| Property | Value |
|---|---|
| **Stealth** | Invisible until firing |
| **Strength** | Ambush, anti-infantry |
| **Special** | Can connect via underground tunnel network |

---

## 5. Units

### 5.1 Infantry

| Unit | Cost (Soft/Hard) | HP | DPS | Speed | Range | Notes |
|---|---|---|---|---|---|---|
| **Grunt** | 50/0 | 100 | 10 | 3 | Melee | Cheap, swarm |
| **Sharpshooter** | 80/20 | 60 | 15 | 2 | 8 tiles | Ranged, fragile |
| **Suicide Bomber** | 30/30 | 40 | 80 (explode) | 4 | Melee (AOE) | One-time burst damage |

### 5.2 Vehicles

| Unit | Cost (Soft/Hard) | HP | DPS | Speed | Range | Notes |
|---|---|---|---|---|---|---|
| **Plastic Bulldozer** | 200/100 | 400 | 25 | 1.5 | Melee | Tank, anti-building |
| **Hot Plastic Sprayer** | 150/150 | 200 | 15 (AOE) | 2 | 4 tiles | Area denial |
| **Recycler Drone** | 100/50 | 80 | 0 | 5 | — | Flying, fast harvester |

### 5.3 Workers

| Unit | Cost (Soft/Hard) | HP | Speed | Notes |
|---|---|---|---|---|
| **Scavenger** | 30/0 | 50 | 3 | Collects garbage, builds structures |

---

## 6. Map Design

### 6.1 Layout

- **Shape**: Circular / Octagonal
- **Size**: 200×200 tiles (configurable)
- **HQ Placement**: 8 equidistant positions around the perimeter
- **Center**: Large contested garbage dump (high resource density)
- **Terrain**: Wasteland, toxic pools (impassable), rubble (slow movement), roads (fast movement)

### 6.2 Fog of War

- Each player starts with vision only around their HQ
- Units and towers reveal fog within their vision radius
- Bunker turrets are invisible in fog

---

## 7. Diplomacy System

| Action | Effect |
|---|---|
| **Temporary Alliance** | Share vision, cannot attack allied units (max 60s) |
| **Betray** | Break alliance instantly, 30s cooldown before new alliance |
| **Distress Signal** | Broadcast position to all players, requesting help |

---

## 8. Special Mechanics

### 8.1 Pollution System

| Production Level | Pollution Effect |
|---|---|
| Low | No effect |
| Medium | -10% unit speed in base area |
| High | -20% speed, -10% HP regen, **mutant spawns** near base |
| Critical | Mutants attack your own base |

### 8.2 Random Events (every 90–180 seconds)

| Event | Effect |
|---|---|
| **Acid Rain** | Damages all Tower Turrets on the map |
| **Earthquake** | Reveals all Bunker Turrets for 10 seconds |
| **Garbage Ship** | Drops massive resource pile at center |
| **Toxic Storm** | Random area becomes impassable for 30s |

### 8.3 Super Weapons (Tier 3 HQ required)

| Weapon | Cost (Hard) | Effect | Cooldown |
|---|---|---|---|
| **Molten Plastic Bomb** | 500 | Massive AOE damage in target area | 120s |
| **Polymer EMP** | 400 | Disable enemy buildings in radius for 15s | 90s |
| **Resource Freeze** | 300 | Stop enemy resource production for 20s | 60s |

### 8.4 Day/Night Cycle

The map shifts between **Day** and **Night** on a 4-minute cycle (2 min day, 2 min night), creating dramatic atmosphere changes and strategic depth.

| Phase | Duration | Visual Effect | Gameplay Effect |
|---|---|---|---|
| **Dawn** | 15s transition | Warm orange tint fades in, long shadows | — |
| **Day** | 105s | Full brightness, clear visibility | Normal gameplay |
| **Dusk** | 15s transition | Purple/red sunset tint | — |
| **Night** | 105s | Dark blue overlay, glowing toxic pools, unit headlights | -20% vision range, Bunker Turrets +30% damage, Toxic pools glow neon green |

### 8.5 Ambient World Effects

The post-apocalyptic wasteland is alive with persistent environmental particles:

| Effect | Description | Location |
|---|---|---|
| **Floating Plastic Debris** | Small colorful plastic pieces drift in the wind | Everywhere, density increases near garbage dumps |
| **Toxic Fumes** | Green/yellow vapor rising | Above toxic pools |
| **Smoldering Fires** | Flickering orange embers | Near destroyed buildings (map scars) |
| **Dust Devils** | Small swirling dust particles | Wasteland tiles, random movement |
| **Wind Direction** | All ambient particles drift in a global wind direction that slowly rotates | Global |

### 8.6 Map Scars & Battle Damage

Combat permanently marks the map, telling the story of the battle:

| Trigger | Scar Type | Visual |
|---|---|---|
| **Building destroyed** | Rubble pile | Dark debris, smoldering embers |
| **Super weapon impact** | Blast crater | Charred ground circle with glow edges |
| **Large battle (5+ deaths)** | Wreckage field | Scattered unit debris, plastic shards |
| **Acid rain aftermath** | Corrosion stain | Greenish discoloration on terrain |

Scars fade slowly over 120 seconds but never fully disappear (75% opacity minimum).

### 8.7 Unit Veterancy

Units that survive combat earn experience and become visually and mechanically stronger:

| Rank | XP Required | Visual | Stat Bonus |
|---|---|---|---|
| **Rookie** | 0 | No decoration | Base stats |
| **Veteran** (⭐) | 3 kills | 1 bronze star above unit | +10% HP, +5% DPS |
| **Elite** (⭐⭐) | 7 kills | 2 silver stars above unit | +20% HP, +10% DPS, +10% speed |
| **Legendary** (⭐⭐⭐) | 15 kills | 3 gold stars + glow aura | +30% HP, +20% DPS, +15% speed |

- Veterancy persists until unit death
- Legendary units have a visible golden particle aura
- Kill count resets on death (new unit starts as Rookie)

### 8.8 Tactical Ping System

Players can place temporary pings on the map to coordinate with allies:

| Ping Type | Visual | Duration | Hotkey |
|---|---|---|---|
| **Alert** | Red pulsing circle + "!" icon | 5 seconds | Alt+Click |
| **Attack Here** | Red crosshair with pulse | 5 seconds | Alt+A+Click |
| **Defend Here** | Blue shield with pulse | 5 seconds | Alt+D+Click |
| **Help Me** | Yellow SOS with ping | 8 seconds | Alt+H |
| **On My Way** | Green arrow pointing to location | 5 seconds | Alt+G+Click |

- Pings visible to allies only (or all players if no alliance)
- Maximum 3 pings per player active at once
- Pings appear on minimap with matching colors
- Sound ping notification for allied players

### 8.9 Floating Combat Numbers & Kill Feed

**Floating Combat Numbers**: When damage is dealt, numbers float upward from the target:
- White numbers for normal damage
- Red numbers for critical/large hits (>50 damage)
- Green numbers for healing/repair
- Numbers scale with damage magnitude (bigger damage = bigger text)
- Smooth float-up with fade-out animation (ease-out, 1.2 seconds)

**Kill Feed**: A scrolling log in the top-right showing recent kills:
- "[Player A] 🔫 [Player B]'s Grunt" format
- Color-coded by player colors
- Shows last 5 kills, fades after 8 seconds
- Super weapon kills get special formatting with weapon icon

### 8.10 Camera Cinematic Events

Dramatic moments trigger a brief cinematic camera effect:

| Trigger | Camera Effect | Duration |
|---|---|---|
| **Super weapon fired** | Quick zoom toward impact point + screen flash | 1.5s |
| **HQ destroyed** | Slow-mo zoom on explosion + screen shake | 2s |
| **Game starts** | Sweeping pan from center to player's HQ | 3s |
| **Garbage Ship arrives** | Brief pan to center of map | 2s |
| **Player eliminated** | Flash + brief overlay text "[Player] eliminated!" | 1.5s |

Camera cinematics can be disabled in settings. They do NOT interrupt player input (camera auto-returns after cinematic).

---

## 9. Game Modes

| Mode | Description |
|---|---|
| **Free For All** | 8 players, last HQ standing wins |
| **4v4** | Two teams of 4 |
| **2v2v2v2** | Four teams of 2 |
| **King of the Hill** | Hold center point for cumulative 300 seconds to win |

---

## 10. Meta Strategies (Balance Targets)

| Strategy | Description | Strengths | Weaknesses |
|---|---|---|---|
| **Turtle** | Heavy turret defense | Strong defense | Slow expansion, resource starved |
| **Rush** | Early infantry spam | Fast aggression | Weak late game |
| **Mechanized** | Vehicle focus | Raw power | Expensive, slow buildup |
| **Guerrilla** | Bunker turrets + ambush | Surprise, map control | Weak direct combat |
| **Economic** | Max resource processors | Late-game dominance | Vulnerable early |

---

## 11. Technical Architecture

### 11.1 High-Level Architecture

```
┌─────────────────┐         WebSocket          ┌─────────────────┐
│   Phaser 3       │ ◄──────────────────────►  │   Bun Server     │
│   (Browser)      │    Binary Messages         │   (TypeScript)   │
│                  │                            │                  │
│  - Rendering     │                            │  - Game Loop     │
│  - Input         │                            │  - Combat Calc   │
│  - Animation     │                            │  - Room Manager  │
│  - Sound/FX      │                            │  - State Sync    │
│  - UI/HUD        │                            │  - Anti-cheat    │
└─────────────────┘                            └─────────────────┘
```

### 11.2 Authority Model

**Server-Authoritative**: The server is the sole authority on game state.

| Concern | Owner |
|---|---|
| Unit positions | Server |
| Damage calculation | Server |
| Resource changes | Server |
| Building placement validation | Server |
| Fog of War computation | Server |
| Rendering, input, prediction | Client |

### 11.3 Networking Protocol

| Property | Value |
|---|---|
| **Transport** | WebSocket (binary) |
| **Tick Rate** | 20 ticks/second (50ms intervals) |
| **Sync Model** | Command-based (NOT full-state sync) |
| **Message Format** | Binary (MessagePack or custom protocol) |
| **Max Units Per Player** | 50 (400 total per match) |

### 11.4 Client → Server Commands

```typescript
type ClientCommand =
  | { type: "move"; unitIds: number[]; targetX: number; targetY: number }
  | { type: "attack"; unitIds: number[]; targetId: number }
  | { type: "build"; buildingType: string; x: number; y: number }
  | { type: "train"; buildingId: number; unitType: string }
  | { type: "upgrade"; buildingId: number; upgradeType: string }
  | { type: "ally"; targetPlayerId: number }
  | { type: "betray"; targetPlayerId: number }
  | { type: "superWeapon"; weaponType: string; x: number; y: number }
```

### 11.5 Server → Client Events

```typescript
type ServerEvent =
  | { type: "state_delta"; tick: number; changes: StateChange[] }
  | { type: "unit_spawned"; unit: UnitData }
  | { type: "unit_died"; unitId: number }
  | { type: "building_placed"; building: BuildingData }
  | { type: "building_destroyed"; buildingId: number }
  | { type: "resource_update"; playerId: number; soft: number; hard: number }
  | { type: "event_triggered"; event: GameEvent }
  | { type: "player_eliminated"; playerId: number }
  | { type: "game_over"; winnerId: number }
```

### 11.6 Project Structure

```
polymer/
├── README.md                    # This file — Single Source of Truth
├── .github/
│   └── agents/                  # AI Agent definitions
├── client/                      # Phaser 3 frontend
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.ts              # Phaser game bootstrap
│       ├── config.ts            # Game configuration constants
│       ├── scenes/
│       │   ├── BootScene.ts     # Asset loading
│       │   ├── MenuScene.ts     # Main menu, lobby
│       │   ├── GameScene.ts     # Main gameplay scene
│       │   └── HUDScene.ts      # Overlay UI (resources, minimap)
│       ├── entities/
│       │   ├── Unit.ts          # Base unit class
│       │   ├── Building.ts      # Base building class
│       │   ├── Projectile.ts    # Projectile rendering
│       │   └── effects/         # Visual effects (explosions, etc.)
│       ├── managers/
│       │   ├── InputManager.ts  # Mouse/keyboard handling
│       │   ├── SelectionManager.ts # Unit selection box
│       │   ├── CameraManager.ts # Pan, zoom
│       │   └── FogManager.ts    # Client-side fog rendering
│       ├── networking/
│       │   ├── Socket.ts        # WebSocket connection
│       │   ├── CommandSender.ts # Send commands to server
│       │   ├── StateReceiver.ts # Receive and apply state deltas
│       │   └── Interpolation.ts # Smooth entity movement
│       ├── ui/
│       │   ├── ResourceBar.ts   # Resource display
│       │   ├── Minimap.ts       # Minimap component
│       │   ├── BuildMenu.ts     # Building placement UI
│       │   └── DiplomacyPanel.ts # Alliance UI
│       └── assets/
│           ├── sprites/         # Unit & building sprite sheets
│           ├── tiles/           # Map tileset
│           ├── ui/              # UI elements
│           └── audio/           # Sound effects, music
├── server/                      # Bun WebSocket backend
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts             # Bun server entry point
│       ├── config.ts            # Server configuration constants
│       ├── room/
│       │   ├── RoomManager.ts   # Create/join/leave rooms
│       │   ├── Room.ts          # Single game room instance
│       │   └── Player.ts        # Player state within a room
│       ├── game/
│       │   ├── GameLoop.ts      # Tick-based game loop (20 ticks/s)
│       │   ├── GameState.ts     # Complete game state
│       │   ├── Map.ts           # Map data, pathfinding grid
│       │   └── FogOfWar.ts      # Per-player fog calculation
│       ├── systems/
│       │   ├── MovementSystem.ts    # A* pathfinding, unit movement
│       │   ├── CombatSystem.ts      # Damage calculation, targeting
│       │   ├── ResourceSystem.ts    # Production, collection, spending
│       │   ├── BuildingSystem.ts    # Placement, construction, upgrades
│       │   ├── TrainingSystem.ts    # Unit training queue
│       │   ├── PollutionSystem.ts   # Pollution tracking, mutant spawning
│       │   ├── EventSystem.ts       # Random event scheduler
│       │   ├── DiplomacySystem.ts   # Alliance logic
│       │   └── SuperWeaponSystem.ts # Super weapon activation
│       ├── networking/
│       │   ├── MessageHandler.ts    # Parse & validate client commands
│       │   ├── StateSyncer.ts       # Build & send state deltas
│       │   └── Protocol.ts         # Binary message encoding/decoding
│       └── utils/
│           ├── Pathfinder.ts        # A* implementation
│           ├── SpatialHash.ts       # Spatial partitioning for collision
│           └── IdGenerator.ts       # Unique ID generator
└── shared/                      # Shared types between client & server
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── types.ts             # Shared TypeScript types
        ├── constants.ts         # Game balance constants
        ├── protocol.ts          # Message type definitions
        └── utils.ts             # Shared utility functions
```

---

## 12. Development Phases

### Phase 1 — Foundation (MVP Core)

- [ ] Project scaffolding (monorepo: client + server + shared)
- [ ] Bun WebSocket server with room system (create/join/leave)
- [ ] Phaser 3 client bootstrap with Vite
- [ ] Shared types package
- [ ] Basic tile map rendering (client)
- [ ] WebSocket connection + message protocol
- [ ] Game loop (20 ticks/s) on server
- [ ] HQ building placement (server + client)
- [ ] Resource Processor + basic resource generation
- [ ] Worker unit: move + collect resources
- [ ] Fog of War (basic)

### Phase 2 — Combat & Buildings

- [ ] Barracks + infantry training (Grunt, Sharpshooter, Suicide Bomber)
- [ ] A* pathfinding for units
- [ ] Combat system (targeting, damage, death)
- [ ] Vehicle Factory + vehicles (Bulldozer, Sprayer, Drone)
- [ ] Tower Turret + Bunker Turret
- [ ] Building upgrades (HQ tiers, production speed)
- [ ] Unit selection (box select, ctrl-group)
- [ ] Minimap
- [ ] Resource bar HUD

### Phase 3 — Advanced Mechanics

- [ ] Diplomacy system (alliance, betray, distress signal)
- [ ] Pollution system + mutant spawning
- [ ] Random events (acid rain, earthquake, garbage ship, toxic storm)
- [ ] Super weapons (Tier 3)
- [ ] Underground tunnel network for bunker turrets
- [ ] Resource Processor capture mechanic
- [ ] Day/Night cycle with dynamic lighting (§8.4)
- [ ] Unit veterancy system (§8.7)
- [ ] Map scars & battle damage (§8.6)

### Phase 4 — Polish & Modes

- [ ] Game modes (FFA, 4v4, 2v2v2v2, King of the Hill)
- [ ] Lobby UI + matchmaking
- [ ] Spectator mode
- [ ] Reconnect system
- [ ] Sound effects + music
- [ ] Visual effects (explosions, fire, acid)
- [ ] Ambient world effects — floating debris, toxic fumes, dust devils (§8.5)
- [ ] Tactical ping system (§8.8)
- [ ] Floating combat numbers & kill feed (§8.9)
- [ ] Camera cinematic events (§8.10)
- [ ] Balance tuning
- [ ] Performance optimization (spatial hash, object pooling)

### Phase 5 — Production

- [ ] Deployment (Docker, cloud hosting)
- [ ] Database integration (PostgreSQL for accounts, Redis for sessions)
- [ ] Player accounts + authentication
- [ ] Ranking / ELO system
- [ ] Match history
- [ ] Anti-cheat hardening
- [ ] Load testing (8 concurrent players stress test)
- [ ] CI/CD pipeline

---

## 13. Game Balance Constants

```typescript
// shared/src/constants.ts
export const BALANCE = {
  TICK_RATE: 20,                    // ticks per second
  MAP_SIZE: 200,                    // tiles
  MAX_PLAYERS: 8,
  MAX_UNITS_PER_PLAYER: 50,

  // Resources
  STARTING_SOFT_PLASTIC: 300,
  STARTING_HARD_PLASTIC: 100,
  PROCESSOR_BASE_RATE: 1,          // soft plastic per 5 seconds
  PROCESSOR_UPGRADE_MULTIPLIER: 1.5,
  HARD_PLASTIC_REFINE_RATIO: 0.5,  // 2 soft → 1 hard

  // Buildings
  HQ_HP: [1000, 1500, 2000],       // per tier
  HQ_UPGRADE_COST: [0, 500, 1000], // soft plastic
  PROCESSOR_HP: 300,
  BARRACKS_HP: 400,
  VEHICLE_FACTORY_HP: 500,
  TOWER_TURRET_HP: 250,
  BUNKER_TURRET_HP: 200,

  // Pollution
  POLLUTION_MEDIUM_THRESHOLD: 500,
  POLLUTION_HIGH_THRESHOLD: 1000,
  POLLUTION_CRITICAL_THRESHOLD: 1500,
  MUTANT_SPAWN_INTERVAL: 30,       // seconds at high pollution

  // Events
  EVENT_MIN_INTERVAL: 90,          // seconds
  EVENT_MAX_INTERVAL: 180,

  // Diplomacy
  ALLIANCE_MAX_DURATION: 60,       // seconds
  BETRAY_COOLDOWN: 30,

  // Super Weapons
  MOLTEN_BOMB_COST: 500,
  MOLTEN_BOMB_COOLDOWN: 120,
  EMP_COST: 400,
  EMP_COOLDOWN: 90,
  RESOURCE_FREEZE_COST: 300,
  RESOURCE_FREEZE_COOLDOWN: 60,

  // Day/Night Cycle
  DAY_NIGHT_CYCLE_TICKS: 4800,         // 4 min total (at 20 tps)
  DAY_DURATION_TICKS: 2100,            // 105s day
  NIGHT_DURATION_TICKS: 2100,          // 105s night
  DAWN_DUSK_TRANSITION_TICKS: 300,     // 15s transitions
  NIGHT_VISION_REDUCTION: 0.2,         // -20% vision range
  NIGHT_BUNKER_DAMAGE_BONUS: 0.3,      // +30% bunker damage at night

  // Unit Veterancy
  VETERAN_KILL_THRESHOLD: 3,
  ELITE_KILL_THRESHOLD: 7,
  LEGENDARY_KILL_THRESHOLD: 15,
  VETERAN_HP_BONUS: 0.1,              // +10%
  VETERAN_DPS_BONUS: 0.05,            // +5%
  ELITE_HP_BONUS: 0.2,                // +20%
  ELITE_DPS_BONUS: 0.1,               // +10%
  ELITE_SPEED_BONUS: 0.1,             // +10%
  LEGENDARY_HP_BONUS: 0.3,            // +30%
  LEGENDARY_DPS_BONUS: 0.2,           // +20%
  LEGENDARY_SPEED_BONUS: 0.15,        // +15%

  // Map Scars
  SCAR_FADE_DURATION: 120,            // seconds before scars start fading
  SCAR_MIN_OPACITY: 0.75,             // scars never fully disappear
  BATTLE_SCAR_KILL_THRESHOLD: 5,      // kills in area to trigger wreckage field

  // Tactical Pings
  PING_DURATION: 5,                    // seconds
  PING_HELP_DURATION: 8,              // seconds (longer for SOS)
  PING_MAX_ACTIVE: 3,                 // per player
  PING_COOLDOWN: 2,                   // seconds between pings
} as const;
```

---

## 14. Win/Lose Conditions

| Condition | Result |
|---|---|
| HQ destroyed | Player **eliminated** |
| Last HQ standing | **Winner** (FFA) |
| All enemy team HQs destroyed | **Team wins** (team modes) |
| Hold center 300 cumulative seconds | **Winner** (King of the Hill) |
| All other players disconnected (>60s) | **Winner** by default |

---

## 15. Non-Functional Requirements

| Requirement | Target |
|---|---|
| Latency (client ↔ server) | < 100ms for acceptable gameplay |
| Tick consistency | ≤ 2ms jitter on 50ms tick |
| Concurrent matches | 10+ rooms simultaneously |
| Client FPS | 60 FPS with 400 units on screen |
| Bundle size (client) | < 5MB initial load |
| Server memory per room | < 50MB |
| Reconnect window | 30 seconds |

---

*Last updated: 2026-02-20*
*Version: 1.0.0*
