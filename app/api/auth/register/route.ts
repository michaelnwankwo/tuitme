import { NextResponse } from "next/server";
import type { CampusRole } from "@/lib/types";
import { isValidEmail, isValidMatric, normalizeMatric } from "@/lib/utils";
import { setSessionCookie, toOwnProfile } from "@/lib/server/auth";
import { getDatabase, newId, persistDatabase, type StoredUser } from "@/lib/server/db";
import { hashPassword } from "@/lib/server/password";
import { ApiError, apiErrorResponse, assert, readJson } from "@/lib/server/http";

const roles: CampusRole[] = ["student", "tutor", "both"];

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const matricNo = normalizeMatric(typeof body.matricNo === "string" ? body.matricNo : "");
    const institution = typeof body.institution === "string" ? body.institution.trim() : "";
    const department = typeof body.department === "string" ? body.department.trim() : "";
    const level = typeof body.level === "string" ? body.level.trim() : "";
    const role = typeof body.role === "string" ? body.role as CampusRole : "student";

    assert(fullName.length >= 2 && fullName.length <= 100, "Enter your full name (2–100 characters).");
    assert(isValidEmail(email) && email.length <= 160, "Enter a valid email address.");
    assert(password.length >= 8 && password.length <= 128, "Password must be at least 8 characters.");
    assert(isValidMatric(matricNo), "Use a valid ID such as ESUT/2023/104920, UNILAG-210805, or DEMO-12345.");
    assert(institution.length >= 2 && institution.length <= 160, "Enter your institution.");
    assert(department.length >= 2 && department.length <= 120, "Enter your department.");
    assert(level.length >= 1 && level.length <= 40, "Select your level.");
    assert(roles.includes(role), "Choose Student, Tutor, or Both.");

    const database = getDatabase();
    if (database.users.some((user) => user.email.toLowerCase() === email)) {
      throw new ApiError("An account with this email already exists. Try signing in.", 409);
    }
    if (database.users.some((user) => normalizeMatric(user.matricNo) === matricNo)) {
      throw new ApiError("This matric/student ID is already linked to an account.", 409);
    }

    const now = new Date().toISOString();
    const user: StoredUser = {
      id: newId(),
      fullName,
      email,
      matricNo,
      institution,
      department,
      level,
      role,
      verificationStatus: "pending",
      verifiedAt: null,
      bio: "",
      subjects: [],
      meetupModes: ["online"],
      campusSpot: "",
      rateType: "free",
      hourlyRate: null,
      isAvailable: role !== "student",
      isAdmin: false,
      avgRating: 0,
      ratingCount: 0,
      rankingScore: 4.6,
      createdAt: now,
      updatedAt: now,
      passwordHash: hashPassword(password)
    };

    database.users.push(user);
    persistDatabase(database);
    await setSessionCookie(user.id);

    return NextResponse.json({ user: toOwnProfile(user) }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
