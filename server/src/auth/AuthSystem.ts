// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Authentication System
// ═══════════════════════════════════════════════════════════════

import { BALANCE } from "@polymer/shared";
import type { PlayerAccount } from "@polymer/shared";
import { getDatabase } from "../db/Database.js";

// ── Password Hashing ──
// Uses Bun's built-in Bun.password API (Argon2id by default)

async function hashPassword(password: string): Promise<string> {
  return Bun.password.hash(password, { algorithm: "argon2id", memoryCost: 19456, timeCost: 2 });
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return Bun.password.verify(password, hash);
}

// ── Validation ──

export interface AuthError {
  code: "INVALID_USERNAME" | "INVALID_PASSWORD" | "USERNAME_TAKEN" | "INVALID_CREDENTIALS" | "SESSION_EXPIRED" | "INTERNAL_ERROR";
  message: string;
}

function validateUsername(username: string): AuthError | null {
  if (username.length < BALANCE.AUTH_USERNAME_MIN_LENGTH) {
    return { code: "INVALID_USERNAME", message: `Username must be at least ${BALANCE.AUTH_USERNAME_MIN_LENGTH} characters` };
  }
  if (username.length > BALANCE.AUTH_USERNAME_MAX_LENGTH) {
    return { code: "INVALID_USERNAME", message: `Username must be at most ${BALANCE.AUTH_USERNAME_MAX_LENGTH} characters` };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    return { code: "INVALID_USERNAME", message: "Username can only contain letters, numbers, underscores, and hyphens" };
  }
  return null;
}

function validatePassword(password: string): AuthError | null {
  if (password.length < BALANCE.AUTH_PASSWORD_MIN_LENGTH) {
    return { code: "INVALID_PASSWORD", message: `Password must be at least ${BALANCE.AUTH_PASSWORD_MIN_LENGTH} characters` };
  }
  return null;
}

// ── Auth Operations ──

export type AuthResult<T> = { success: true; data: T } | { success: false; error: AuthError };

export async function registerAccount(
  username: string,
  password: string,
  displayName: string,
): Promise<AuthResult<{ account: PlayerAccount; token: string }>> {
  const usernameErr = validateUsername(username);
  if (usernameErr) return { success: false, error: usernameErr };

  const passwordErr = validatePassword(password);
  if (passwordErr) return { success: false, error: passwordErr };

  const trimmedDisplay = displayName.trim() || username;
  const db = getDatabase();

  // Check if username exists
  const existing = await db.getAccountByUsername(username);
  if (existing) {
    return { success: false, error: { code: "USERNAME_TAKEN", message: "Username is already taken" } };
  }

  const passwordHash = await hashPassword(password);
  const account = await db.createAccount(username, trimmedDisplay, passwordHash);
  if (!account) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to create account" } };
  }

  const token = await db.createSession(account.id);
  console.log(`[Auth] Account created: ${username} (${account.id})`);
  return { success: true, data: { account, token } };
}

export async function loginAccount(
  username: string,
  password: string,
): Promise<AuthResult<{ account: PlayerAccount; token: string }>> {
  const db = getDatabase();
  const acc = await db.getAccountByUsername(username);
  if (!acc) {
    return { success: false, error: { code: "INVALID_CREDENTIALS", message: "Invalid username or password" } };
  }

  const valid = await verifyPassword(password, acc.passwordHash);
  if (!valid) {
    return { success: false, error: { code: "INVALID_CREDENTIALS", message: "Invalid username or password" } };
  }

  await db.updateLastLogin(acc.id);
  const token = await db.createSession(acc.id);

  console.log(`[Auth] Login: ${username} (${acc.id})`);
  return {
    success: true,
    data: {
      account: {
        id: acc.id,
        username: acc.username,
        displayName: acc.displayName,
        createdAt: acc.createdAt,
        lastLoginAt: acc.lastLoginAt,
      },
      token,
    },
  };
}

export async function validateSession(token: string): Promise<AuthResult<{ accountId: string; account: PlayerAccount }>> {
  const db = getDatabase();
  const accountId = await db.validateSession(token);
  if (!accountId) {
    return { success: false, error: { code: "SESSION_EXPIRED", message: "Session expired or invalid" } };
  }

  const acc = await db.getAccountById(accountId);
  if (!acc) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: "Account not found" } };
  }

  return {
    success: true,
    data: {
      accountId,
      account: {
        id: acc.id,
        username: acc.username,
        displayName: acc.displayName,
        createdAt: acc.createdAt,
        lastLoginAt: acc.lastLoginAt,
      },
    },
  };
}

export async function logout(token: string): Promise<void> {
  const db = getDatabase();
  await db.destroySession(token);
}
