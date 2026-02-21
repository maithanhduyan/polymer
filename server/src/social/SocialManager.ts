// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Social & Friends System
// ═══════════════════════════════════════════════════════════════
//
// Friend list, direct messaging, online status tracking,
// match invites. Designed for >1M users with efficient lookups.
// ═══════════════════════════════════════════════════════════════

import {
  FriendStatus,
  PlayerOnlineStatus,
  type DirectMessage,
  type FriendEntry,
  type FriendRequest,
  type GameNotification,
  NotificationType,
} from "@polymer/shared";
import { getRankTier } from "../db/Database.js";

// ── Constants ──

const MAX_FRIENDS = 200;
const MAX_DM_HISTORY = 100; // per conversation
// const MAX_PENDING_REQUESTS = 50;
const DM_RATE_LIMIT_MS = 500; // min time between DMs

// ── Types ──

interface FriendRelation {
  accountId: string;
  friendAccountId: string;
  status: FriendStatus;
  addedAt: string;
}

interface StoredDM {
  id: string;
  fromAccountId: string;
  fromUsername: string;
  toAccountId: string;
  message: string;
  sentAt: string;
  isRead: boolean;
}

// ── Social Manager ──

export class SocialManager {
  // accountId → Map<friendAccountId, relation>
  private friendships = new Map<string, Map<string, FriendRelation>>();
  // accountId → online status
  private onlineStatus = new Map<string, PlayerOnlineStatus>();
  // username_lower → accountId (for friend lookups by name)
  private usernameIndex = new Map<string, string>();
  // accountId → username (reverse)
  private accountNames = new Map<string, { username: string; displayName: string; elo: number }>();
  // conversationKey → DM[]
  private dmHistory = new Map<string, StoredDM[]>();
  // accountId → last DM timestamp (rate limiting)
  private lastDmTime = new Map<string, number>();
  // accountId → room ID (if in game)
  private playerRooms = new Map<string, string>();

  private nextDmId = 1;

  // ── Status tracking callbacks ──
  private onStatusChange: ((accountId: string, status: PlayerOnlineStatus) => void) | null = null;
  private onNotification: ((accountId: string, notification: GameNotification) => void) | null = null;

  constructor() {
    console.log("[Social] Social manager initialized");
  }

  setCallbacks(
    onStatusChange: (accountId: string, status: PlayerOnlineStatus) => void,
    onNotification: (accountId: string, notification: GameNotification) => void,
  ): void {
    this.onStatusChange = onStatusChange;
    this.onNotification = onNotification;
  }

  // ── User registration (called when user logs in/registers) ──

  registerUser(accountId: string, username: string, displayName: string, elo: number): void {
    this.usernameIndex.set(username.toLowerCase(), accountId);
    this.accountNames.set(accountId, { username, displayName, elo });
  }

  // ── Online status ──

  setOnline(accountId: string): void {
    this.setStatus(accountId, PlayerOnlineStatus.ONLINE);
  }

  setOffline(accountId: string): void {
    this.setStatus(accountId, PlayerOnlineStatus.OFFLINE);
    this.playerRooms.delete(accountId);
  }

  setInGame(accountId: string, roomId: string): void {
    this.playerRooms.set(accountId, roomId);
    this.setStatus(accountId, PlayerOnlineStatus.IN_GAME);
  }

  setInQueue(accountId: string): void {
    this.setStatus(accountId, PlayerOnlineStatus.IN_QUEUE);
  }

  private setStatus(accountId: string, status: PlayerOnlineStatus): void {
    const prev = this.onlineStatus.get(accountId);
    if (prev === status) return;

    this.onlineStatus.set(accountId, status);

    // Notify all friends of the status change
    const friends = this.friendships.get(accountId);
    if (friends && this.onStatusChange) {
      for (const [friendId, rel] of friends) {
        if (rel.status === FriendStatus.ACCEPTED) {
          this.onStatusChange(friendId, status);
        }
      }
    }
  }

  // ── Friend Operations ──

  sendFriendRequest(fromAccountId: string, targetUsername: string): { success: boolean; error?: string; request?: FriendRequest } {
    const targetId = this.usernameIndex.get(targetUsername.toLowerCase());
    if (!targetId) return { success: false, error: "Player not found" };
    if (targetId === fromAccountId) return { success: false, error: "Cannot add yourself" };

    // Check limits
    const fromFriends = this.getFriendMap(fromAccountId);
    if (fromFriends.size >= MAX_FRIENDS) return { success: false, error: "Friend list full" };

    // Check existing relation
    const existing = fromFriends.get(targetId);
    if (existing) {
      if (existing.status === FriendStatus.ACCEPTED) return { success: false, error: "Already friends" };
      if (existing.status === FriendStatus.BLOCKED) return { success: false, error: "Player is blocked" };
      if (existing.status === FriendStatus.PENDING) return { success: false, error: "Request already sent" };
    }

    // Check if target has blocked us
    const targetFriends = this.getFriendMap(targetId);
    const targetRelation = targetFriends.get(fromAccountId);
    if (targetRelation?.status === FriendStatus.BLOCKED) {
      return { success: false, error: "Cannot send request" };
    }

    // Check if target already sent us a request → auto-accept
    if (targetRelation?.status === FriendStatus.PENDING) {
      return this.acceptFriendRequest(fromAccountId, targetId);
    }

    const now = new Date().toISOString();

    // Add pending outgoing
    fromFriends.set(targetId, {
      accountId: fromAccountId,
      friendAccountId: targetId,
      status: FriendStatus.PENDING,
      addedAt: now,
    });

    // Add pending incoming
    targetFriends.set(fromAccountId, {
      accountId: targetId,
      friendAccountId: fromAccountId,
      status: FriendStatus.PENDING,
      addedAt: now,
    });

    const fromInfo = this.accountNames.get(fromAccountId);
    const request: FriendRequest = {
      fromAccountId,
      fromUsername: fromInfo?.username ?? "Unknown",
      toAccountId: targetId,
      sentAt: now,
    };

    // Notify target
    if (this.onNotification) {
      this.onNotification(targetId, {
        id: `notif_fr_${Date.now()}`,
        type: NotificationType.FRIEND_REQUEST,
        title: "Friend Request",
        message: `${fromInfo?.username ?? "Someone"} wants to be your friend!`,
        createdAt: now,
        isRead: false,
      });
    }

    return { success: true, request };
  }

  acceptFriendRequest(accountId: string, fromAccountId: string): { success: boolean; error?: string; request?: FriendRequest } {
    const myFriends = this.getFriendMap(accountId);
    const theirFriends = this.getFriendMap(fromAccountId);

    const relation = myFriends.get(fromAccountId);
    if (!relation || relation.status !== FriendStatus.PENDING) {
      return { success: false, error: "No pending request from this player" };
    }

    const now = new Date().toISOString();

    // Accept both sides
    relation.status = FriendStatus.ACCEPTED;
    relation.addedAt = now;

    const theirRelation = theirFriends.get(accountId);
    if (theirRelation) {
      theirRelation.status = FriendStatus.ACCEPTED;
      theirRelation.addedAt = now;
    }

    // Notify the requester
    const myInfo = this.accountNames.get(accountId);
    if (this.onNotification) {
      this.onNotification(fromAccountId, {
        id: `notif_fa_${Date.now()}`,
        type: NotificationType.FRIEND_ACCEPTED,
        title: "Friend Accepted",
        message: `${myInfo?.username ?? "Someone"} accepted your friend request!`,
        createdAt: now,
        isRead: false,
      });
    }

    return { success: true };
  }

  removeFriend(accountId: string, targetAccountId: string): boolean {
    const myFriends = this.getFriendMap(accountId);
    const theirFriends = this.getFriendMap(targetAccountId);
    myFriends.delete(targetAccountId);
    theirFriends.delete(accountId);
    return true;
  }

  blockPlayer(accountId: string, targetAccountId: string): boolean {
    const myFriends = this.getFriendMap(accountId);
    const now = new Date().toISOString();
    myFriends.set(targetAccountId, {
      accountId,
      friendAccountId: targetAccountId,
      status: FriendStatus.BLOCKED,
      addedAt: now,
    });
    // Also remove from their list
    const theirFriends = this.getFriendMap(targetAccountId);
    theirFriends.delete(accountId);
    return true;
  }

  getFriendList(accountId: string): { friends: FriendEntry[]; pendingRequests: FriendRequest[] } {
    const friendMap = this.getFriendMap(accountId);
    const friends: FriendEntry[] = [];
    const pendingRequests: FriendRequest[] = [];

    for (const [friendId, rel] of friendMap) {
      const info = this.accountNames.get(friendId);
      if (!info) continue;

      if (rel.status === FriendStatus.ACCEPTED) {
        friends.push({
          accountId: friendId,
          username: info.username,
          displayName: info.displayName,
          status: FriendStatus.ACCEPTED,
          onlineStatus: this.onlineStatus.get(friendId) ?? PlayerOnlineStatus.OFFLINE,
          elo: info.elo,
          tier: getRankTier(info.elo),
          currentRoomId: this.playerRooms.get(friendId),
          addedAt: rel.addedAt,
        });
      } else if (rel.status === FriendStatus.PENDING) {
        // Only show incoming requests (where we are the target)
        if (rel.accountId === accountId) {
          pendingRequests.push({
            fromAccountId: friendId,
            fromUsername: info.username,
            toAccountId: accountId,
            sentAt: rel.addedAt,
          });
        }
      }
    }

    // Sort friends: online first, then by username
    friends.sort((a, b) => {
      const statusOrder = { [PlayerOnlineStatus.IN_GAME]: 0, [PlayerOnlineStatus.IN_QUEUE]: 1, [PlayerOnlineStatus.ONLINE]: 2, [PlayerOnlineStatus.OFFLINE]: 3 };
      const aOrder = statusOrder[a.onlineStatus] ?? 4;
      const bOrder = statusOrder[b.onlineStatus] ?? 4;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return a.username.localeCompare(b.username);
    });

    return { friends, pendingRequests };
  }

  // ── Direct Messages ──

  sendDM(fromAccountId: string, toAccountId: string, message: string): { success: boolean; dm?: DirectMessage; error?: string } {
    // Rate limit
    const now = Date.now();
    const lastTime = this.lastDmTime.get(fromAccountId) ?? 0;
    if (now - lastTime < DM_RATE_LIMIT_MS) {
      return { success: false, error: "Sending too fast" };
    }
    this.lastDmTime.set(fromAccountId, now);

    // Check friendship
    const myFriends = this.getFriendMap(fromAccountId);
    const relation = myFriends.get(toAccountId);
    if (!relation || relation.status !== FriendStatus.ACCEPTED) {
      return { success: false, error: "You can only message friends" };
    }

    // Validate message
    const trimmed = message.trim().slice(0, 500); // max 500 chars
    if (trimmed.length === 0) return { success: false, error: "Empty message" };

    const fromInfo = this.accountNames.get(fromAccountId);
    const dm: StoredDM = {
      id: `dm_${this.nextDmId++}`,
      fromAccountId,
      fromUsername: fromInfo?.username ?? "Unknown",
      toAccountId,
      message: trimmed,
      sentAt: new Date().toISOString(),
      isRead: false,
    };

    // Store
    const key = this.conversationKey(fromAccountId, toAccountId);
    if (!this.dmHistory.has(key)) this.dmHistory.set(key, []);
    const history = this.dmHistory.get(key)!;
    history.push(dm);
    if (history.length > MAX_DM_HISTORY) history.shift();

    return { success: true, dm };
  }

  getDMHistory(accountId: string, withAccountId: string, page: number = 0, pageSize: number = 20): { messages: DirectMessage[]; total: number } {
    const key = this.conversationKey(accountId, withAccountId);
    const history = this.dmHistory.get(key) ?? [];

    const start = Math.max(0, history.length - (page + 1) * pageSize);
    const end = Math.max(0, history.length - page * pageSize);
    const messages = history.slice(start, end).reverse(); // newest first

    return { messages, total: history.length };
  }

  // ── Match Invites ──

  sendMatchInvite(fromAccountId: string, targetAccountId: string, roomId: string): boolean {
    const myFriends = this.getFriendMap(fromAccountId);
    const relation = myFriends.get(targetAccountId);
    if (!relation || relation.status !== FriendStatus.ACCEPTED) return false;

    const fromInfo = this.accountNames.get(fromAccountId);
    if (this.onNotification) {
      this.onNotification(targetAccountId, {
        id: `notif_inv_${Date.now()}`,
        type: NotificationType.MATCH_INVITE,
        title: "Match Invite",
        message: `${fromInfo?.username ?? "Someone"} invited you to a match!`,
        createdAt: new Date().toISOString(),
        isRead: false,
        actionUrl: `/join/${roomId}`,
      });
    }
    return true;
  }

  // ── Helpers ──

  private getFriendMap(accountId: string): Map<string, FriendRelation> {
    if (!this.friendships.has(accountId)) {
      this.friendships.set(accountId, new Map());
    }
    return this.friendships.get(accountId)!;
  }

  private conversationKey(a: string, b: string): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }

  // ── Stats ──

  getStats(): { totalUsers: number; onlineUsers: number; inGameUsers: number } {
    let online = 0;
    let inGame = 0;
    for (const status of this.onlineStatus.values()) {
      if (status !== PlayerOnlineStatus.OFFLINE) online++;
      if (status === PlayerOnlineStatus.IN_GAME) inGame++;
    }
    return {
      totalUsers: this.accountNames.size,
      onlineUsers: online,
      inGameUsers: inGame,
    };
  }
}

// ── Singleton ──

let instance: SocialManager | null = null;

export function getSocialManager(): SocialManager {
  if (!instance) {
    instance = new SocialManager();
  }
  return instance;
}
