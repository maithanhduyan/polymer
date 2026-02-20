# Phase 5 — Production (Activity Log)

## Plan

Phase 5 implements production readiness per README §12: Docker deployment, PostgreSQL accounts, Redis sessions, authentication, ELO ranking, match history, anti-cheat hardening, load testing, and CI/CD pipeline.

| # | Task | README § | Priority | Status |
|---|---|---|---|---|
| 1 | Shared types: auth, profile, match history, leaderboard | §12, §15 | P0 | ✅ |
| 2 | Server database layer (PostgreSQL + Redis) | §12 | P0 | ✅ |
| 3 | Server auth system (register, login, sessions) | §12 | P0 | ✅ |
| 4 | Server ELO rating system | §12 | P0 | ✅ |
| 5 | Server match history recording | §12 | P0 | ✅ |
| 6 | Server anti-cheat hardening | §12, §15 | P1 | ✅ |
| 7 | Wire auth into server index.ts + Room.ts | §12 | P0 | ✅ |
| 8 | Client LoginScene + auth flow | §12 | P1 | ✅ |
| 9 | Docker: Dockerfiles + docker-compose | §12 | P0 | ✅ |
| 10 | CI/CD: GitHub Actions workflow | §12 | P1 | ✅ |
| 11 | Load test script (8 concurrent players) | §12, §15 | P1 | ✅ |
| 12 | Build verification & phase report | §12 | P0 | ✅ |

## Work Log

### Session — Phase 5 Implementation

**Task 1 — Shared Types & Protocol**
- Added to `shared/src/types.ts`: `PlayerAccount`, `PlayerProfile`, `PlayerStats`, `PlayerRank`, `RankTier` enum (SCRAP/POLYMER/RESIN/COMPOSITE/CATALYST), `MatchRecord`, `MatchPlayerRecord`, `LeaderboardEntry`
- Added to `shared/src/protocol.ts`: 7 new client message types (LOGIN, REGISTER, LOGOUT, AUTH_TOKEN, GET_PROFILE, GET_LEADERBOARD, GET_MATCH_HISTORY) + 6 new server message types (AUTH_SUCCESS, AUTH_ERROR, LOGGED_OUT, PROFILE, LEADERBOARD, MATCH_HISTORY)
- Added to `shared/src/constants.ts`: ELO constants (K=32, K_NEW=40, default 1000), anti-cheat limits (10 cmds/tick, 30 msgs/sec), auth config (24hr session TTL, password min 6, username 3-20)
- Exported all new types from `shared/src/index.ts`

**Task 2 — Database Layer**
- Created `server/src/db/Database.ts`: Singleton `getDatabase()` with `InMemoryStore` (dev) and PostgreSQL-ready (production via `DATABASE_URL` env). CRUD for accounts, sessions, ELO, matches, leaderboard, profiles.
- Created `server/src/db/schema.sql`: PostgreSQL schema with proper indexes — accounts, sessions, matches, match_players tables. Auto-init in Docker via entrypoint.

**Task 3 — Auth System**
- Created `server/src/auth/AuthSystem.ts`: `register()`, `login()`, `validateSession()`, `logout()`. Uses `Bun.password.hash()` with Argon2id. Input validation (username regex, length checks). Returns typed `AuthResult<T>`.

**Task 4 — ELO Rating System**
- Created `server/src/auth/EloSystem.ts`: `calculateFfaElo()` (pairwise comparison), `calculateTeamElo()` (team average), `applyEloResults()`. K-factor scales by opponent count for consistency.

**Task 5 — Match History**
- Created `server/src/auth/MatchHistory.ts`: `recordMatchResult()` orchestrates ELO calculation, persists match record, updates per-player stats (wins, losses, kills, deaths). Integrated into Room.ts `recordGame()`.

**Task 6 — Anti-Cheat**
- Created `server/src/auth/AntiCheat.ts`: Sliding window rate limiter + per-tick command limiter. Command structure validation per type. Violation logging with auto-temp-ban (5 rate limit violations). ViolationType enum for categorization.

**Task 7 — Server Wire-up**
- Updated `server/src/index.ts`: REST APIs (`/api/leaderboard`, `/api/profile/:id`, `/api/matches/:id`), auth WebSocket handlers, anti-cheat middleware, `cleanupPlayer()` on disconnect.
- Updated `server/src/networking/MessageHandler.ts`: Extended `SocketData` with `accountId`, `authToken`, `username`.
- Updated `server/src/room/Room.ts`: Added `currentTick` getter, `matchStartedAt`, `playerAccountMap`, `recordGame()` on GAME_OVER.

**Task 8 — Client LoginScene**
- Created `client/src/scenes/LoginScene.ts`: Login/register toggle, keyboard input (Tab cycles, Enter submits), guest play, session restore from localStorage. Visual: animated particles, green terminal theme.
- Updated `client/src/main.ts`: Added LoginScene to scene list.
- Updated `client/src/scenes/BootScene.ts`: Now starts LoginScene.
- Updated `client/src/scenes/MenuScene.ts`: Accepts existing socket from LoginScene.
- Updated `client/src/networking/CommandSender.ts`: Auth send methods.
- Updated `client/src/networking/StateReceiver.ts`: Auth callbacks, token persistence.

**Task 9 — Docker**
- Created `server/Dockerfile`: Multi-stage (deps→build→prod), Bun base, health check.
- Created `client/Dockerfile`: Multi-stage (build→nginx:alpine), SPA static serving.
- Created `client/nginx.conf`: SPA fallback, WS proxy, API proxy, gzip, caching.
- Created `docker-compose.yml`: 4 services (server, client, postgres, redis), health checks, internal network.
- Created `.dockerignore`: Build exclusions.

**Task 10 — CI/CD**
- Created `.github/workflows/ci.yml`: 5 jobs — check (type+lint), test, build-client (bundle size), docker (build+health), load-test (manual dispatch). Uses `oven-sh/setup-bun@v2`, `actions/upload-artifact@v4`.

**Task 11 — Load Test**
- Created `tests/load-test.ts`: SimulatedPlayer class, 5 test phases (connect→join→ready→gameplay→results), metrics collection (connection time, command round-trip, memory).

**Task 12 — Build Verification & Report**
- All 3 packages pass `bun run check` with 0 errors.
- Final metrics: 51 TS files, 10,472 lines, 82 total project files.
- Phase report written to `docs/reports/phase-5-report.md`.

### Bugs Fixed
- MatchHistory: `IdGenerator` class import → `nextEntityId()` function
- Database.ts: Removed unused `PlayerStats`, `PlayerRank` imports
- LoginScene: Removed unused `switchBtn` field
- Room.ts: Added `currentTick` getter for anti-cheat access
- MenuScene: Socket reuse from LoginScene via scene data parameter
