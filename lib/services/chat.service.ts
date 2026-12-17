import { prisma } from "@/lib/prisma";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/http/errors";
import { emitConversationMessage } from "./chat-events";
import { notifyUsersOfNewMessage } from "./push.service";

const CHAT_USER_SELECT = {
  id: true,
  name: true,
  profilePicture: true,
  university: true,
} as const;

export async function listUserConversations(userId: number) {
  return prisma.conversation.findMany({
    where: {
      users: { some: { id: userId } },
    },
    include: {
      users: { select: CHAT_USER_SELECT },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getOrCreateConversation(userId: number, otherUserId: number) {
  if (userId === otherUserId) {
    throw new ValidationError("No puedes iniciar un chat contigo mismo");
  }

  const otherUser = await prisma.user.findUnique({
    where: { id: otherUserId },
    select: { id: true },
  });
  if (!otherUser) {
    throw new NotFoundError("El usuario destinatario no existe");
  }

  const existing = await prisma.conversation.findFirst({
    where: {
      AND: [
        { users: { some: { id: userId } } },
        { users: { some: { id: otherUserId } } },
      ],
    },
    include: {
      users: { select: CHAT_USER_SELECT },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (existing) {
    return existing;
  }

  return prisma.conversation.create({
    data: {
      users: {
        connect: [{ id: userId }, { id: otherUserId }],
      },
    },
    include: {
      users: { select: CHAT_USER_SELECT },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

async function assertConversationParticipant(conversationId: number, userId: number) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      users: { select: CHAT_USER_SELECT },
    },
  });

  if (!conversation) {
    throw new NotFoundError("Conversación no encontrada");
  }

  const isParticipant = conversation.users.some((u) => u.id === userId);
  if (!isParticipant) {
    throw new ForbiddenError("No tienes acceso a esta conversación");
  }

  return conversation;
}

export async function verifyConversationAccess(conversationId: number, userId: number) {
  return assertConversationParticipant(conversationId, userId);
}

export async function getConversationMessages(conversationId: number, userId: number) {
  await assertConversationParticipant(conversationId, userId);

  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    include: {
      sender: {
        select: { id: true, name: true, profilePicture: true },
      },
    },
  });
}

export async function sendMessageToConversation(
  conversationId: number,
  senderId: number,
  content: string
) {
  const conversation = await assertConversationParticipant(conversationId, senderId);

  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: {
        content,
        conversationId,
        senderId,
      },
      include: {
        sender: {
          select: { id: true, name: true, profilePicture: true },
        },
      },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    }),
  ]);

  const recipientIds = conversation.users
    .filter((u) => u.id !== senderId)
    .map((u) => u.id);

  emitConversationMessage(conversationId, message);

  // Fire-and-forget notification delivery without failing the message send
  notifyUsersOfNewMessage(recipientIds, message.sender.name, content, conversationId).catch(
    (err) => console.error("Push notification dispatch failed:", err)
  );

  return message;
}

export async function markConversationAsRead(conversationId: number, userId: number): Promise<void> {
  await assertConversationParticipant(conversationId, userId);

  await prisma.message.updateMany({
    where: {
      conversationId,
      senderId: { not: userId },
      read: false,
    },
    data: { read: true },
  });
}

export async function getUnreadMessageCount(userId: number): Promise<number> {
  return prisma.message.count({
    where: {
      read: false,
      senderId: { not: userId },
      conversation: {
        users: {
          some: { id: userId },
        },
      },
    },
  });
}
