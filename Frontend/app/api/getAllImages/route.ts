import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { response } = await requireAdmin(request);
  if (response) return response;
  const images = await prisma.image.findMany({ orderBy: { created_at: "desc" } });
  return NextResponse.json(images.map(({ id, productId, originalName, created_at }) => ({
    id,
    productId,
    originalName,
    created_at,
    url: `/api/images/${id}`,
  })));
}
