import { clsx, type ClassValue } from "clsx";
import type { CampusRole, MatchStatus, MeetupMode } from "./types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function normalizeMatric(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidMatric(value: string) {
  return /^([A-Z0-9]+[/-])+[A-Z0-9]+$/.test(normalizeMatric(value));
}

export function isDemoMatric(value: string) {
  const normalized = normalizeMatric(value);
  return normalized.startsWith("DEMO-") || normalized.startsWith("TEST-");
}

export function formatCourseCode(value: string) {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9/ -]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 24);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function roleLabel(role: CampusRole) {
  if (role === "both") return "Student + Tutor";
  return role === "student" ? "Student" : "Tutor";
}

export const meetupLabels: Record<MeetupMode, string> = {
  in_person: "In-person campus spot",
  online: "Online",
  study_group: "Study group"
};

export const shortMeetupLabels: Record<MeetupMode, string> = {
  in_person: "In person",
  online: "Online",
  study_group: "Study group"
};

export const statusLabels: Record<MatchStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  declined: "Declined",
  completed: "Completed",
  cancelled: "Cancelled"
};

export function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatDate(date: string) {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short"
  }).format(parsed);
}

export function formatTime(time: string) {
  const [hours = "0", minutes = "0"] = time.split(":");
  const parsed = new Date();
  parsed.setHours(Number(hours), Number(minutes), 0, 0);
  return new Intl.DateTimeFormat("en-NG", {
    hour: "numeric",
    minute: "2-digit"
  }).format(parsed);
}

export function relativeTime(iso: string, now = Date.now()) {
  const elapsed = now - new Date(iso).getTime();
  const minutes = Math.max(0, Math.floor(elapsed / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" }).format(new Date(iso));
}

const WAT_OFFSET_MS = 60 * 60 * 1000;

/** Next strictly future Monday 00:00 in Africa/Lagos (WAT, UTC+1). */
export function nextWeeklyReset(from: Date = new Date()) {
  const watClock = new Date(from.getTime() + WAT_OFFSET_MS);
  const mondayAsUtc = Date.UTC(
    watClock.getUTCFullYear(),
    watClock.getUTCMonth(),
    watClock.getUTCDate() - ((watClock.getUTCDay() + 6) % 7),
    0,
    0,
    0,
    0
  );
  return new Date(mondayAsUtc + 7 * 24 * 60 * 60 * 1000 - WAT_OFFSET_MS);
}

export function currentWeekStart(from: Date = new Date()) {
  return new Date(nextWeeklyReset(from).getTime() - 7 * 24 * 60 * 60 * 1000);
}

export function countdownParts(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function safeText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function todayInputValue(offsetDays = 0) {
  const date = new Date(Date.now() + offsetDays * 86400000);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Bayesian tutor ranking: one great review must not outrank consistent quality. */
export const RATING_BASELINE = 4.6;
export const RATING_CONFIDENCE_WEIGHT = 3;
export const MAX_RATING_NOTE = 200;

export function bayesianRankingScore(avgRating: number, ratingCount: number) {
  if (!Number.isFinite(avgRating) || !Number.isFinite(ratingCount) || ratingCount <= 0) {
    return RATING_BASELINE;
  }
  const safeAverage = Math.min(5, Math.max(1, avgRating));
  const score =
    (ratingCount * safeAverage + RATING_CONFIDENCE_WEIGHT * RATING_BASELINE) /
    (ratingCount + RATING_CONFIDENCE_WEIGHT);
  return Math.round(score * 10000) / 10000;
}

export function formatRatingAverage(value: number) {
  return (Math.round(value * 10) / 10).toFixed(1);
}
