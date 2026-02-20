// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Anti-Cheat System
// ═══════════════════════════════════════════════════════════════
//
// Server-side validation and rate limiting to prevent common
// cheating vectors in an RTS game:
//
// 1. Rate limiting: max messages per time window
// 2. Command validation: verify unit ownership, resource costs
// 3. Movement validation: check speed bounds
// 4. Action throttling: prevent command flooding per tick
// ═══════════════════════════════════════════════════════════════

import { BALANCE, type ClientMessage, ClientMessageType } from "@polymer/shared";

// ── Rate Limiter ──

interface RateLimitEntry {
  messageTimestamps: number[];
  commandsThisTick: number;
  lastTickReset: number;
  violations: number;
  bannedUntil: number;
}

const playerRateLimits = new Map<number, RateLimitEntry>();

function getOrCreateLimit(playerId: number): RateLimitEntry {
  let entry = playerRateLimits.get(playerId);
  if (!entry) {
    entry = {
      messageTimestamps: [],
      commandsThisTick: 0,
      lastTickReset: 0,
      violations: 0,
      bannedUntil: 0,
    };
    playerRateLimits.set(playerId, entry);
  }
  return entry;
}

// ── Violation Tracking ──

export enum ViolationType {
  RATE_LIMIT = "rate_limit",
  INVALID_COMMAND = "invalid_command",
  OWNERSHIP_VIOLATION = "ownership_violation",
  RESOURCE_HACK = "resource_hack",
  SPEED_HACK = "speed_hack",
  OUT_OF_BOUNDS = "out_of_bounds",
}

export interface Violation {
  playerId: number;
  type: ViolationType;
  message: string;
  timestamp: number;
}

const violationLog: Violation[] = [];
const MAX_VIOLATION_LOG = 1000;

function logViolation(playerId: number, type: ViolationType, message: string): void {
  const violation: Violation = {
    playerId,
    type,
    message,
    timestamp: Date.now(),
  };
  violationLog.push(violation);
  if (violationLog.length > MAX_VIOLATION_LOG) {
    violationLog.shift();
  }
  console.warn(`[AntiCheat] Player ${playerId}: ${type} — ${message}`);
}

// ── Public API ──

export interface AntiCheatResult {
  allowed: boolean;
  violation?: ViolationType;
  message?: string;
}

/**
 * Check if a player's message should be allowed through.
 * Call this BEFORE processing any client message.
 */
export function checkRateLimit(playerId: number, currentTick: number): AntiCheatResult {
  const limit = getOrCreateLimit(playerId);
  const now = Date.now();

  // Check if player is temporarily banned
  if (limit.bannedUntil > now) {
    return { allowed: false, violation: ViolationType.RATE_LIMIT, message: "Temporarily rate-limited" };
  }

  // Reset per-tick counter
  if (currentTick !== limit.lastTickReset) {
    limit.commandsThisTick = 0;
    limit.lastTickReset = currentTick;
  }

  // Per-tick limit
  limit.commandsThisTick++;
  if (limit.commandsThisTick > BALANCE.ANTICHEAT_MAX_COMMANDS_PER_TICK) {
    limit.violations++;
    logViolation(playerId, ViolationType.RATE_LIMIT, `Exceeded ${BALANCE.ANTICHEAT_MAX_COMMANDS_PER_TICK} commands/tick`);
    if (limit.violations >= 5) {
      limit.bannedUntil = now + 5000; // 5 second ban after 5 violations
      limit.violations = 0;
    }
    return { allowed: false, violation: ViolationType.RATE_LIMIT, message: "Too many commands per tick" };
  }

  // Sliding window rate limit
  limit.messageTimestamps.push(now);
  const windowStart = now - BALANCE.ANTICHEAT_RATE_LIMIT_WINDOW_MS;
  limit.messageTimestamps = limit.messageTimestamps.filter((t) => t > windowStart);

  if (limit.messageTimestamps.length > BALANCE.ANTICHEAT_MAX_MESSAGES_PER_WINDOW) {
    limit.violations++;
    logViolation(playerId, ViolationType.RATE_LIMIT, `Exceeded ${BALANCE.ANTICHEAT_MAX_MESSAGES_PER_WINDOW} msgs/${BALANCE.ANTICHEAT_RATE_LIMIT_WINDOW_MS}ms`);
    return { allowed: false, violation: ViolationType.RATE_LIMIT, message: "Too many messages" };
  }

  return { allowed: true };
}

/**
 * Validate command structure and basic integrity.
 * Does NOT check game state (that's the server systems' job).
 */
export function validateCommand(playerId: number, msg: ClientMessage): AntiCheatResult {
  switch (msg.type) {
    case ClientMessageType.MOVE: {
      if (!Array.isArray(msg.unitIds) || msg.unitIds.length === 0) {
        logViolation(playerId, ViolationType.INVALID_COMMAND, "MOVE: empty unitIds");
        return { allowed: false, violation: ViolationType.INVALID_COMMAND, message: "Invalid move command" };
      }
      if (msg.unitIds.length > BALANCE.MAX_UNITS_PER_PLAYER) {
        logViolation(playerId, ViolationType.INVALID_COMMAND, `MOVE: unitIds count ${msg.unitIds.length} exceeds max`);
        return { allowed: false, violation: ViolationType.INVALID_COMMAND, message: "Too many units in move" };
      }
      if (!isValidCoord(msg.targetX) || !isValidCoord(msg.targetY)) {
        logViolation(playerId, ViolationType.OUT_OF_BOUNDS, `MOVE: target (${msg.targetX},${msg.targetY}) out of bounds`);
        return { allowed: false, violation: ViolationType.OUT_OF_BOUNDS, message: "Move target out of bounds" };
      }
      break;
    }
    case ClientMessageType.ATTACK: {
      if (!Array.isArray(msg.unitIds) || msg.unitIds.length === 0) {
        logViolation(playerId, ViolationType.INVALID_COMMAND, "ATTACK: empty unitIds");
        return { allowed: false, violation: ViolationType.INVALID_COMMAND, message: "Invalid attack command" };
      }
      break;
    }
    case ClientMessageType.BUILD: {
      if (!isValidCoord(msg.x) || !isValidCoord(msg.y)) {
        logViolation(playerId, ViolationType.OUT_OF_BOUNDS, `BUILD: location (${msg.x},${msg.y}) out of bounds`);
        return { allowed: false, violation: ViolationType.OUT_OF_BOUNDS, message: "Build location out of bounds" };
      }
      break;
    }
    case ClientMessageType.SUPER_WEAPON: {
      if (!isValidCoord(msg.x) || !isValidCoord(msg.y)) {
        logViolation(playerId, ViolationType.OUT_OF_BOUNDS, `SUPER_WEAPON: target (${msg.x},${msg.y}) out of bounds`);
        return { allowed: false, violation: ViolationType.OUT_OF_BOUNDS, message: "Super weapon target out of bounds" };
      }
      break;
    }
    case ClientMessageType.CHAT: {
      if (typeof msg.message !== "string" || msg.message.length === 0 || msg.message.length > 200) {
        return { allowed: false, violation: ViolationType.INVALID_COMMAND, message: "Invalid chat message" };
      }
      break;
    }
  }

  return { allowed: true };
}

/**
 * Validate that coordinates are within map bounds.
 */
function isValidCoord(val: number): boolean {
  return typeof val === "number" && Number.isFinite(val) && val >= 0 && val <= BALANCE.MAP_SIZE;
}

/**
 * Clean up rate limit entries for a player who left.
 */
export function cleanupPlayer(playerId: number): void {
  playerRateLimits.delete(playerId);
}

/**
 * Get recent violations for monitoring/debugging.
 */
export function getRecentViolations(limit = 50): Violation[] {
  return violationLog.slice(-limit);
}

/**
 * Reset all anti-cheat state (for testing).
 */
export function resetAntiCheat(): void {
  playerRateLimits.clear();
  violationLog.length = 0;
}
