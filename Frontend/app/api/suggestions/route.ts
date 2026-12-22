import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";
  if (!query) return NextResponse.json([]);
  const products = await prisma.product.findMany({
    where: { product_name: { contains: query, mode: "insensitive" } },
    select: { product_name: true },
    take: 10,
  });
  return NextResponse.json(products.map((product) => product.product_name));
}
