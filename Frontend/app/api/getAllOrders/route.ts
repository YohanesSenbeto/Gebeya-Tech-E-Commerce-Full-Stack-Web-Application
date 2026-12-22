import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { response } = await requireAdmin(request);
  if (response) return response;
  const orders = await prisma.order.findMany({ orderBy: { created_at: "desc" } });
  return NextResponse.json({ status: "success", orders });
}
