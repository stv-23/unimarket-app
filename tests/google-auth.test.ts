import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { UnauthorizedError, ValidationError } from "@/lib/http/errors";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    passwordResetToken: {
      deleteMany: vi.fn(),
    },
    pushSubscription: { deleteMany: vi.fn() },
    conversation: { findMany: vi.fn(), deleteMany: vi.fn() },
    message: { deleteMany: vi.fn() },
    product: { findMany: vi.fn(), deleteMany: vi.fn() },
    order: { findMany: vi.fn(), deleteMany: vi.fn() },
    orderItem: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/services/media.service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/services/media.service")>();
  return {
    ...actual,
    deleteCloudinaryImageByUrl: vi.fn().mockResolvedValue(undefined),
  };
});

describe("Google OAuth helpers", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = "super-test-jwt-secret-with-plenty-of-entropy-123456";
    process.env.JWT_EXPIRES_IN = "3600";
    process.env.NEXT_PUBLIC_APP_URL = "https://unimarket-app-281.netlify.app";
  });

  it("builds the Google authorization URL with required OAuth parameters", async () => {
    const { buildGoogleAuthUrl, buildGoogleRedirectUri } = await import("@/lib/auth/google");

    const url = new URL(
      buildGoogleAuthUrl({
        state: "abc123",
        redirectUri: "https://example.test/api/auth/google/callback",
        clientId: "client-id.apps.googleusercontent.com",
      })
    );

    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("client_id")).toBe("client-id.apps.googleusercontent.com");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://example.test/api/auth/google/callback"
    );
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("scope")).toBe("openid email profile");
    expect(url.searchParams.get("state")).toBe("abc123");
    expect(url.searchParams.get("prompt")).toBe("select_account");

    expect(buildGoogleRedirectUri()).toMatch(/\/api\/auth\/google\/callback$/);
  });

  it("sanitizes post-login redirects to internal paths only", async () => {
    const { sanitizeRedirectPath } = await import("@/lib/auth/google");

    expect(sanitizeRedirectPath("/profile")).toBe("/profile");
    expect(sanitizeRedirectPath("/market/12?tab=info")).toBe("/market/12?tab=info");
    expect(sanitizeRedirectPath(null)).toBe("/market");
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/market");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/market");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/market");
    expect(sanitizeRedirectPath("/api/auth/logout")).toBe("/market");
    expect(sanitizeRedirectPath("/market\nSet-Cookie: x=1")).toBe("/market");
  });
});

describe("Google account authentication service", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = "super-test-jwt-secret-with-plenty-of-entropy-123456";
    process.env.JWT_EXPIRES_IN = "3600";
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a passwordless account on first Google sign-in and hides secrets", async () => {
    const { loginWithGoogleAccount } = await import("@/lib/services/auth.service");

    mockPrisma.user.findUnique
      .mockResolvedValueOnce(null) // by googleId
      .mockResolvedValueOnce(null); // by email
    mockPrisma.user.create.mockResolvedValueOnce({
      id: 5,
      name: "Ana",
      email: "ana@gmail.com",
      password: null,
      googleId: "google-sub-1",
      termsAcceptedAt: new Date(),
      cookiePolicyAcceptedAt: new Date(),
    });

    const result = await loginWithGoogleAccount({
      googleId: "google-sub-1",
      email: "Ana@Gmail.com",
      name: "Ana",
    });

    expect(mockPrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "ana@gmail.com",
          googleId: "google-sub-1",
          name: "Ana",
        }),
      })
    );
    expect(result.user).toMatchObject({ id: 5, email: "ana@gmail.com", hasPassword: false });
    expect(result.user).not.toHaveProperty("password");
    expect(result.user).not.toHaveProperty("googleId");
    expect(typeof result.token).toBe("string");
  });

  it("links an existing local account matched by verified email", async () => {
    const { loginWithGoogleAccount } = await import("@/lib/services/auth.service");

    mockPrisma.user.findUnique
      .mockResolvedValueOnce(null) // by googleId
      .mockResolvedValueOnce({ id: 9, email: "luis@uni.edu", password: "hash", googleId: null });
    mockPrisma.user.update.mockResolvedValueOnce({
      id: 9,
      email: "luis@uni.edu",
      password: "hash",
      googleId: "google-sub-2",
    });

    const result = await loginWithGoogleAccount({ googleId: "google-sub-2", email: "luis@uni.edu" });

    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: 9 },
      data: { googleId: "google-sub-2" },
    });
    expect(result.user.hasPassword).toBe(true);
    expect(result.user).not.toHaveProperty("password");
    expect(result.user).not.toHaveProperty("googleId");
  });

  it("rejects incomplete Google profiles", async () => {
    const { loginWithGoogleAccount } = await import("@/lib/services/auth.service");
    await expect(
      loginWithGoogleAccount({ googleId: "", email: "ana@gmail.com" })
    ).rejects.toThrow(ValidationError);
  });

  it("blocks password login for Google-only accounts with a helpful message", async () => {
    const { authenticateUser } = await import("@/lib/services/auth.service");

    mockPrisma.user.findUnique.mockResolvedValue({
      id: 5,
      email: "ana@gmail.com",
      password: null,
      googleId: "google-sub-1",
    });

    await expect(authenticateUser("ana@gmail.com", "Campus2026!")).rejects.toThrow(
      UnauthorizedError
    );
    await expect(authenticateUser("ana@gmail.com", "Campus2026!")).rejects.toThrow(/Google/);
  });

  it("deletes passwordless accounts without requiring a password confirmation", async () => {
    const { deleteUserAccount } = await import("@/lib/services/auth.service");

    mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => unknown) =>
      cb(mockPrisma)
    );
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 5,
      email: "ana@gmail.com",
      password: null,
      profilePicture: null,
    });
    mockPrisma.pushSubscription.deleteMany.mockResolvedValue({ count: 0 });
    mockPrisma.conversation.findMany.mockResolvedValue([]);
    mockPrisma.message.deleteMany.mockResolvedValue({ count: 0 });
    mockPrisma.product.findMany.mockResolvedValue([]);
    mockPrisma.order.findMany.mockResolvedValue([]);
    mockPrisma.product.deleteMany.mockResolvedValue({ count: 0 });
    mockPrisma.passwordResetToken.deleteMany.mockResolvedValue({ count: 0 });
    mockPrisma.user.delete.mockResolvedValue({ id: 5 });

    await expect(deleteUserAccount(5, "")).resolves.toBeUndefined();
    expect(mockPrisma.user.delete).toHaveBeenCalledWith({ where: { id: 5 } });
  });
});
