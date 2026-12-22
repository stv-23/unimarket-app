import { prisma } from "@/lib/prisma";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/http/errors";
import { formatCurrency } from "@/lib/utils/format";
import { emitConversationMessage } from "./chat-events";
import { notifyUserPushEvent } from "./push.service";
import type { Order } from "@/lib/types";

const ORDER_INCLUDE = {
  buyer: {
    select: {
      id: true,
      name: true,
      university: true,
      profilePicture: true,
    },
  },
  items: {
    include: {
      product: {
        select: {
          id: true,
          title: true,
          imageUrl: true,
          sellerId: true,
          category: true,
          seller: {
            select: {
              id: true,
              name: true,
              university: true,
              profilePicture: true,
            },
          },
        },
      },
    },
  },
} as const;

async function postOrderChatNotice(
  senderId: number,
  recipientId: number,
  content: string
): Promise<number | null> {
  try {
    let conversation = await prisma.conversation.findFirst({
      where: {
        AND: [
          { users: { some: { id: senderId } } },
          { users: { some: { id: recipientId } } },
        ],
      },
      select: { id: true },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          users: {
            connect: [{ id: senderId }, { id: recipientId }],
          },
        },
        select: { id: true },
      });
    }

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          content,
          conversationId: conversation.id,
          senderId,
        },
        include: {
          sender: {
            select: { id: true, name: true, profilePicture: true },
          },
        },
      }),
      prisma.conversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    emitConversationMessage(conversation.id, message);
    return conversation.id;
  } catch (err) {
    console.warn("Could not post order chat notice:", err);
    return null;
  }
}

/**
 * Atomically reserves/purchases a marketplace listing, marks it as sold,
 * and notifies the seller via in-app chat + Web Push notification.
 */
export async function createPurchaseOrder(buyerId: number, productId: number): Promise<Order> {
  const order = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundError("Producto no encontrado");
    }

    if (product.sellerId === buyerId) {
      throw new ValidationError("No puedes comprar o reservar tu propio producto");
    }

    if (product.isSold) {
      throw new ConflictError("Este producto ya fue vendido o reservado");
    }

    const updated = await tx.product.updateMany({
      where: { id: productId, isSold: false },
      data: { isSold: true },
    });

    if (updated.count !== 1) {
      throw new ConflictError("Este producto ya fue adquirido por otro usuario");
    }

    return tx.order.create({
      data: {
        buyerId,
        total: product.price,
        items: {
          create: {
            productId: product.id,
            quantity: 1,
            price: product.price,
          },
        },
      },
      include: ORDER_INCLUDE,
    });
  });

  const item = order.items[0];
  if (item) {
    const buyerName = order.buyer?.name || "Un estudiante";
    const priceText = formatCurrency(order.total);
    const noticeText = `🔔 [Reserva] ${buyerName} reservó tu producto "${item.product.title}" (${priceText}). Coordina aquí la entrega en el campus.`;

    const conversationId = await postOrderChatNotice(
      buyerId,
      item.product.sellerId,
      noticeText
    );

    notifyUserPushEvent(item.product.sellerId, {
      title: `Nueva reserva: ${item.product.title}`,
      body: `${buyerName} reservó tu producto por ${priceText}.`,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: {
        url: conversationId ? `/chat?id=${conversationId}` : `/market/${item.product.id}`,
        productId: item.product.id,
        ...(conversationId ? { conversationId } : {}),
      },
    }).catch(() => undefined);
  }

  return order;
}

/**
 * Cancels an existing reservation/order, releases the product back to available (`isSold: false`),
 * and notifies the counterparty via in-app chat + Web Push.
 */
export async function cancelPurchaseOrder(
  orderId: number,
  actorUserId: number
): Promise<{ releasedProductIds: number[] }> {
  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    include: ORDER_INCLUDE,
  });

  if (!existing) {
    throw new NotFoundError("Reserva no encontrada");
  }

  const firstItem = existing.items[0];
  const sellerId = firstItem?.product.sellerId;

  const isBuyer = existing.buyerId === actorUserId;
  const isSeller = sellerId === actorUserId;

  if (!isBuyer && !isSeller) {
    throw new ForbiddenError("No tienes permiso para cancelar esta reserva");
  }

  const productIds = existing.items.map((item) => item.productId);

  await prisma.$transaction(async (tx) => {
    if (productIds.length > 0) {
      await tx.product.updateMany({
        where: { id: { in: productIds } },
        data: { isSold: false },
      });
    }
    await tx.orderItem.deleteMany({ where: { orderId } });
    await tx.order.delete({ where: { id: orderId } });
  });

  if (firstItem && sellerId) {
    const recipientId = isBuyer ? sellerId : existing.buyerId;
    const actorName = isBuyer
      ? existing.buyer?.name || "El comprador"
      : firstItem.product.seller.name || "El vendedor";

    const noticeText = isBuyer
      ? `↩️ [Reserva cancelada] ${actorName} quitó la reserva de "${firstItem.product.title}". El producto vuelve a estar disponible.`
      : `↩️ [Reserva liberada] ${actorName} liberó la reserva de "${firstItem.product.title}".`;

    const conversationId = await postOrderChatNotice(actorUserId, recipientId, noticeText);

    notifyUserPushEvent(recipientId, {
      title: `Reserva cancelada: ${firstItem.product.title}`,
      body: isBuyer
        ? `${actorName} quitó su reserva. Tu producto volvió a estar disponible.`
        : `${actorName} liberó la reserva de este producto.`,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: {
        url: conversationId ? `/chat?id=${conversationId}` : `/market/${firstItem.productId}`,
        productId: firstItem.productId,
        ...(conversationId ? { conversationId } : {}),
      },
    }).catch(() => undefined);
  }

  return { releasedProductIds: productIds };
}

/**
 * Lists both purchases made by `userId` and sales of products owned by `userId`.
 */
export async function listUserOrders(
  userId: number
): Promise<{ purchases: Order[]; sales: Order[] }> {
  const [purchases, sales] = await Promise.all([
    prisma.order.findMany({
      where: { buyerId: userId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: {
        items: {
          some: {
            product: { sellerId: userId },
          },
        },
      },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return { purchases, sales };
}
