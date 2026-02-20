-- ═══════════════════════════════════════════════════════════════
-- Polymer Wars — PostgreSQL Database Schema
-- ═══════════════════════════════════════════════════════════════
-- Run: psql -d polymer_wars -f schema.sql
-- ═══════════════════════════════════════════════════════════════

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Accounts ──

CREATE TABLE IF NOT EXISTS accounts (
    id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    username    TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    elo         INTEGER NOT NULL DEFAULT 1000,
    games_played INTEGER NOT NULL DEFAULT 0,
    wins        INTEGER NOT NULL DEFAULT 0,
    losses      INTEGER NOT NULL DEFAULT 0,
    draws       INTEGER NOT NULL DEFAULT 0,
    total_kills INTEGER NOT NULL DEFAULT 0,
    total_deaths INTEGER NOT NULL DEFAULT 0,
    total_buildings_built INTEGER NOT NULL DEFAULT 0,
    total_buildings_destroyed INTEGER NOT NULL DEFAULT 0,
    total_resources_collected INTEGER NOT NULL DEFAULT 0,
    play_time_minutes INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_accounts_username ON accounts (LOWER(username));
CREATE INDEX IF NOT EXISTS idx_accounts_elo ON accounts (elo DESC);

-- ── Sessions (alternatively stored in Redis) ──

CREATE TABLE IF NOT EXISTS sessions (
    token       TEXT PRIMARY KEY,
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_account ON sessions (account_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions (expires_at);

-- ── Matches ──

CREATE TABLE IF NOT EXISTS matches (
    id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    game_mode   TEXT NOT NULL,
    started_at  TIMESTAMPTZ NOT NULL,
    ended_at    TIMESTAMPTZ NOT NULL,
    duration_seconds INTEGER NOT NULL,
    winner_id   TEXT REFERENCES accounts(id),
    winner_team_id INTEGER
);

CREATE INDEX IF NOT EXISTS idx_matches_started ON matches (started_at DESC);

-- ── Match Players ──

CREATE TABLE IF NOT EXISTS match_players (
    match_id    TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    team_id     INTEGER,
    placement   INTEGER NOT NULL DEFAULT 0,
    kills       INTEGER NOT NULL DEFAULT 0,
    deaths      INTEGER NOT NULL DEFAULT 0,
    buildings_built INTEGER NOT NULL DEFAULT 0,
    buildings_destroyed INTEGER NOT NULL DEFAULT 0,
    resources_collected INTEGER NOT NULL DEFAULT 0,
    elo_change  INTEGER NOT NULL DEFAULT 0,
    elo_before  INTEGER NOT NULL DEFAULT 1000,
    elo_after   INTEGER NOT NULL DEFAULT 1000,
    PRIMARY KEY (match_id, account_id)
);

CREATE INDEX IF NOT EXISTS idx_match_players_account ON match_players (account_id);

-- ── Cleanup expired sessions (run periodically) ──

-- DELETE FROM sessions WHERE expires_at < NOW();
