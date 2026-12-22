import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!process.env.STRIPE_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Stripe webhook is not configured" }, { status: 503 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature" }, { status: 400 });
  }

  const stripe = new Stripe(process.env.STRIPE_KEY);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  if (
    event.type !== "checkout.session.completed" &&
    event.type !== "checkout.session.async_payment_succeeded"
  ) {
    return NextResponse.json({ received: true });
  }
  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") return NextResponse.json({ received: true });
  if (!session.metadata?.userId || !session.metadata.cart) {
    return NextResponse.json({ error: "Checkout session is incomplete" }, { status: 400 });
  }
  const metadata = session.metadata;
  const idempotencyKey = `stripe:${session.id}`;
  if (await prisma.order.findUnique({ where: { idempotencyKey } })) {
    return NextResponse.json({ received: true });
  }

  const products = JSON.parse(metadata.cart) as Array<{
    product_id: string;
    qty: number;
  }>;
  await prisma.$transaction(async (transaction) => {
    for (const item of products) {
      const result = await transaction.product.updateMany({
        where: { id: item.product_id, stock: { gte: item.qty } },
        data: { stock: { decrement: item.qty } },
      });
      if (result.count !== 1) throw new Error("Insufficient stock when processing payment");
    }
    await transaction.order.create({
      data: {
        idempotencyKey,
        userId: metadata.userId,
        customerId: typeof session.customer === "string" ? session.customer : null,
        paymentIntentId:
          typeof session.payment_intent === "string" ? session.payment_intent : null,
        products,
        subtotal: session.amount_subtotal,
        total: session.amount_total,
        shipping: {
          name: session.customer_details?.name ?? null,
          address: session.customer_details?.address
            ? {
                city: session.customer_details.address.city,
                country: session.customer_details.address.country,
                line1: session.customer_details.address.line1,
                line2: session.customer_details.address.line2,
                postal_code: session.customer_details.address.postal_code,
                state: session.customer_details.address.state,
              }
            : null,
        },
        payment_status: session.payment_status,
        status: "processing",
      },
    });
  });
  return NextResponse.json({ received: true });
}
