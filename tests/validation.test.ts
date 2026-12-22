import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/validation/auth.schema";
import { createProductSchema, updateProductSchema } from "@/lib/validation/product.schema";
import { updateProfileSchema } from "@/lib/validation/user.schema";
import { createOrderSchema, createReportSchema } from "@/lib/validation/order.schema";
import { sendMessageSchema } from "@/lib/validation/chat.schema";

describe("Zod validation schemas", () => {
  it("enforces strong password and legal acceptance on registration", () => {
    const weak = registerSchema.safeParse({
      name: "Ana",
      email: "ana@uni.edu",
      password: "short",
      termsAccepted: true,
      cookiePolicyAccepted: true,
    });
    expect(weak.success).toBe(false);

    const missingUppercase = registerSchema.safeParse({
      name: "Ana",
      email: "ana@uni.edu",
      password: "password1!",
      termsAccepted: true,
      cookiePolicyAccepted: true,
    });
    expect(missingUppercase.success).toBe(false);

    const missingLowercase = registerSchema.safeParse({
      name: "Ana",
      email: "ana@uni.edu",
      password: "PASSWORD1!",
      termsAccepted: true,
      cookiePolicyAccepted: true,
    });
    expect(missingLowercase.success).toBe(false);

    const missingNumber = registerSchema.safeParse({
      name: "Ana",
      email: "ana@uni.edu",
      password: "Password!",
      termsAccepted: true,
      cookiePolicyAccepted: true,
    });
    expect(missingNumber.success).toBe(false);

    const missingSpecial = registerSchema.safeParse({
      name: "Ana",
      email: "ana@uni.edu",
      password: "Password1",
      termsAccepted: true,
      cookiePolicyAccepted: true,
    });
    expect(missingSpecial.success).toBe(false);

    const valid = registerSchema.safeParse({
      name: "Ana García",
      email: "ANA@UNI.EDU",
      password: "Password1!",
      termsAccepted: true,
      cookiePolicyAccepted: true,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("ana@uni.edu");
    }
  });

  it("rejects negative prices and empty product updates", () => {
    const negative = createProductSchema.safeParse({
      title: "Calculadora",
      description: "Calculadora científica casi nueva",
      price: -10,
      categoryId: 1,
    });
    expect(negative.success).toBe(false);

    const emptyPatch = updateProductSchema.safeParse({});
    expect(emptyPatch.success).toBe(false);
  });

  it("restricts profilePicture URLs to Cloudinary HTTPS", () => {
    const unsafe = updateProfileSchema.safeParse({
      name: "Carlos",
      profilePicture: "https://evil.example.com/xss.png",
    });
    expect(unsafe.success).toBe(false);

    const valid = updateProfileSchema.safeParse({
      name: "Carlos",
      profilePicture: "https://res.cloudinary.com/demo/image/upload/v1/avatar.jpg",
    });
    expect(valid.success).toBe(true);
  });

  it("validates orders, reports, and chat messages", () => {
    expect(createOrderSchema.safeParse({ productId: 5 }).success).toBe(true);
    expect(createOrderSchema.safeParse({ productId: -1 }).success).toBe(false);

    expect(
      createReportSchema.safeParse({
        productId: 5,
        reason: "spam",
        details: "Publicación duplicada repetidamente en el catálogo.",
      }).success
    ).toBe(true);

    expect(sendMessageSchema.safeParse({ content: "   " }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ content: "Hola, ¿sigue disponible?" }).success).toBe(true);
  });
});
