import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim();
  const category = request.nextUrl.searchParams.get("category");
  const products = await prisma.product.findMany({
    where: {
      ...(query ? { product_name: { contains: query, mode: "insensitive" } } : {}),
      ...(category && category !== "all"
        ? { category: { contains: category, mode: "insensitive" as const } }
        : {}),
    },
    orderBy: { created_at: "desc" },
  });
  return NextResponse.json(products.map((product) => ({
    ...product,
    product_id: product.id,
    category_id: product.category,
  })));
}
