import { NextResponse } from "next/server";
import type {
  MatchRequest,
  MatchRequestView,
  MeetupMode,
  PublicProfile
} from "@/lib/types";
import { requireUser, requireVerifiedUser, toPublicProfile } from "@/lib/server/auth";
import { findUserById, getDatabase, newId, persistDatabase, type Database } from "@/lib/server/db";
import { apiErrorResponse, assert, readJson } from "@/lib/server/http";
import { formatCourseCode, todayInputValue } from "@/lib/utils";

const meetupModes: MeetupMode[] = ["in_person", "online", "study_group"];

export function buildMatchRequestView(
  database: Database,
  match: MatchRequest,
  viewerId: string
): MatchRequestView | null {
  const requester = findUserById(database, match.requesterId);
  const tutor = findUserById(database, match.tutorId);
  if (!requester || !tutor) return null;

  const isRequester = match.requesterId === viewerId;
  const counterpartUser = isRequester ? tutor : requester;
  const revealContact = match.status === "accepted" || match.status === "completed";

  return {
    ...match,
    requester: toPublicProfile(requester),
    tutor: toPublicProfile(tutor),
    counterpart: toPublicProfile(counterpartUser),
    direction: isRequester ? "outgoing" : "incoming",
    contact: revealContact
      ? {
          name: counterpartUser.fullName,
          email: counterpartUser.email,
          campusSpot: counterpartUser.campusSpot
        }
      : null,
    rating: database.ratings.find((rating) => rating.requestId === match.id) || null
  };
}

function participantView(database: Database, userId: string) {
  return database.requests
    .filter((match) => match.requesterId === userId || match.tutorId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((match) => buildMatchRequestView(database, match, userId))
    .filter((match): match is MatchRequestView => match !== null);
}

export async function GET() {
  try {
    const user = await requireUser();
    const database = getDatabase();
    return NextResponse.json(
      { requests: participantView(database, user.id) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const requester = await requireVerifiedUser();
    const body = await readJson(request);
    const database = getDatabase();

    const tutorId = typeof body.tutorId === "string" ? body.tutorId : "";
    const tutor = findUserById(database, tutorId);
    assert(tutor, "This tutor profile is no longer available.", 404);
    assert(tutor.id !== requester.id, "You cannot request a session from yourself.");
    assert(
      tutor.verificationStatus === "verified" &&
        (tutor.role === "tutor" || tutor.role === "both") &&
        !tutor.isAdmin,
      "This profile is not currently accepting tutor requests."
    );
    assert(tutor.isAvailable, "This tutor is currently unavailable. Please choose another tutor.");

    const courseCode = formatCourseCode(typeof body.courseCode === "string" ? body.courseCode : "");
    const topic = typeof body.topic === "string" ? body.topic.trim().slice(0, 160) : "";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
    const mode = typeof body.mode === "string" ? body.mode as MeetupMode : "online";
    const preferredDate = typeof body.preferredDate === "string" ? body.preferredDate : "";
    const preferredTime = typeof body.preferredTime === "string" ? body.preferredTime : "";
    const durationMinutes = Number(body.durationMinutes);

    assert(courseCode.length >= 2, "Add the course code for this session.");
    assert(meetupModes.includes(mode), "Choose a valid meetup mode.");
    assert(tutor.meetupModes.includes(mode), `${tutor.fullName} does not offer that meetup mode.`);
    assert(/^\d{4}-\d{2}-\d{2}$/.test(preferredDate), "Choose a valid preferred date.");
    const parsedDate = new Date(`${preferredDate}T12:00:00Z`);
    assert(!Number.isNaN(parsedDate.getTime()), "Choose a valid preferred date.");
    assert(preferredDate >= todayInputValue(), "Preferred date cannot be in the past.");
    assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(preferredTime), "Choose a valid preferred time.");
    assert(
      Number.isInteger(durationMinutes) && durationMinutes >= 15 && durationMinutes <= 240 && durationMinutes % 15 === 0,
      "Duration must be between 15 minutes and 4 hours, in 15-minute steps."
    );

    const duplicate = database.requests.some(
      (match) =>
        match.requesterId === requester.id &&
        match.tutorId === tutor.id &&
        match.courseCode === courseCode &&
        match.status === "pending"
    );
    assert(!duplicate, "You already have a pending request with this tutor for that course.", 409);

    const now = new Date().toISOString();
    const match: MatchRequest = {
      id: newId(),
      requesterId: requester.id,
      tutorId: tutor.id,
      courseCode,
      topic: topic || `${courseCode} study session`,
      mode,
      message,
      preferredDate,
      preferredTime,
      durationMinutes,
      status: "pending",
      responseNote: "",
      createdAt: now,
      updatedAt: now
    };

    database.requests.push(match);
    persistDatabase(database);
    const view = buildMatchRequestView(database, match, requester.id);
    return NextResponse.json({ request: view }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(request);
    const id = typeof body.id === "string" ? body.id : "";
    const action = typeof body.action === "string" ? body.action : "";
    const responseNote = typeof body.responseNote === "string"
      ? body.responseNote.trim().slice(0, 300)
      : "";

    const database = getDatabase();
    const match = database.requests.find((candidate) => candidate.id === id);
    assert(match, "Session request not found.", 404);
    assert(
      match.requesterId === user.id || match.tutorId === user.id,
      "You do not have access to this session request.",
      403
    );

    const isTutor = match.tutorId === user.id;
    const isRequester = match.requesterId === user.id;

    if (action === "accept") {
      assert(isTutor && match.status === "pending", "Only the tutor can accept a pending request.", 409);
      match.status = "accepted";
    } else if (action === "decline") {
      assert(isTutor && match.status === "pending", "Only the tutor can decline a pending request.", 409);
      match.status = "declined";
    } else if (action === "complete") {
      assert(match.status === "accepted", "Only an accepted session can be marked completed.", 409);
      match.status = "completed";
    } else if (action === "cancel") {
      assert(
        isRequester && (match.status === "pending" || match.status === "accepted"),
        "Only the requester can cancel a pending or accepted session.",
        409
      );
      match.status = "cancelled";
    } else {
      assert(false, "Unknown session action.");
    }

    if (responseNote) match.responseNote = responseNote;
    match.updatedAt = new Date().toISOString();
    persistDatabase(database);

    const view = buildMatchRequestView(database, match, user.id);
    return NextResponse.json({ request: view });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
