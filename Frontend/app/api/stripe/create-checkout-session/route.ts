import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { authenticatedUser } from "../../../../lib/auth";
import { prisma } from "../../../../lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const user = await authenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!process.env.STRIPE_KEY) {
    return NextResponse.json({ error: "Stripe is not configured" }, { status: 503 });
  }

  const body = await request.json();
  if (!Array.isArray(body.cartItems) || body.cartItems.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  const cart: Array<{ product_id: string; qty: number }> = [];
  for (const item of body.cartItems) {
    const productId = String(item.product_id ?? item.id ?? "");
    const quantity = Number(item.quantity);
    if (!/^[a-f\d]{24}$/i.test(productId) || !Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json({ error: "Invalid cart item" }, { status: 400 });
    }
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || product.stock < quantity) {
      return NextResponse.json({ error: "Product unavailable" }, { status: 409 });
    }
    lineItems.push({
      price_data: {
        currency: "usd",
        product_data: { name: product.product_name },
        unit_amount: Math.round(product.price * 100),
      },
      quantity,
    });
    cart.push({ product_id: product.id, qty: quantity });
  }

  const stripe = new Stripe(process.env.STRIPE_KEY);
  const session = await stripe.checkout.sessions.create({
    line_items: lineItems,
    mode: "payment",
    metadata: { userId: user.id, cart: JSON.stringify(cart) },
    success_url: `${process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin}/checkout-success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin}/cart`,
  });
  return NextResponse.json({ url: session.url });
}
