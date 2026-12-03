import { NextResponse } from "next/server";
import { setSessionCookie, toOwnProfile } from "@/lib/server/auth";
import { getDatabase } from "@/lib/server/db";
import { apiErrorResponse, assert } from "@/lib/server/http";

export async function POST() {
  try {
    const database = getDatabase();
    const user = database.users.find(
      (candidate) => candidate.email === "demo@tuitme.app"
    );
    assert(user, "The demo account is unavailable. Please register a new account.", 404);
    await setSessionCookie(user.id);
    return NextResponse.json({ user: toOwnProfile(user) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
