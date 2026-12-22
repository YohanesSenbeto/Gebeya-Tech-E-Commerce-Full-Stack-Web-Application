import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/db";

export async function POST(request: NextRequest) {
  const { response } = await requireAdmin(request);
  if (response) return response;
  const body = await request.json();
  const name = String(body.name ?? body.product_name ?? "").trim();
  const price = Number(body.price);
  const inventory = Number(body.inventory ?? body.stock);
  const imageLink = String(body.imageLink ?? body.image_url ?? "").trim();
  if (!name || !Number.isFinite(price) || price < 0 ||
      !Number.isInteger(inventory) || inventory < 0 || !imageLink) {
    return NextResponse.json({ error: "Invalid product details" }, { status: 400 });
  }
  const product = await prisma.product.create({
    data: {
      product_name: name,
      description: String(body.description ?? ""),
      category: String(body.category ?? ""),
      image_url: imageLink,
      price,
      stock: inventory,
      status: String(body.status ?? "active"),
      tags: Array.isArray(body.tags) ? body.tags.join(",") : String(body.tags ?? ""),
    },
  });
  return NextResponse.json({ ...product, product_id: product.id }, { status: 201 });
}
