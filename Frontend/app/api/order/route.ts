import { NextRequest, NextResponse } from "next/server";
import type { Product } from "@prisma/client";
import { authenticatedUser } from "../../../lib/auth";
import { prisma } from "../../../lib/db";

export async function POST(request: NextRequest) {
  const user = await authenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const items = body.order_items;
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Order items are required" }, { status: 400 });
  }

  const products: Array<{ product: Product; quantity: number }> = [];
  for (const item of items) {
    const id = String(item.product_id ?? item.id ?? "");
    const quantity = Number(item.quantity);
    if (!/^[a-f\d]{24}$/i.test(id) || !Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json({ error: "Invalid order item" }, { status: 400 });
    }
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product || product.stock < quantity) {
      return NextResponse.json({ error: "Product unavailable" }, { status: 409 });
    }
    products.push({ product, quantity });
  }

  const total = products.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const order = await prisma.$transaction(async (transaction) => {
    for (const item of products) {
      const result = await transaction.product.updateMany({
        where: { id: item.product.id, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (result.count !== 1) throw new Error("Product stock changed during checkout");
    }
    return transaction.order.create({
      data: {
        idempotencyKey: `manual:${crypto.randomUUID()}`,
        userId: user.id,
        total_amount: total,
        status: "pending",
        order_items: products.map(({ product, quantity }) => ({
          product_id: product.id,
          quantity,
          price: product.price,
        })),
      },
    });
  });
  return NextResponse.json({ status: "success", order }, { status: 201 });
}
