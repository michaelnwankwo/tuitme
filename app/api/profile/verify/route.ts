import { NextResponse } from "next/server";
import { requireUser, toOwnProfile } from "@/lib/server/auth";
import { getDatabase, persistDatabase } from "@/lib/server/db";
import { apiErrorResponse } from "@/lib/server/http";
import { isDemoMatric } from "@/lib/utils";

export async function POST() {
  try {
    const sessionUser = await requireUser();
    const database = getDatabase();
    const user = database.users.find((candidate) => candidate.id === sessionUser.id);
    if (!user) throw new Error("User record missing");

    if (user.verificationStatus !== "verified") {
      const now = new Date().toISOString();
      user.verificationStatus = "verified";
      user.verifiedAt = now;
      user.updatedAt = now;
      persistDatabase(database);
    }

    return NextResponse.json({
      user: toOwnProfile(user),
      method: isDemoMatric(user.matricNo) ? "demo-id" : "local-self-verification"
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
