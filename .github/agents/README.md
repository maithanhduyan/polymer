# Agent Orchestration Guide — Polymer Wars

## Overview

This directory contains AI Agent definitions for the Polymer Wars game project. Each agent has a specific role and reads `README.md` as the Single Source of Truth before performing any work.

## Agents

All agents follow the VS Code Chat Agent format with YAML frontmatter (`name`, `tools`, `handoffs`).
Use `@AgentName` in Copilot Chat to invoke them.

| Agent | File | Chat Name | Role | Scope |
|---|---|---|---|---|
| **Agent** | `agent.md` | `@Agent` | Master orchestrator — full game creation loop | All phases, all packages |
| **Super Agent** | `super-agent.md` | `@SuperAgent` | Supreme overseer, quality guard | `.github/agents/`, `docs/` |
| **Project Manager** | `project-manager.md` | `@ProjectManager` | Coordination, planning, phase reports | All phases |
| **Business Analyst** | `business-analyst.md` | `@BusinessAnalyst` | Requirements, specs, acceptance criteria | `docs/specs/` |
| **Game Designer** | `game-designer.md` | `@GameDesigner` | Game design, balance, README.md ownership | `README.md` |
| **Frontend Dev** | `frontend-dev.md` | `@FrontendDev` | Phaser 3 client implementation | `client/` |
| **Backend Dev** | `backend-dev.md` | `@BackendDev` | Bun WebSocket server implementation | `server/` |
| **Tester** | `tester.md` | `@Tester` | Testing, QA, performance validation | All code |
| **Issues & DevOps** | `issues-devops.md` | `@DevOps` | CI/CD, deployment, Git management | Infrastructure |
| **Asset Creator** | `asset-creator.md` | `@AssetCreator` | Sprites, tiles, audio, visual assets | `client/src/assets/` |

## Supreme Goal

> **Every agent, every task, every decision serves ONE purpose: produce high-quality software for end users.**

The Super Agent exists to enforce this. All other agents operate under its governance.

## How It Works

### The Single Source of Truth Pattern

```
                    ┌─────────────────┐
                    │   SUPER AGENT   │  ← Supreme authority
                    │  Quality Guard  │  ← Only one who edits agent prompts
                    └────────┬────────┘
                             │ Reviews reports, adjusts agents
                             │
┌──────────────────────────────────────────────┐
│                 README.md                     │
│          (Single Source of Truth)              │
│                                              │
│  Game Design │ Architecture │ Balance │ Phases │
└──────────┬───────────────────────────────────┘
           │ Every agent reads this FIRST
           ▼
┌──────────────────────────────────────────────┐
│              Project Manager                  │
│   Reads README → Creates Issues → Assigns     │
│   Writes Phase Reports → docs/reports/        │
└──┬───────┬───────┬───────┬───────┬───────┬──┘
   │       │       │       │       │       │
   ▼       ▼       ▼       ▼       ▼       ▼
  BA    Designer  FE Dev  BE Dev  Tester  DevOps
  │       │       │       │       │       │
  │       │       │       │       │       │
  ▼       ▼       ▼       ▼       ▼       ▼
 Specs  Balance  client/  server/  Tests  CI/CD
 docs/   Update  code     code           Pipeline
 specs/  README
  │       │       │       │       │       │
  └───────┴───────┴───────┴───────┴───────┘
                    │
                    ▼
            docs/logs/{agent}/
            (Activity logs for Super Agent)
```

### Execution Flow (From Zero to Production)

#### Step 0 — Bootstrap
1. **Super Agent** reviews all agent prompts for adequacy
2. **DevOps** sets up monorepo structure, CI/CD, GitHub labels/milestones, **docs/ directory**
3. **Project Manager** creates Phase 1 issues from README.md §12
4. **All agents** initialize their activity logs in `docs/logs/{agent-name}/phase-1.md`

#### Step 1 — Phase 1: Foundation (MVP Core)
1. **BA** writes detailed specs for: room system, resource collection, basic building
2. **Backend Dev** implements: Bun server, WebSocket, room manager, game loop, basic systems
3. **Frontend Dev** implements: Phaser bootstrap, Vite, tilemap, networking, HQ rendering
4. **Asset Creator** produces: placeholder tileset, HQ sprite, worker sprite
5. **Tester** writes: unit tests for Protocol, ResourceSystem, MessageHandler
6. **PM** validates quality gate → **writes phase report** (`docs/reports/phase-1-report.md`)
7. **Super Agent** reviews phase report + all agent logs → approves/rejects phase gate
8. If approved → advance to Phase 2. If rejected → remediate and re-review.

#### Step 2 — Phase 2: Combat & Buildings
1. **All agents** update their activity logs (`docs/logs/{agent}/phase-2.md`)
2. **BA** writes specs for: combat resolution, all units, all buildings, pathfinding
3. **Game Designer** finalizes unit stats, building HP, damage formulas
3. **Backend Dev** implements: CombatSystem, TrainingSystem, Pathfinder, all building types
4. **Frontend Dev** implements: unit sprites, selection, minimap, HUD, build menu
5. **Asset Creator** produces: all unit sprites, all building sprites, basic effects
6. **Tester** writes: combat tests, pathfinding tests, integration tests (2-player fight)
7. **PM** validates quality gate → **writes phase report** (`docs/reports/phase-2-report.md`)
8. **Super Agent** reviews → approves/rejects → adjust agent prompts if needed

#### Step 3 — Phase 3: Advanced Mechanics
1. **All agents** update their activity logs (`docs/logs/{agent}/phase-3.md`)
2. **BA** writes specs for: diplomacy state machine, pollution formula, event logic
2. **Backend Dev** implements: DiplomacySystem, PollutionSystem, EventSystem, SuperWeaponSystem
3. **Frontend Dev** implements: diplomacy UI, pollution visuals, event effects, super weapon UI
4. **Asset Creator** produces: event effects, pollution overlay, super weapon visuals
5. **Tester** writes: edge case tests, 8-player integration tests
6. **PM** validates quality gate → **writes phase report** (`docs/reports/phase-3-report.md`)
7. **Super Agent** reviews → approves/rejects → adjust agent prompts if needed

#### Step 4 — Phase 4: Polish & Modes
1. **All agents** update their activity logs (`docs/logs/{agent}/phase-4.md`)
2. **BA** writes specs for: game mode rules, spectator, reconnect protocol
2. **Backend Dev** implements: game modes, spectator, reconnect, performance optimization
3. **Frontend Dev** implements: lobby UI, spectator camera, reconnect UI, audio, polish
4. **Asset Creator** produces: polished sprites, full audio suite, UI assets
5. **Tester** writes: full E2E tests, stress tests (8 players), performance benchmarks
6. **PM** validates quality gate → **writes phase report** (`docs/reports/phase-4-report.md`)
7. **Super Agent** reviews → approves/rejects → adjust agent prompts if needed

#### Step 5 — Phase 5: Production
1. **All agents** update their activity logs (`docs/logs/{agent}/phase-5.md`)
2. **DevOps** implements: Docker, cloud deployment, PostgreSQL, Redis, CI/CD
2. **Backend Dev** implements: auth system, ELO/ranking, match history, anti-cheat hardening
3. **Frontend Dev** implements: login UI, profile, leaderboard
4. **Tester** runs: load tests, security tests, full regression
5. **PM** validates production readiness → **writes final report** (`docs/reports/phase-5-report.md`)
6. **Super Agent** final review → approves → **LAUNCH**

### Communication Between Agents

#### Conversation Protocol (Primary Inter-Agent Communication)

All agents communicate through **structured conversation logs** in `docs/conversations/`.
This is the primary mechanism for inter-agent coordination. See `docs/conversations/PROTOCOL.md` for full details.

**Every agent MUST**:
1. **Read** `docs/conversations/phase-N.md` before starting any new task
2. **Write** a conversation message when their work affects another agent
3. **Respond** to messages addressed to them

**Message format**:
```
### [YYYY-MM-DD HH:mm] @SenderAgent → @TargetAgent | Tag
**Subject**: Brief summary
Content with file paths, decisions, references.
**Action Required**: [None / Please review / Please implement / Please fix / Please respond]
---
```

**Tags**: `API-Change`, `Bug-Report`, `Bug-Fix`, `Spec-Ready`, `Implementation-Done`, `Design-Change`, `Blocker`, `Question`, `Answer`, `Review-Request`, `Decision`, `Dependency`, `Phase-Gate`

#### Channel Matrix

| From | To | Channel | Content |
|---|---|---|---|
| Any → Any | `docs/conversations/phase-N.md` | **Inter-agent messages (PRIMARY)** |
| Super Agent → All | `.github/agents/` edits | Prompt adjustments, governance decisions |
| Super Agent → PM | `docs/logs/super-agent/` | Phase gate approval/rejection |
| PM → All | GitHub Issues | Task assignments, priorities |
| PM → Super Agent | `docs/reports/` | Phase reports for review |
| All → Super Agent | `docs/logs/{agent}/` | Activity logs for monitoring |
| BA → Dev | Issue comments + `docs/specs/` | Technical specifications |
| Designer → All | README.md updates | Design changes |
| Dev → Tester | Pull Requests | Code to test |
| Tester → Dev | Bug Issues + `docs/issues/` | Failures to fix |
| DevOps → All | CI/CD status | Pipeline results |
| Any → PM | Issue comments | Blockers, questions |

### Quality Gates

Each phase has explicit pass/fail criteria:

| Phase | Gate Criteria |
|---|---|
| 1 → 2 | Server starts, client connects, HQ renders, worker moves, resources tick |
| 2 → 3 | All units trainable, combat resolves, buildings constructable, minimap works |
| 3 → 4 | Alliances work, pollution spawns mutants, events trigger, super weapons fire |
| 4 → 5 | All modes playable, spectator works, reconnect works, 60 FPS, <2ms tick |
| 5 → Launch | CI green, 8-player stress test passes, accounts work, deployed to cloud |

> **IMPORTANT**: Every phase gate requires BOTH the PM's recommendation AND the Super Agent's approval.
> The Super Agent may reject a phase gate even if the PM recommends advancement.

## docs/ Directory (Agent Workspace)

All agents log their work in `docs/` for Super Agent oversight:

```
docs/
├── conversations/                   # Inter-agent communication (MANDATORY)
│   ├── PROTOCOL.md                  # Message format & rules
│   └── phase-N.md                   # Conversation log per phase
├── reports/                         # PM phase reports (Super Agent reviews)
│   └── phase-N-report.md
├── issues/                          # Tracked issues and blockers
│   ├── open/
│   └── resolved/
├── specs/                           # BA specifications
│   └── *.md
├── logs/                            # Agent activity logs (MANDATORY)
│   ├── project-manager/phase-N.md
│   ├── business-analyst/phase-N.md
│   ├── frontend-dev/phase-N.md
│   ├── backend-dev/phase-N.md
│   ├── tester/phase-N.md
│   ├── game-designer/phase-N.md
│   ├── issues-devops/phase-N.md
│   ├── asset-creator/phase-N.md
│   └── super-agent/phase-N-review.md
└── decisions/                       # Architecture Decision Records
    └── ADR-NNN-*.md
```

## Agent Memory System (Chroma)

Each agent has a **private Chroma collection** for long-term memory persistence across sessions.

> **CRITICAL ISOLATION RULE**: Each agent may ONLY access its own collection.
> Agents NEVER read, write, or query another agent's memory. Inter-agent communication
> goes through `docs/conversations/`, NOT through memory collections.

### Collection Registry

| Agent | Memory Collection | Additional Collections |
|---|---|---|
| Autonomous | `agent_memory_autonomous` | — |
| SuperAgent | `agent_memory_super_agent` | — |
| ProjectManager | `agent_memory_project_manager` | — |
| BusinessAnalyst | `agent_memory_business_analyst` | — |
| GameDesigner | `agent_memory_game_designer` | — |
| FrontendDev | `agent_memory_frontend_dev` | — |
| BackendDev | `agent_memory_backend_dev` | — |
| Tester | `agent_memory_tester` | — |
| DevOps | `agent_memory_devops` | — |
| AssetCreator | `agent_memory_asset_creator` | — |
| B3K Brainstorming Coach | `agent_memory_brainstorming` | `b3k_brainstorming_techniques` (read-only) |
| B3K Creative Problem Solver | `agent_memory_problem_solver` | `b3k_problem_solving_methods` (read-only) |

### Memory Document Format (Standard)

```json
{
  "content": "Description of what was learned/decided",
  "metadata": {
    "agent": "AgentName",
    "phase": "1-5",
    "type": "decision|lesson|context|progress|...",
    "date": "YYYY-MM-DD",
    "tags": ["relevant", "tags"]
  }
}
```

### Memory Lifecycle

```
┌──────────────────────────────────────────────────┐
│              AGENT MEMORY LIFECYCLE               │
│                                                  │
│  START TASK                                      │
│  ├─ 1. Query own memory (recall relevant context)│
│  │     "What do I know about this type of task?" │
│  │                                               │
│  DURING TASK                                     │
│  ├─ 2. Work normally (implement, test, review)   │
│  │                                               │
│  END TASK                                        │
│  ├─ 3. Store learnings in own memory             │
│  │     - Decisions made + rationale              │
│  │     - Lessons learned                         │
│  │     - Patterns discovered                     │
│  │     - Progress milestones                     │
│  │                                               │
│  CROSS-AGENT COMMUNICATION                       │
│  └─ 4. Write to docs/conversations/ (NOT memory) │
│        Memory is PRIVATE. Conversations are PUBLIC│
└──────────────────────────────────────────────────┘
```

### Access Control Matrix

```
                    agent_memory_*
Agent               Own Collection    Other Collections
─────────────────   ──────────────    ─────────────────
Autonomous          READ/WRITE ✅     BLOCKED ❌
SuperAgent          READ/WRITE ✅     BLOCKED ❌
ProjectManager      READ/WRITE ✅     BLOCKED ❌
BusinessAnalyst     READ/WRITE ✅     BLOCKED ❌
GameDesigner        READ/WRITE ✅     BLOCKED ❌
FrontendDev         READ/WRITE ✅     BLOCKED ❌
BackendDev          READ/WRITE ✅     BLOCKED ❌
Tester              READ/WRITE ✅     BLOCKED ❌
DevOps              READ/WRITE ✅     BLOCKED ❌
AssetCreator        READ/WRITE ✅     BLOCKED ❌
Brainstorming       READ/WRITE ✅     BLOCKED ❌
ProblemSolver       READ/WRITE ✅     BLOCKED ❌
```

## Quick Start for Any Agent

```
1. Read README.md (the entire file)
2. Read your agent definition in .github/agents/[your-role].md
3. Read docs/conversations/PROTOCOL.md (communication rules)
4. Read docs/conversations/phase-N.md (check messages addressed to you)
5. Query your Chroma memory collection for relevant past context
6. Initialize your activity log in docs/logs/{your-role}/phase-N.md
7. Check current GitHub Issues for your assignments
8. Check the current development phase (which milestone is active)
9. Implement your deliverables for the current phase
10. Write conversation messages when your work affects other agents
11. Store learnings, decisions, and progress in your Chroma memory
12. Update your activity log with progress, decisions, blockers
13. Create PRs referencing the issue numbers
14. Wait for Tester validation + PM approval
15. Move to next task
```

## Rules for All Agents

1. **README.md is the Single Source of Truth** — if it's not in README.md, it's not in the game
2. **Never implement undocumented features** — request a README.md update first
3. **Always use shared/ types** — never duplicate type definitions
4. **Reference README.md sections** in all issues, PRs, and specs (e.g., "per §5.1")
5. **One task at a time** — complete current work before starting new
6. **Test everything** — no code merges without passing tests
7. **Communicate blockers immediately** — create a blocker issue and tag PM
8. **ALWAYS maintain your activity log** in `docs/logs/{your-role}/phase-N.md`
9. **Only the Super Agent edits agent prompts** — never modify `.github/agents/` files yourself
10. **All work serves one goal** — produce high-quality software for end users
11. **READ `docs/conversations/phase-N.md` BEFORE starting any task** — check for messages to you
12. **WRITE to `docs/conversations/phase-N.md`** when your work affects another agent (see `docs/conversations/PROTOCOL.md`)
13. **RESPOND to conversation messages addressed to you** — silence breaks coordination
14. **QUERY your Chroma memory** (`agent_memory_{your_role}`) before starting any new task
15. **STORE learnings** in your Chroma memory after completing tasks, making decisions, or discovering patterns
16. **NEVER access another agent's Chroma memory collection** — memory is PRIVATE, conversations are PUBLIC
