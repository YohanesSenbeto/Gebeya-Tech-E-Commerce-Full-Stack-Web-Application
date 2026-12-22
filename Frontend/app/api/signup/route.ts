import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { publicUser } from "../../../lib/auth";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const fullName = String(body.fullName ?? body.full_name ?? "").trim();
  const username = String(body.username ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!fullName || !username || !email || password.length < 8) {
    return NextResponse.json({ error: "Invalid registration details" }, { status: 400 });
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return NextResponse.json({ error: "This email is already registered" }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      full_name: fullName,
      username,
      email,
      password: await bcrypt.hash(password, 12),
      gender: body.gender ? String(body.gender) : null,
      phone: body.phone ? String(body.phone) : null,
      active_user: 1,
      user_role_id: 1,
      role_name: "customer",
    },
  });
  return NextResponse.json({ status: "true", data: publicUser(user) }, { status: 201 });
}
