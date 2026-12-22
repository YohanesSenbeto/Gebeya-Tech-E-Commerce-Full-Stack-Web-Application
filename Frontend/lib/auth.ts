import jwt, { JwtPayload } from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./db";

type TokenUser = {
  user_id?: string;
};

export async function authenticatedUser(request: NextRequest) {
  const token =
    request.headers.get("x-access-token") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !process.env.JWT_SECRET) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as JwtPayload & {
      user?: { data?: TokenUser } | TokenUser;
    };
    const tokenUser = decoded.user;
    const user =
      tokenUser && "data" in tokenUser
        ? tokenUser.data
        : (tokenUser as TokenUser | undefined);
    if (!user?.user_id) return null;
    return await prisma.user.findUnique({ where: { id: user.user_id } });
  } catch {
    return null;
  }
}

export async function requireAdmin(request: NextRequest) {
  const user = await authenticatedUser(request);
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (user.user_role_id !== 2) {
    return {
      user: null,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { user, response: null };
}

export function publicUser(user: {
  id: string;
  full_name: string;
  username: string;
  email: string;
  gender: string | null;
  phone: string | null;
  active_user: number;
  user_role_id: number;
  role_name: string;
  created_at: Date;
}) {
  return {
    user_id: user.id,
    full_name: user.full_name,
    fullName: user.full_name,
    username: user.username,
    email: user.email,
    gender: user.gender,
    phone: user.phone,
    active_user: user.active_user,
    user_role_id: user.user_role_id,
    role_name: user.role_name,
    created_at: user.created_at,
  };
}
