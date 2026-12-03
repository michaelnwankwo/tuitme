import { NextResponse } from "next/server";
import { setSessionCookie, toOwnProfile } from "@/lib/server/auth";
import { getDatabase } from "@/lib/server/db";
import { apiErrorResponse, assert, readJson } from "@/lib/server/http";
import { verifyPassword } from "@/lib/server/password";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    assert(email && password, "Enter your email and password.");

    const database = getDatabase();
    const user = database.users.find((candidate) => candidate.email.toLowerCase() === email);
    assert(user && verifyPassword(password, user.passwordHash), "Email or password is incorrect.", 401);

    await setSessionCookie(user.id);
    return NextResponse.json({ user: toOwnProfile(user) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
