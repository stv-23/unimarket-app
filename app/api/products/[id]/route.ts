import { requireAuth } from "@/lib/auth/session";
import { parseJsonBody, parsePositiveIntId } from "@/lib/http/request";
import { handleApiError, ok } from "@/lib/http/response";
import { updateProductSchema } from "@/lib/validation/product.schema";
import { deleteProduct, getProductById, updateProduct } from "@/lib/services/product.service";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const productId = parsePositiveIntId(id, "ID de producto");
    const product = await getProductById(productId);
    return ok(product);
  } catch (error) {
    return handleApiError(error, "GET /api/products/[id]");
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const productId = parsePositiveIntId(id, "ID de producto");
    const body = await parseJsonBody(req, updateProductSchema);

    const updated = await updateProduct(productId, session.userId, body);
    return ok(updated);
  } catch (error) {
    return handleApiError(error, "PATCH /api/products/[id]");
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const productId = parsePositiveIntId(id, "ID de producto");

    await deleteProduct(productId, session.userId);
    return ok({ success: true, message: "Producto eliminado" });
  } catch (error) {
    return handleApiError(error, "DELETE /api/products/[id]");
  }
}
