import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/server/auth";
import { apiErrorResponse } from "@/lib/server/http";

export async function POST() {
  try {
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
