import { NextRequest, NextResponse } from "next/server";
import { getUsers, saveUsers } from "@/lib/data";
import { verifyPassword, signToken, hashPassword, isPasswordHashCurrent } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }

    const users = await getUsers();

    const user = users.find((u) => u.email === email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    if (!isPasswordHashCurrent(user.passwordHash)) {
      user.passwordHash = await hashPassword(password);
      await saveUsers(users);
    }

    const token = await signToken({ id: user.id, name: user.name, role: user.role });

    const res = NextResponse.json({ success: true, user: { id: user.id, name: user.name, role: user.role } });
    res.cookies.set("session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
