import { NextResponse } from "next/server";
import type { CampusRole, MeetupMode, RateType } from "@/lib/types";
import { requireUser, toOwnProfile } from "@/lib/server/auth";
import { getDatabase, persistDatabase } from "@/lib/server/db";
import { apiErrorResponse, assert, readJson } from "@/lib/server/http";
import { formatCourseCode } from "@/lib/utils";

const roles: CampusRole[] = ["student", "tutor", "both"];
const modes: MeetupMode[] = ["in_person", "online", "study_group"];

function cleanString(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({ user: toOwnProfile(user) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const sessionUser = await requireUser();
    const body = await readJson(request);
    const database = getDatabase();
    const user = database.users.find((candidate) => candidate.id === sessionUser.id);
    assert(user, "Your profile could not be found.", 404);

    if (body.fullName !== undefined) {
      const fullName = cleanString(body.fullName, 100);
      assert(fullName.length >= 2, "Full name must be at least 2 characters.");
      user.fullName = fullName;
    }

    if (body.institution !== undefined) {
      const institution = cleanString(body.institution, 160);
      assert(institution.length >= 2, "Institution is required.");
      user.institution = institution;
    }

    if (body.department !== undefined) {
      const department = cleanString(body.department, 120);
      assert(department.length >= 2, "Department is required.");
      user.department = department;
    }

    if (body.level !== undefined) {
      const level = cleanString(body.level, 40);
      assert(level.length >= 1, "Level is required.");
      user.level = level;
    }

    if (body.role !== undefined) {
      assert(typeof body.role === "string" && roles.includes(body.role as CampusRole), "Choose a valid campus role.");
      user.role = body.role as CampusRole;
      user.isAvailable = user.role !== "student";
    }

    if (body.bio !== undefined) {
      user.bio = cleanString(body.bio, 500);
    }

    if (body.subjects !== undefined) {
      assert(Array.isArray(body.subjects), "Subjects must be a list.");
      const subjects = Array.from(
        new Set(
          body.subjects
            .filter((subject): subject is string => typeof subject === "string")
            .map(formatCourseCode)
            .filter((subject) => subject.length >= 2 && subject.length <= 24)
        )
      ).slice(0, 12);
      user.subjects = subjects;
    }

    if (body.meetupModes !== undefined) {
      assert(Array.isArray(body.meetupModes), "Meetup modes must be a list.");
      const selected = body.meetupModes.filter(
        (mode): mode is MeetupMode => typeof mode === "string" && modes.includes(mode as MeetupMode)
      );
      assert(selected.length > 0, "Choose at least one meetup mode.");
      user.meetupModes = Array.from(new Set(selected));
    }

    if (body.campusSpot !== undefined) {
      user.campusSpot = cleanString(body.campusSpot, 140);
    }

    if (body.rateType !== undefined) {
      assert(body.rateType === "free" || body.rateType === "paid", "Choose free peer help or a custom rate.");
      user.rateType = body.rateType as RateType;
      if (user.rateType === "free") {
        user.hourlyRate = null;
      } else {
        const rate = Number(body.hourlyRate);
        assert(Number.isFinite(rate) && rate >= 100 && rate <= 1_000_000, "Enter an hourly rate of at least ₦100.");
        user.hourlyRate = Math.round(rate);
      }
    }

    if (body.isAvailable !== undefined) {
      assert(typeof body.isAvailable === "boolean", "Availability must be true or false.");
      user.isAvailable = body.isAvailable;
    }

    user.updatedAt = new Date().toISOString();
    persistDatabase(database);
    return NextResponse.json({ user: toOwnProfile(user) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
