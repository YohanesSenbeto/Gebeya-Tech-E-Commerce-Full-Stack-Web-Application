import { NextRequest, NextResponse } from "next/server";
import { publicUser, requireAdmin } from "../../../lib/auth";
import { prisma } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { response } = await requireAdmin(request);
  if (response) return response;
  const users = await prisma.user.findMany({ orderBy: { created_at: "desc" } });
  return NextResponse.json({ status: "success", data: users.map(publicUser) });
}
