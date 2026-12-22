import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { publicUser } from "../../../lib/auth";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return NextResponse.json(
      { status: "fail", message: "Invalid email or password" },
      { status: 401 },
    );
  }

  if (!process.env.JWT_SECRET) {
    return NextResponse.json({ error: "JWT_SECRET is not configured" }, { status: 500 });
  }

  const data = publicUser(user);
  const token = jwt.sign(
    { user: { status: "success", data } },
    process.env.JWT_SECRET,
    { expiresIn: "24h" },
  );
  return NextResponse.json({
    status: "success",
    message: "user logged in successfully",
    data: { user_token: token, user: { status: "success", data } },
  });
}
