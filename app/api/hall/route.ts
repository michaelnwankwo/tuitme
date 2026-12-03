import { NextResponse } from "next/server";
import type { HallMessage, HallMessageView, HallPostKind } from "@/lib/types";
import { requireVerifiedUser, toPublicProfile } from "@/lib/server/auth";
import { findUserById, getDatabase, newId, persistDatabase, type Database } from "@/lib/server/db";
import { apiErrorResponse, assert, readJson } from "@/lib/server/http";
import {
  currentWeekStart,
  formatCourseCode,
  nextWeeklyReset
} from "@/lib/utils";

const postKinds: HallPostKind[] = ["shoutout", "need_tutor", "offering_help"];

function toHallView(database: Database, message: HallMessage, viewerId: string): HallMessageView | null {
  const author = findUserById(database, message.authorId);
  if (!author) return null;
  return {
    ...message,
    author: toPublicProfile(author),
    isOwn: message.authorId === viewerId
  };
}

function hallPayload(database: Database, viewerId: string) {
  const now = Date.now();
  const messages = database.messages
    .filter(
      (message) =>
        message.isPinned ||
        (message.expiresAt !== null && new Date(message.expiresAt).getTime() > now)
    )
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .map((message) => toHallView(database, message, viewerId))
    .filter((message): message is HallMessageView => message !== null);

  return {
    messages,
    serverNow: new Date(now).toISOString(),
    weekStartedAt: currentWeekStart(new Date(now)).toISOString(),
    resetAt: nextWeeklyReset(new Date(now)).toISOString()
  };
}

export async function GET() {
  try {
    const user = await requireVerifiedUser();
    const database = getDatabase();
    return NextResponse.json(hallPayload(database, user.id), {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireVerifiedUser();
    const body = await readJson(request);
    const database = getDatabase();

    const kind = typeof body.kind === "string" ? body.kind as HallPostKind : "shoutout";
    const text = typeof body.body === "string" ? body.body.trim() : "";
    const courseCode = formatCourseCode(typeof body.courseCode === "string" ? body.courseCode : "");

    assert(postKinds.includes(kind), "Choose a valid Study Hall post type.");
    assert(text.length >= 1 && text.length <= 280, "Posts must be between 1 and 280 characters.");
    assert(kind === "shoutout" || courseCode.length >= 2, "Add a course code to help the right people find your post.");

    const latestOwnPost = database.messages
      .filter((message) => message.authorId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    if (latestOwnPost && Date.now() - new Date(latestOwnPost.createdAt).getTime() < 5000) {
      assert(false, "Take a breath — you can post again in a few seconds.", 429);
    }

    const message: HallMessage = {
      id: newId(),
      authorId: user.id,
      kind,
      courseCode,
      body: text,
      isPinned: false,
      isSystem: false,
      createdAt: new Date().toISOString(),
      expiresAt: nextWeeklyReset().toISOString()
    };

    database.messages.push(message);
    persistDatabase(database);

    return NextResponse.json(
      {
        message: toHallView(database, message, user.id),
        resetAt: message.expiresAt
      },
      { status: 201 }
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
