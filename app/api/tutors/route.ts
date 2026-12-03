import { NextResponse } from "next/server";
import type { MeetupMode, TutorCard } from "@/lib/types";
import { requireVerifiedUser, toPublicProfile } from "@/lib/server/auth";
import { completedSessionCount, getDatabase } from "@/lib/server/db";
import { apiErrorResponse } from "@/lib/server/http";
import { formatCourseCode } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    const viewer = await requireVerifiedUser();
    const database = getDatabase();
    const url = new URL(request.url);
    const query = (url.searchParams.get("q") || "").trim().toLowerCase().slice(0, 80);
    const subject = formatCourseCode(url.searchParams.get("subject") || "");
    const mode = url.searchParams.get("mode") || "";

    const eligible = database.users.filter(
      (user) =>
        user.id !== viewer.id &&
        !user.isAdmin &&
        user.verificationStatus === "verified" &&
        (user.role === "tutor" || user.role === "both")
    );

    const allSubjects = Array.from(
      new Set(eligible.flatMap((user) => user.subjects))
    ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    const tutors: TutorCard[] = eligible
      .filter((user) => {
        if (subject && !user.subjects.includes(subject)) return false;
        if (mode && !user.meetupModes.includes(mode as MeetupMode)) return false;
        if (!query) return true;
        const haystack = [
          user.fullName,
          user.department,
          user.institution,
          user.bio,
          ...user.subjects
        ].join(" ").toLowerCase();
        return haystack.includes(query);
      })
      .map((user) => ({
        ...toPublicProfile(user),
        completedSessions: completedSessionCount(database, user.id)
      }))
      .sort((a, b) => {
        // Bayesian top-rated ranking first, then proven volume, availability,
        // completed sessions, and a stable alphabetical fallback.
        if (a.rankingScore !== b.rankingScore) return b.rankingScore - a.rankingScore;
        if (a.ratingCount !== b.ratingCount) return b.ratingCount - a.ratingCount;
        if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
        if (a.completedSessions !== b.completedSessions) {
          return b.completedSessions - a.completedSessions;
        }
        return a.fullName.localeCompare(b.fullName);
      });

    return NextResponse.json(
      { tutors, subjects: allSubjects },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
