import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/http/response";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });
    return ok(categories);
  } catch (error) {
    return handleApiError(error, "GET /api/categories");
  }
}
