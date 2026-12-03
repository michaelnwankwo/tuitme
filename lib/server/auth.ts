import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { PublicProfile, UserProfile } from "../types";
import { findUserById, getDatabase, type StoredUser } from "./db";

export const SESSION_COOKIE = "tuitme_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;
const SESSION_SECRET =
  process.env.TUITME_SESSION_SECRET ||
  "tuitme-local-development-secret-please-set-TUITME_SESSION_SECRET";

export class AuthError extends Error {
  status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

function sign(value: string) {
  return createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");
}

export function createSessionToken(userId: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS;
  const payload = `${userId}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

function readSessionToken(token: string | undefined) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expiresRaw, signature] = parts;
  const expiresAt = Number(expiresRaw);
  if (!userId || !Number.isFinite(expiresAt) || expiresAt < Date.now() / 1000) return null;
  const expected = sign(`${userId}.${expiresRaw}`);
  const suppliedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    suppliedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(suppliedBuffer, expectedBuffer)
  ) {
    return null;
  }
  return userId;
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = readSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  const database = getDatabase();
  return findUserById(database, userId) || null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Please sign in to continue.");
  return user;
}

export async function requireVerifiedUser() {
  const user = await requireUser();
  if (user.verificationStatus !== "verified") {
    throw new AuthError("Verify your student ID to use this feature.", 403);
  }
  return user;
}

export async function setSessionCookie(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

export function toOwnProfile(user: StoredUser): UserProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    matricNo: user.matricNo,
    institution: user.institution,
    department: user.department,
    level: user.level,
    role: user.role,
    verificationStatus: user.verificationStatus,
    verifiedAt: user.verifiedAt,
    bio: user.bio,
    subjects: [...user.subjects],
    meetupModes: [...user.meetupModes],
    campusSpot: user.campusSpot,
    rateType: user.rateType,
    hourlyRate: user.hourlyRate,
    isAvailable: user.isAvailable,
    isAdmin: user.isAdmin,
    avgRating: user.avgRating,
    ratingCount: user.ratingCount,
    rankingScore: user.rankingScore,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export function toPublicProfile(user: StoredUser): PublicProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    institution: user.institution,
    department: user.department,
    level: user.level,
    role: user.role,
    verificationStatus: user.verificationStatus,
    verifiedAt: user.verifiedAt,
    bio: user.bio,
    subjects: [...user.subjects],
    meetupModes: [...user.meetupModes],
    campusSpot: user.campusSpot,
    rateType: user.rateType,
    hourlyRate: user.hourlyRate,
    isAvailable: user.isAvailable,
    isAdmin: user.isAdmin,
    avgRating: user.avgRating,
    ratingCount: user.ratingCount,
    rankingScore: user.rankingScore,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}
