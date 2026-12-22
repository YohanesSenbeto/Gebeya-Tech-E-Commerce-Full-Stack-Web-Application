import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const { response } = await requireAdmin(request);
  if (response) return response;
  const form = await request.formData();
  const files = form.getAll("images").filter((file): file is File => file instanceof File);
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (files.length === 0 || files.length > 10 ||
      files.some((file) => !allowedTypes.includes(file.type) || file.size > 4_000_000)) {
    return NextResponse.json({ error: "Upload 1 to 10 images, each up to 4 MB" }, { status: 400 });
  }
  const images = await Promise.all(files.map(async (file) => prisma.image.create({
    data: {
      productId: String(form.get("productId") ?? "") || null,
      originalName: file.name,
      mimeType: file.type,
      data: Buffer.from(await file.arrayBuffer()).toString("base64"),
    },
  })));
  return NextResponse.json(images.map((image) => ({
    id: image.id,
    url: `/api/images/${image.id}`,
  })), { status: 201 });
}
