import { requireAuth } from "@/lib/auth/session";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { created, handleApiError, ok } from "@/lib/http/response";
import { ValidationError } from "@/lib/http/errors";
import { createProductSchema, productQuerySchema } from "@/lib/validation/product.schema";
import { uploadProductImage } from "@/lib/services/media.service";
import { createProduct, listProducts } from "@/lib/services/product.service";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const parsed = productQuerySchema.safeParse({
      categoryId: searchParams.get("categoryId") || undefined,
      sellerId: searchParams.get("sellerId") || undefined,
      search: searchParams.get("search") || undefined,
      status: searchParams.get("status") || "all",
      page: searchParams.get("page") || 1,
      limit: searchParams.get("limit") || 12,
      sort: searchParams.get("sort") || "newest",
    });

    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message || "Parámetros de búsqueda inválidos");
    }

    const result = await listProducts(parsed.data);
    return ok(result);
  } catch (error) {
    return handleApiError(error, "GET /api/products");
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "products:create",
        maxRequests: 15,
        windowMs: 15 * 60 * 1000,
      },
      String(session.userId)
    );
    const formData = await req.formData();

    const parsed = createProductSchema.safeParse({
      title: formData.get("title"),
      description: formData.get("description"),
      price: Number(formData.get("price")),
      categoryId: Number(formData.get("categoryId")),
    });

    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message || "Datos del producto inválidos");
    }

    const imageEntry = formData.get("image");
    const imageFile = imageEntry instanceof File ? imageEntry : null;
    const imageUrl = await uploadProductImage(imageFile);

    const product = await createProduct({
      ...parsed.data,
      imageUrl,
      sellerId: session.userId,
    });

    return created(product);
  } catch (error) {
    return handleApiError(error, "POST /api/products");
  }
}
