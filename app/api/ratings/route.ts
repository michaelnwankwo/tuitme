import { NextResponse } from "next/server";
import type {
  RatingSummary,
  SessionRating,
  SessionRatingView
} from "@/lib/types";
import { requireVerifiedUser, toPublicProfile } from "@/lib/server/auth";
import {
  findUserById,
  getDatabase,
  newId,
  persistDatabase,
  recomputeTutorRating,
  type Database
} from "@/lib/server/db";
import { apiErrorResponse, assert, readJson } from "@/lib/server/http";
import { MAX_RATING_NOTE } from "@/lib/utils";

const RECENT_FEEDBACK_LIMIT = 8;

function ratingSummary(user: {
  avgRating: number;
  ratingCount: number;
  rankingScore: number;
}): RatingSummary {
  return {
    avgRating: user.avgRating,
    ratingCount: user.ratingCount,
    rankingScore: user.rankingScore
  };
}

function recentFeedback(database: Database, tutorId: string): SessionRatingView[] {
  return database.ratings
    .filter((rating) => rating.tutorId === tutorId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, RECENT_FEEDBACK_LIMIT)
    .map((rating) => {
      const reviewer = findUserById(database, rating.reviewerId);
      const match = database.requests.find((request) => request.id === rating.requestId);
      if (!reviewer) return null;
      return {
        ...rating,
        reviewer: toPublicProfile(reviewer),
        courseCode: match?.courseCode || ""
      };
    })
    .filter((rating): rating is SessionRatingView => rating !== null);
}

export async function GET(request: Request) {
  try {
    const viewer = await requireVerifiedUser();
    const database = getDatabase();
    const url = new URL(request.url);
    const requestedTutorId = (url.searchParams.get("tutorId") || "").trim();
    const tutorId = requestedTutorId || viewer.id;
    const tutor = findUserById(database, tutorId);
    assert(tutor, "Tutor profile not found.", 404);

    return NextResponse.json(
      {
        summary: ratingSummary(tutor),
        ratings: recentFeedback(database, tutor.id)
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const reviewer = await requireVerifiedUser();
    const body = await readJson(request);
    const requestId = typeof body.requestId === "string" ? body.requestId : "";
    const stars = typeof body.stars === "number" ? body.stars : Number.NaN;
    const rawNote = typeof body.note === "string" ? body.note : "";
    const note = rawNote.trim().slice(0, MAX_RATING_NOTE);

    assert(requestId, "Choose a completed session to rate.");
    assert(
      Number.isInteger(stars) && stars >= 1 && stars <= 5,
      "Choose a rating between 1 and 5 stars."
    );

    const database = getDatabase();
    const match = database.requests.find((candidate) => candidate.id === requestId);
    assert(match, "Session request not found.", 404);
    assert(
      match.requesterId === reviewer.id,
      "Only the student who requested this session can rate it.",
      403
    );
    assert(
      match.status === "completed",
      "You can rate a session once it has been marked completed.",
      409
    );

    const duplicate = database.ratings.some(
      (rating) => rating.requestId === match.id && rating.reviewerId === reviewer.id
    );
    assert(!duplicate, "You have already rated this session.", 409);

    const tutor = findUserById(database, match.tutorId);
    assert(tutor, "This tutor profile is no longer available.", 404);

    const rating: SessionRating = {
      id: newId(),
      requestId: match.id,
      tutorId: tutor.id,
      reviewerId: reviewer.id,
      stars,
      note,
      createdAt: new Date().toISOString()
    };

    database.ratings.push(rating);
    recomputeTutorRating(database, tutor.id);
    persistDatabase(database);

    return NextResponse.json(
      { rating, summary: ratingSummary(tutor) },
      { status: 201 }
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
