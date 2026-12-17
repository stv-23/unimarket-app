import webpush from "web-push";
import { env } from "@/lib/config/env";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/http/errors";

let vapidConfigured = false;

function ensureVapidConfigured(): boolean {
  if (vapidConfigured) return true;
  const vapid = env.vapid;
  if (!vapid.isConfigured) {
    return false;
  }
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  vapidConfigured = true;
  return true;
}

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: {
    url?: string;
    conversationId?: number;
    [key: string]: unknown;
  };
}

export function getPublicVapidKey(): string {
  const { publicKey, isConfigured } = env.vapid;
  if (!isConfigured) {
    throw new AppError("Las notificaciones push no están configuradas", 503, "SERVICE_UNAVAILABLE");
  }
  return publicKey;
}

export async function subscribeUserToPush(
  userId: number,
  subscription: PushSubscriptionData
): Promise<{ status: "created" | "updated" }> {
  const existing = await prisma.pushSubscription.findUnique({
    where: { endpoint: subscription.endpoint },
  });

  if (existing) {
    await prisma.pushSubscription.update({
      where: { endpoint: subscription.endpoint },
      data: {
        userId,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
    });
    return { status: "updated" };
  }

  await prisma.pushSubscription.create({
    data: {
      userId,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
  });

  return { status: "created" };
}

export async function unsubscribeUserFromPush(userId: number, endpoint: string): Promise<void> {
  await prisma.pushSubscription.deleteMany({
    where: { userId, endpoint },
  });
}

/**
 * Sends a push notification to a single subscription.
 * Returns `false` if the subscription is expired/gone (404/410) and should be pruned.
 */
export async function sendPushNotification(
  subscription: PushSubscriptionData,
  payload: NotificationPayload
): Promise<boolean> {
  if (!ensureVapidConfigured()) {
    return true;
  }

  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return true;
  } catch (error) {
    if (error && typeof error === "object" && "statusCode" in error) {
      const statusCode = (error as { statusCode: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        return false;
      }
    }
    console.error("Error sending push notification:", error);
    return true;
  }
}

export async function notifyUsersOfNewMessage(
  recipientUserIds: number[],
  senderName: string,
  content: string,
  conversationId: number
): Promise<void> {
  if (recipientUserIds.length === 0 || !ensureVapidConfigured()) return;

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId: { in: recipientUserIds } },
  });

  const truncatedBody = content.length > 100 ? `${content.slice(0, 100)}...` : content;

  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      const stillValid = await sendPushNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        {
          title: `Nuevo mensaje de ${senderName}`,
          body: truncatedBody,
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          data: {
            url: `/chat?id=${conversationId}`,
            conversationId,
          },
        }
      );

      if (!stillValid) {
        await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => undefined);
      }
    })
  );
}

export async function notifyUserPushEvent(
  recipientUserId: number,
  payload: NotificationPayload
): Promise<void> {
  if (!ensureVapidConfigured()) return;

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId: recipientUserId },
  });

  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      const stillValid = await sendPushNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        payload
      );

      if (!stillValid) {
        await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => undefined);
      }
    })
  );
}
