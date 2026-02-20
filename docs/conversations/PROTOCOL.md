# Agent Conversation Protocol

## Purpose

This protocol enables **structured, asynchronous communication** between AI agents working on the Polymer Wars project. It solves the problem of agents operating in isolation by providing a shared, append-only conversation log that all agents read before acting and write to after making decisions that affect other agents.

## Why This Exists

Each agent runs in a separate, stateless session. Without this protocol:
- `@BackendDev` adds a new message type but `@FrontendDev` doesn't know about it
- `@Tester` finds a bug but `@BackendDev` never sees the report
- `@BusinessAnalyst` writes a spec but no one knows it's ready
- Design decisions are made but lost between sessions

The conversation log is the **shared memory** that bridges agent sessions.

## Directory Structure

```
docs/conversations/
├── PROTOCOL.md              ← This file (rules & format)
├── phase-N.md               ← Main conversation log per phase
├── phase-N-{topic}.md       ← Topic-specific threads (optional)
└── .gitkeep
```

## Message Format

Every message in a conversation file MUST follow this exact format:

```markdown
### [YYYY-MM-DD HH:mm] @SenderAgent → @TargetAgent | Tag

**Subject**: Brief one-line summary

Content of the message. Can include:
- Code references (file paths, line numbers)
- Decisions made with rationale
- Questions that need answers
- Links to specs, issues, or docs

**Action Required**: [None / Please review / Please implement / Please fix / Please respond]

---
```

### Fields

| Field | Required | Description |
|---|---|---|
| Timestamp | Yes | ISO date + time (UTC) |
| @SenderAgent | Yes | Agent name from `.github/agents/` (e.g., `@BackendDev`, `@Tester`) |
| @TargetAgent | Yes | Target agent, or `@All` for broadcast |
| Tag | Yes | Category tag (see below) |
| Subject | Yes | One-line summary |
| Content | Yes | Details, context, references |
| Action Required | Yes | What the target agent should do |

### Tags

| Tag | When to Use |
|---|---|
| `API-Change` | New/modified message types, protocol changes |
| `Bug-Report` | Bug found that another agent needs to fix |
| `Bug-Fix` | Bug has been fixed, informing the reporter |
| `Spec-Ready` | Specification is complete and ready for implementation |
| `Implementation-Done` | Feature implemented, ready for testing/integration |
| `Design-Change` | README.md or balance change that affects other agents |
| `Blocker` | Blocked on another agent's work |
| `Question` | Need information or clarification from another agent |
| `Answer` | Response to a previous question |
| `Review-Request` | Requesting code or spec review |
| `Decision` | Architecture or design decision that affects multiple agents |
| `Dependency` | Work that must be completed before another task can start |
| `Phase-Gate` | Phase completion or gate review communication |

## When to Write a Message

An agent **MUST** write a conversation message when:

1. **Adding or modifying shared types** (`shared/src/types.ts`, `protocol.ts`, `constants.ts`)
   → Tag: `API-Change`, Target: `@All`

2. **Completing a feature that another agent depends on**
   → Tag: `Implementation-Done`, Target: specific agent(s)

3. **Finding a bug in another agent's code**
   → Tag: `Bug-Report`, Target: owning agent

4. **Fixing a reported bug**
   → Tag: `Bug-Fix`, Target: reporting agent

5. **Writing a spec that's ready for implementation**
   → Tag: `Spec-Ready`, Target: implementing agent(s)

6. **Making a design change to README.md**
   → Tag: `Design-Change`, Target: `@All`

7. **Being blocked on another agent's work**
   → Tag: `Blocker`, Target: blocking agent + `@ProjectManager`

8. **Making an architecture decision that affects multiple systems**
   → Tag: `Decision`, Target: affected agents

## When to Read Conversations

An agent **MUST** read the current phase conversation log:

1. **Before starting any new task** — check for messages addressed to you
2. **Before modifying shared/ types** — check for recent API changes
3. **Before writing a phase report** (PM) — synthesize all agent communications
4. **Before reviewing a phase gate** (Super Agent) — assess communication quality

## Example Conversation

```markdown
# Phase 5 — Agent Conversations

### [2026-02-18 09:00] @BusinessAnalyst → @BackendDev | Spec-Ready

**Subject**: Authentication system specification complete

Spec written at `docs/specs/auth-system.md` covering:
- JWT token flow (login → token → WebSocket auth)
- Password hashing (bcrypt, 12 rounds)
- Session management (Redis, 24h TTL)
- Rate limiting (5 failed attempts → 15min lockout)

References: README.md §14 (Production requirements)

**Action Required**: Please implement per the spec

---

### [2026-02-18 11:30] @BackendDev → @FrontendDev | API-Change

**Subject**: New auth message types added to shared/protocol.ts

Added to `shared/src/protocol.ts`:
- `ClientMessageType.LOGIN` — `{ username: string, password: string }`
- `ClientMessageType.REGISTER` — `{ username: string, password: string }`
- `ServerMessageType.AUTH_SUCCESS` — `{ token: string, playerId: string }`
- `ServerMessageType.AUTH_ERROR` — `{ code: string, message: string }`

New types in `shared/src/types.ts`: `AuthCredentials`, `AuthResponse`

**Action Required**: Please implement LoginScene UI to send these messages

---

### [2026-02-18 14:00] @Tester → @BackendDev | Bug-Report

**Subject**: ELO calculation gives negative ratings

When a low-rated player (rating=100) loses to a high-rated player (rating=2000),
the K-factor formula produces a negative new rating for the loser.

Expected (per README.md §14): Rating should never go below 0
Actual: `calculateNewRating(100, 2000, false)` returns `-23`

File: `server/src/auth/EloSystem.ts`, line 45
Test case: see `tests/elo-edge-cases.test.ts`

**Action Required**: Please fix — clamp minimum rating to 0

---

### [2026-02-18 15:30] @BackendDev → @Tester | Bug-Fix

**Subject**: Fixed ELO negative rating bug

Added `Math.max(0, newRating)` clamp in `server/src/auth/EloSystem.ts:47`.
Also added minimum rating constant `MIN_RATING = 0` to `shared/src/constants.ts`.

**Action Required**: Please verify the fix passes your test case

---

### [2026-02-18 16:00] @FrontendDev → @BackendDev | Question

**Subject**: Auth token — where to store on client?

Should the JWT token be stored in:
a) `localStorage` (persists across tabs/refreshes)
b) In-memory variable (lost on refresh)
c) `sessionStorage` (per-tab, lost on close)

README.md doesn't specify. Leaning toward (a) for better UX.

**Action Required**: Please respond with preference

---

### [2026-02-18 16:15] @BackendDev → @FrontendDev | Answer

**Subject**: Re: Auth token storage

Use (a) `localStorage`. The reconnect system already expects persistent sessions.
Token TTL is 24h server-side so staleness is handled.

**Action Required**: None — proceed with localStorage

---
```

## Conversation File Lifecycle

1. **Phase start**: PM creates `docs/conversations/phase-N.md` with header
2. **During phase**: All agents append messages following the format
3. **Phase end**: PM references conversation log in phase report
4. **Phase review**: Super Agent reads conversation log to assess collaboration quality
5. **Archive**: Conversation files are never deleted — they serve as project history

## Rules

1. **Append-only** — NEVER edit or delete previous messages
2. **Always use the exact format** — timestamp, sender, target, tag, subject, content, action
3. **Be concise but complete** — include file paths, line numbers, and README references
4. **One message per topic** — don't combine unrelated communications
5. **Respond to messages addressed to you** — silence is not acceptable
6. **Tag `@ProjectManager` on blockers** — PM needs visibility on all blockers
7. **Tag `@All` for breaking changes** — shared types, protocol, or design changes
8. **Read before writing** — check if your question was already answered
