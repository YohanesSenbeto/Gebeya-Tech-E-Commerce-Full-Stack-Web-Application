import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/db";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const image = await prisma.image.findUnique({ where: { id } });
  if (!image) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(Buffer.from(image.data, "base64"), {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
