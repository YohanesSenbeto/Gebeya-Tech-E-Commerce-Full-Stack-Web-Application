import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth";
import { prisma } from "../../../../lib/db";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { response } = await requireAdmin(request);
  if (response) return response;
  const { id } = await context.params;
  await prisma.image.delete({ where: { id } });
  return NextResponse.json({ message: "Image deleted successfully" });
}
