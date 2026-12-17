import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "@/lib/http/errors";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    product: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
    order: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    orderItem: {
      deleteMany: vi.fn(),
    },
    conversation: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    message: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    category: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/services/push.service", () => ({
  notifyUsersOfNewMessage: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/services/media.service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/services/media.service")>();
  return {
    ...actual,
    deleteCloudinaryImageByUrl: vi.fn().mockResolvedValue(undefined),
  };
});

describe("Domain Services Authorization & Integrity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prevents non-owners from updating or deleting products", async () => {
    const { updateProduct, deleteProduct } = await import("@/lib/services/product.service");

    mockPrisma.product.findUnique.mockResolvedValue({
      id: 10,
      sellerId: 1,
      imageUrl: "https://res.cloudinary.com/demo/image/upload/p.jpg",
    });

    await expect(updateProduct(10, 99, { title: "Hack" })).rejects.toThrow(ForbiddenError);
    await expect(deleteProduct(10, 99)).rejects.toThrow(ForbiddenError);
  });

  it("blocks self-purchase and race conditions in createPurchaseOrder", async () => {
    const { createPurchaseOrder } = await import("@/lib/services/order.service");

    mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => unknown) =>
      cb(mockPrisma)
    );

    // Self-purchase
    mockPrisma.product.findUnique.mockResolvedValueOnce({
      id: 5,
      sellerId: 2,
      price: 25,
      isSold: false,
    });
    await expect(createPurchaseOrder(2, 5)).rejects.toThrow(ValidationError);

    // Already sold
    mockPrisma.product.findUnique.mockResolvedValueOnce({
      id: 5,
      sellerId: 2,
      price: 25,
      isSold: true,
    });
    await expect(createPurchaseOrder(3, 5)).rejects.toThrow(ConflictError);

    // Optimistic concurrency failure (count = 0)
    mockPrisma.product.findUnique.mockResolvedValueOnce({
      id: 5,
      sellerId: 2,
      price: 25,
      isSold: false,
    });
    mockPrisma.product.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(createPurchaseOrder(3, 5)).rejects.toThrow(ConflictError);

    // Happy path
    mockPrisma.product.findUnique.mockResolvedValueOnce({
      id: 5,
      sellerId: 2,
      price: 25,
      isSold: false,
    });
    mockPrisma.product.updateMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.order.create.mockResolvedValueOnce({ id: 101, buyerId: 3, total: 25, items: [] });

    const order = await createPurchaseOrder(3, 5);
    expect(order.id).toBe(101);
  });

  it("blocks unauthorized users from reading or sending chat messages (anti-IDOR)", async () => {
    const { getConversationMessages, sendMessageToConversation } = await import(
      "@/lib/services/chat.service"
    );

    mockPrisma.conversation.findUnique.mockResolvedValue({
      id: 50,
      users: [{ id: 1, name: "Ana" }, { id: 2, name: "Luis" }],
    });

    await expect(getConversationMessages(50, 999)).rejects.toThrow(ForbiddenError);
    await expect(sendMessageToConversation(50, 999, "Hola")).rejects.toThrow(ForbiddenError);
  });

  it("provides deterministic local AI support fallback answers in Spanish", async () => {
    const { generateLocalSupportReply } = await import("@/lib/services/support.service");

    expect(generateLocalSupportReply("¿Cómo publico un producto?")).toContain("/market/create");
    expect(generateLocalSupportReply("Consejos de seguridad en el campus")).toContain("zonas públicas");
    expect(generateLocalSupportReply("¿Cómo contacto al vendedor?")).toContain("/chat");
  });
});
