import { NextResponse } from "next/server";
import { getCurrentUser, toOwnProfile } from "@/lib/server/auth";
import { apiErrorResponse } from "@/lib/server/http";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return NextResponse.json(
      { user: user ? toOwnProfile(user) : null },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
