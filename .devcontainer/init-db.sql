-- ─── Polymer Wars — Database Initialization ─────────────────────
-- Auto-executed on first PostgreSQL container start
-- Phase 5 tables (accounts, match history, ELO rankings)

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Players ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS players (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username    VARCHAR(32) UNIQUE NOT NULL,
    email       VARCHAR(255) UNIQUE,
    password    TEXT NOT NULL,
    elo         INTEGER NOT NULL DEFAULT 1000,
    wins        INTEGER NOT NULL DEFAULT 0,
    losses      INTEGER NOT NULL DEFAULT 0,
    draws       INTEGER NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Matches ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS matches (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id         VARCHAR(64) NOT NULL,
    map_seed        INTEGER NOT NULL,
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at        TIMESTAMPTZ,
    duration_secs   INTEGER,
    winner_id       UUID REFERENCES players(id),
    status          VARCHAR(16) NOT NULL DEFAULT 'in_progress'
                    CHECK (status IN ('in_progress', 'completed', 'abandoned'))
);

-- ─── Match Participants ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS match_participants (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id    UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    player_id   UUID NOT NULL REFERENCES players(id),
    team        INTEGER,
    faction     VARCHAR(32),
    elo_before  INTEGER NOT NULL,
    elo_after   INTEGER,
    result      VARCHAR(16) CHECK (result IN ('win', 'loss', 'draw', 'abandon')),
    UNIQUE(match_id, player_id)
);

-- ─── Indexes ─────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_players_elo ON players(elo DESC);
CREATE INDEX IF NOT EXISTS idx_players_username ON players(username);
CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status);
CREATE INDEX IF NOT EXISTS idx_matches_started ON matches(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_participants_player ON match_participants(player_id);
CREATE INDEX IF NOT EXISTS idx_participants_match ON match_participants(match_id);

-- ─── Seed dev data ───────────────────────────────────────────────
-- Test account for development (password: "polymer123")
INSERT INTO players (username, email, password, elo)
VALUES ('dev_player', 'dev@polymer.local', crypt('polymer123', gen_salt('bf')), 1000)
ON CONFLICT (username) DO NOTHING;
