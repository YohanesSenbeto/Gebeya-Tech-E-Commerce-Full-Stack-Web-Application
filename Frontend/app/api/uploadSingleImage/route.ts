import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const { response } = await requireAdmin(request);
  if (response) return response;
  const form = await request.formData();
  const file = form.get("image") ?? form.get("file");
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!(file instanceof File) || !allowedTypes.includes(file.type) || file.size > 4_000_000) {
    return NextResponse.json({ error: "Upload a supported image up to 4 MB" }, { status: 400 });
  }
  const image = await prisma.image.create({
    data: {
      productId: String(form.get("productId") ?? "") || null,
      originalName: file.name,
      mimeType: file.type,
      data: Buffer.from(await file.arrayBuffer()).toString("base64"),
    },
  });
  return NextResponse.json({ id: image.id, url: `/api/images/${image.id}` }, { status: 201 });
}
