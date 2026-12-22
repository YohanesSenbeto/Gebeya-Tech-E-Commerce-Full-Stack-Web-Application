import { NextResponse } from "next/server";
import { prisma } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = await prisma.product.findMany({ orderBy: { created_at: "desc" } });
  return NextResponse.json(products.map((product) => ({
    ...product,
    product_id: product.id,
    category_id: product.category,
    imageLink: product.image_url,
  })));
}
