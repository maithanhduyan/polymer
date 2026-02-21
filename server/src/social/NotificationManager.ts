// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Notification System
// ═══════════════════════════════════════════════════════════════
//
// Central notification hub. Collects notifications from all systems
// (social, season, achievements, matchmaking) and delivers them to
// connected players via WebSocket push.
// ═══════════════════════════════════════════════════════════════

import {
  NotificationType,
  type GameNotification,
} from "@polymer/shared";

// ── Constants ──

const MAX_NOTIFICATIONS_PER_USER = 200;
const NOTIFICATION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// ── Notification Manager ──

export class NotificationManager {
  // accountId → notifications (newest first)
  private notifications = new Map<string, GameNotification[]>();
  // accountId → push callback (only if ws connected)
  private pushCallbacks = new Map<string, (notification: GameNotification) => void>();

  private nextId = 1;

  constructor() {
    console.log("[Notifications] Notification manager initialized");
  }

  // ── Push / Deliver ──

  /** Register a push callback for a connected player */
  registerPushCallback(accountId: string, cb: (notification: GameNotification) => void): void {
    this.pushCallbacks.set(accountId, cb);
  }

  /** Unregister push callback when player disconnects */
  unregisterPushCallback(accountId: string): void {
    this.pushCallbacks.delete(accountId);
  }

  /** Create and deliver a notification */
  notify(
    accountId: string,
    type: NotificationType,
    title: string,
    message: string,
    actionUrl?: string,
  ): GameNotification {
    const notification: GameNotification = {
      id: `notif_${this.nextId++}`,
      type,
      title,
      message,
      createdAt: new Date().toISOString(),
      isRead: false,
      actionUrl,
    };

    this.storeNotification(accountId, notification);
    this.pushToPlayer(accountId, notification);
    return notification;
  }

  /** Deliver a pre-built notification (from other systems) */
  deliver(accountId: string, notification: GameNotification): void {
    this.storeNotification(accountId, notification);
    this.pushToPlayer(accountId, notification);
  }

  // ── Read / Query ──

  getNotifications(accountId: string, unreadOnly: boolean = false): GameNotification[] {
    const all = this.notifications.get(accountId) ?? [];

    // Prune expired
    const cutoff = Date.now() - NOTIFICATION_TTL_MS;
    const valid = all.filter(n => new Date(n.createdAt).getTime() > cutoff);

    if (valid.length !== all.length) {
      this.notifications.set(accountId, valid);
    }

    if (unreadOnly) {
      return valid.filter(n => !n.isRead);
    }
    return valid;
  }

  markRead(accountId: string, notificationId: string): boolean {
    const list = this.notifications.get(accountId);
    if (!list) return false;

    const notif = list.find(n => n.id === notificationId);
    if (!notif) return false;

    notif.isRead = true;
    return true;
  }

  markAllRead(accountId: string): number {
    const list = this.notifications.get(accountId);
    if (!list) return 0;

    let count = 0;
    for (const n of list) {
      if (!n.isRead) {
        n.isRead = true;
        count++;
      }
    }
    return count;
  }

  getUnreadCount(accountId: string): number {
    const list = this.notifications.get(accountId);
    if (!list) return 0;
    return list.filter(n => !n.isRead).length;
  }

  // ── Convenience methods for common notifications ──

  notifyFriendRequest(accountId: string, fromUsername: string): GameNotification {
    return this.notify(
      accountId,
      NotificationType.FRIEND_REQUEST,
      "Friend Request",
      `${fromUsername} wants to be your friend!`,
    );
  }

  notifyFriendAccepted(accountId: string, username: string): GameNotification {
    return this.notify(
      accountId,
      NotificationType.FRIEND_ACCEPTED,
      "Friend Accepted",
      `${username} accepted your friend request!`,
    );
  }

  notifyMatchInvite(accountId: string, fromUsername: string, roomId: string): GameNotification {
    return this.notify(
      accountId,
      NotificationType.MATCH_INVITE,
      "Match Invite",
      `${fromUsername} invited you to a match!`,
      `/join/${roomId}`,
    );
  }

  notifyAchievement(accountId: string, achievementName: string, xpReward: number): GameNotification {
    return this.notify(
      accountId,
      NotificationType.ACHIEVEMENT,
      "Achievement Unlocked!",
      `${achievementName} — +${xpReward} XP`,
    );
  }

  notifySeasonReward(accountId: string, level: number, rewardName: string): GameNotification {
    return this.notify(
      accountId,
      NotificationType.SEASON_REWARD,
      "Season Reward",
      `Level ${level}: ${rewardName}`,
    );
  }

  notifyMatchFound(accountId: string, gameMode: string): GameNotification {
    return this.notify(
      accountId,
      NotificationType.MATCH_FOUND,
      "Match Found!",
      `Your ${gameMode} match is starting!`,
    );
  }

  notifyEloChange(accountId: string, change: number, newElo: number): GameNotification {
    const direction = change >= 0 ? "+" : "";
    return this.notify(
      accountId,
      NotificationType.ELO_CHANGE,
      "Rating Update",
      `${direction}${change} ELO → ${newElo}`,
    );
  }

  notifyEvent(accountId: string, eventTitle: string, eventMessage: string): GameNotification {
    return this.notify(
      accountId,
      NotificationType.GAME_EVENT,
      eventTitle,
      eventMessage,
    );
  }

  notifySystem(accountId: string, message: string): GameNotification {
    return this.notify(
      accountId,
      NotificationType.SYSTEM,
      "System",
      message,
    );
  }

  // ── Internal ──

  private storeNotification(accountId: string, notification: GameNotification): void {
    if (!this.notifications.has(accountId)) {
      this.notifications.set(accountId, []);
    }
    const list = this.notifications.get(accountId)!;
    list.unshift(notification); // newest first
    if (list.length > MAX_NOTIFICATIONS_PER_USER) {
      list.length = MAX_NOTIFICATIONS_PER_USER; // trim old
    }
  }

  private pushToPlayer(accountId: string, notification: GameNotification): void {
    const cb = this.pushCallbacks.get(accountId);
    if (cb) {
      try { cb(notification); } catch (e) { /* swallow */ }
    }
  }

  // ── Stats ──

  getStats(): { totalStored: number; connectedPushUsers: number } {
    let total = 0;
    for (const list of this.notifications.values()) {
      total += list.length;
    }
    return {
      totalStored: total,
      connectedPushUsers: this.pushCallbacks.size,
    };
  }
}

// ── Singleton ──

let instance: NotificationManager | null = null;

export function getNotificationManager(): NotificationManager {
  if (!instance) instance = new NotificationManager();
  return instance;
}
