import "server-only";

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type {
  HallMessage,
  MatchRequest,
  SessionRating,
  UserProfile
} from "../types";
import {
  bayesianRankingScore,
  currentWeekStart,
  nextWeeklyReset,
  RATING_BASELINE,
  todayInputValue
} from "../utils";
import { hashPassword } from "./password";

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface Database {
  version: 1;
  users: StoredUser[];
  requests: MatchRequest[];
  messages: HallMessage[];
  ratings: SessionRating[];
}

const DATA_DIRECTORY = path.join(process.cwd(), "data");
const RUNTIME_FILE = path.join(DATA_DIRECTORY, "runtime.json");
const TEMP_FILE = path.join(DATA_DIRECTORY, "runtime.tmp.json");

const globalDatabase = globalThis as typeof globalThis & {
  __tuitmeDatabase?: Database;
};

function daysFromNow(days: number) {
  return todayInputValue(days);
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3600000).toISOString();
}

function createSeedDatabase(): Database {
  const now = new Date().toISOString();
  const sharedPasswordHash = hashPassword("DemoPass123!");
  const resetAt = nextWeeklyReset().toISOString();
  const ratingDefaults = {
    avgRating: 0,
    ratingCount: 0,
    rankingScore: RATING_BASELINE
  };

  const users: StoredUser[] = [
    {
      id: "00000000-0000-4000-8000-000000000001",
      fullName: "Adaeze Okafor",
      email: "demo@tuitme.app",
      matricNo: "ESUT/2023/104920",
      institution: "Enugu State University of Science and Technology",
      department: "Computer Science",
      level: "300 Level",
      role: "both",
      verificationStatus: "verified",
      verifiedAt: now,
      bio: "I enjoy making difficult computing ideas feel manageable. Happy to work through problems slowly and practically.",
      subjects: ["CSC 201", "MTH 201", "CSC 305"],
      meetupModes: ["in_person", "online"],
      campusSpot: "Main Library · Quiet Study Zone",
      rateType: "free",
      hourlyRate: null,
      isAvailable: true,
      isAdmin: false,
      ...ratingDefaults,
      createdAt: hoursAgo(24 * 45),
      updatedAt: now,
      passwordHash: sharedPasswordHash
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      fullName: "Chidi Nwosu",
      email: "chidi@tuitme.app",
      matricNo: "UNILAG-210805",
      institution: "University of Lagos",
      department: "Computer Science",
      level: "400 Level",
      role: "tutor",
      verificationStatus: "verified",
      verifiedAt: now,
      bio: "Final-year CS student. I teach with diagrams, past questions, and small exercises you can try immediately.",
      subjects: ["CSC 301", "MTH 201", "PHY 101"],
      meetupModes: ["online", "in_person"],
      campusSpot: "Jaja Library · Group Study Room",
      rateType: "free",
      hourlyRate: null,
      isAvailable: true,
      isAdmin: false,
      ...ratingDefaults,
      createdAt: hoursAgo(24 * 80),
      updatedAt: now,
      passwordHash: sharedPasswordHash
    },
    {
      id: "00000000-0000-4000-8000-000000000003",
      fullName: "Zainab Bello",
      email: "zainab@tuitme.app",
      matricNo: "ESUT/2022/103214",
      institution: "Enugu State University of Science and Technology",
      department: "Accountancy",
      level: "400 Level",
      role: "tutor",
      verificationStatus: "verified",
      verifiedAt: now,
      bio: "Patient peer tutor for accounting and economics. We will build your confidence one ledger and one graph at a time.",
      subjects: ["ACC 201", "BUS 204", "ECO 202"],
      meetupModes: ["in_person", "study_group"],
      campusSpot: "Faculty of Management · Reading Room",
      rateType: "paid",
      hourlyRate: 1500,
      isAvailable: true,
      isAdmin: false,
      ...ratingDefaults,
      createdAt: hoursAgo(24 * 70),
      updatedAt: now,
      passwordHash: sharedPasswordHash
    },
    {
      id: "00000000-0000-4000-8000-000000000004",
      fullName: "Tunde Adeyemi",
      email: "tunde@tuitme.app",
      matricNo: "UNILAG-220914",
      institution: "University of Lagos",
      department: "Mechanical Engineering",
      level: "300 Level",
      role: "tutor",
      verificationStatus: "verified",
      verifiedAt: now,
      bio: "Engineering maths makes more sense when we solve it together. I run calm, focused problem-solving sessions.",
      subjects: ["MTH 301", "MEE 201", "CSC 202"],
      meetupModes: ["study_group", "online"],
      campusSpot: "Engineering Faculty · Tutorial Room 2",
      rateType: "paid",
      hourlyRate: 2000,
      isAvailable: true,
      isAdmin: false,
      ...ratingDefaults,
      createdAt: hoursAgo(24 * 50),
      updatedAt: now,
      passwordHash: sharedPasswordHash
    },
    {
      id: "00000000-0000-4000-8000-000000000005",
      fullName: "Amara Eze",
      email: "amara@tuitme.app",
      matricNo: "ESUT/2021/101876",
      institution: "Enugu State University of Science and Technology",
      department: "Biochemistry",
      level: "500 Level",
      role: "both",
      verificationStatus: "verified",
      verifiedAt: now,
      bio: "I love breaking down biological processes with simple sketches and memory aids. No question is too small.",
      subjects: ["BIO 202", "CHM 201", "BCH 301"],
      meetupModes: ["in_person", "online", "study_group"],
      campusSpot: "Science Faculty · Gazebo",
      rateType: "free",
      hourlyRate: null,
      isAvailable: true,
      isAdmin: false,
      ...ratingDefaults,
      createdAt: hoursAgo(24 * 100),
      updatedAt: now,
      passwordHash: sharedPasswordHash
    },
    {
      id: "00000000-0000-4000-8000-000000000006",
      fullName: "David Mensah",
      email: "david@tuitme.app",
      matricNo: "DEMO-TUTOR-006",
      institution: "Enugu State University of Science and Technology",
      department: "Economics",
      level: "400 Level",
      role: "tutor",
      verificationStatus: "verified",
      verifiedAt: now,
      bio: "Your GPA can improve with a clearer study system. I help with microeconomics, statistics, and exam preparation.",
      subjects: ["ECO 204", "STA 201", "ACC 101"],
      meetupModes: ["online"],
      campusSpot: "Google Meet · Link shared after acceptance",
      rateType: "free",
      hourlyRate: null,
      isAvailable: true,
      isAdmin: false,
      ...ratingDefaults,
      createdAt: hoursAgo(24 * 35),
      updatedAt: now,
      passwordHash: sharedPasswordHash
    },
    {
      id: "00000000-0000-4000-8000-000000000007",
      fullName: "TuitMe Campus Team",
      email: "admin@tuitme.app",
      matricNo: "DEMO-ADMIN-007",
      institution: "TuitMe",
      department: "Student Success",
      level: "Staff",
      role: "both",
      verificationStatus: "verified",
      verifiedAt: now,
      bio: "Official TuitMe notices and study support.",
      subjects: [],
      meetupModes: ["online"],
      campusSpot: "TuitMe Study Hall",
      rateType: "free",
      hourlyRate: null,
      isAvailable: false,
      isAdmin: true,
      ...ratingDefaults,
      createdAt: hoursAgo(24 * 120),
      updatedAt: now,
      passwordHash: sharedPasswordHash
    }
  ];

  const requests: MatchRequest[] = [
    {
      id: "10000000-0000-4000-8000-000000000001",
      requesterId: "00000000-0000-4000-8000-000000000002",
      tutorId: "00000000-0000-4000-8000-000000000001",
      courseCode: "MTH 201",
      topic: "Integration by parts",
      mode: "online",
      message: "I understand the basics but keep getting stuck on choosing u and dv. Could we work through two past questions?",
      preferredDate: daysFromNow(2),
      preferredTime: "15:00",
      durationMinutes: 60,
      status: "pending",
      responseNote: "",
      createdAt: hoursAgo(0.6),
      updatedAt: hoursAgo(0.6)
    },
    {
      id: "10000000-0000-4000-8000-000000000002",
      requesterId: "00000000-0000-4000-8000-000000000001",
      tutorId: "00000000-0000-4000-8000-000000000003",
      courseCode: "ECO 202",
      topic: "Elasticity and market equilibrium",
      mode: "in_person",
      message: "I would like to prepare for next week's quiz with a focused review.",
      preferredDate: daysFromNow(1),
      preferredTime: "12:30",
      durationMinutes: 45,
      status: "accepted",
      responseNote: "See you at the reading room. Bring the tutorial sheet.",
      createdAt: hoursAgo(24),
      updatedAt: hoursAgo(20)
    },
    {
      id: "10000000-0000-4000-8000-000000000003",
      requesterId: "00000000-0000-4000-8000-000000000005",
      tutorId: "00000000-0000-4000-8000-000000000001",
      courseCode: "CSC 201",
      topic: "Pointers and memory diagrams",
      mode: "study_group",
      message: "Could you help our study group visualize pointers before the lab test?",
      preferredDate: daysFromNow(-2),
      preferredTime: "16:00",
      durationMinutes: 90,
      status: "completed",
      responseNote: "Great session — the group has a much clearer picture now.",
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(72)
    },
    {
      id: "10000000-0000-4000-8000-000000000004",
      requesterId: "00000000-0000-4000-8000-000000000005",
      tutorId: "00000000-0000-4000-8000-000000000002",
      courseCode: "CSC 301",
      topic: "Trees and graph traversal",
      mode: "online",
      message: "I need a clearer way to trace recursive tree traversals.",
      preferredDate: daysFromNow(-9),
      preferredTime: "14:00",
      durationMinutes: 60,
      status: "completed",
      responseNote: "We traced each call stack until the recursion felt natural.",
      createdAt: hoursAgo(24 * 12),
      updatedAt: hoursAgo(24 * 11)
    },
    {
      id: "10000000-0000-4000-8000-000000000005",
      requesterId: "00000000-0000-4000-8000-000000000003",
      tutorId: "00000000-0000-4000-8000-000000000002",
      courseCode: "MTH 201",
      topic: "Integration by parts",
      mode: "online",
      message: "Could we work through two past questions before the quiz?",
      preferredDate: daysFromNow(-15),
      preferredTime: "11:00",
      durationMinutes: 60,
      status: "completed",
      responseNote: "Focused and practical — you asked exactly the right questions.",
      createdAt: hoursAgo(24 * 18),
      updatedAt: hoursAgo(24 * 17)
    },
    {
      id: "10000000-0000-4000-8000-000000000006",
      requesterId: "00000000-0000-4000-8000-000000000006",
      tutorId: "00000000-0000-4000-8000-000000000002",
      courseCode: "PHY 101",
      topic: "Vectors and free-body diagrams",
      mode: "in_person",
      message: "I would like to practise drawing clean free-body diagrams.",
      preferredDate: daysFromNow(-21),
      preferredTime: "10:00",
      durationMinutes: 75,
      status: "completed",
      responseNote: "Good progress. Keep labelling every force before solving.",
      createdAt: hoursAgo(24 * 24),
      updatedAt: hoursAgo(24 * 23)
    },
    {
      id: "10000000-0000-4000-8000-000000000007",
      requesterId: "00000000-0000-4000-8000-000000000004",
      tutorId: "00000000-0000-4000-8000-000000000003",
      courseCode: "ACC 201",
      topic: "Trial balance corrections",
      mode: "in_person",
      message: "Can we reconcile a practice trial balance together?",
      preferredDate: daysFromNow(-6),
      preferredTime: "13:00",
      durationMinutes: 60,
      status: "completed",
      responseNote: "You caught the transposition error quickly. Well done.",
      createdAt: hoursAgo(24 * 8),
      updatedAt: hoursAgo(24 * 7)
    },
    {
      id: "10000000-0000-4000-8000-000000000008",
      requesterId: "00000000-0000-4000-8000-000000000006",
      tutorId: "00000000-0000-4000-8000-000000000003",
      courseCode: "BUS 204",
      topic: "Market structures",
      mode: "study_group",
      message: "Our study group wants a simple comparison of the four market structures.",
      preferredDate: daysFromNow(-12),
      preferredTime: "16:30",
      durationMinutes: 90,
      status: "completed",
      responseNote: "The comparison table made the differences stick. Thank you.",
      createdAt: hoursAgo(24 * 16),
      updatedAt: hoursAgo(24 * 15)
    },
    {
      id: "10000000-0000-4000-8000-000000000009",
      requesterId: "00000000-0000-4000-8000-000000000001",
      tutorId: "00000000-0000-4000-8000-000000000002",
      courseCode: "CSC 301",
      topic: "Past questions walkthrough",
      mode: "online",
      message: "Could we walk through two past exam questions on data structures?",
      preferredDate: daysFromNow(-3),
      preferredTime: "17:00",
      durationMinutes: 60,
      status: "completed",
      responseNote: "Excellent session — your explanations were clear and calm.",
      createdAt: hoursAgo(60),
      updatedAt: hoursAgo(50)
    }
  ];

  const ratings: SessionRating[] = [
    {
      id: "30000000-0000-4000-8000-000000000001",
      requestId: "10000000-0000-4000-8000-000000000003",
      tutorId: "00000000-0000-4000-8000-000000000001",
      reviewerId: "00000000-0000-4000-8000-000000000005",
      stars: 5,
      note: "Adaeze made pointers finally click. The memory diagrams were exactly what our group needed.",
      createdAt: hoursAgo(70)
    },
    {
      id: "30000000-0000-4000-8000-000000000002",
      requestId: "10000000-0000-4000-8000-000000000004",
      tutorId: "00000000-0000-4000-8000-000000000002",
      reviewerId: "00000000-0000-4000-8000-000000000005",
      stars: 5,
      note: "Chidi traced every recursive call until I could do it on my own. Patient and precise.",
      createdAt: hoursAgo(24 * 10)
    },
    {
      id: "30000000-0000-4000-8000-000000000003",
      requestId: "10000000-0000-4000-8000-000000000005",
      tutorId: "00000000-0000-4000-8000-000000000002",
      reviewerId: "00000000-0000-4000-8000-000000000003",
      stars: 5,
      note: "The past-question practice was focused and practical. I walked in nervous and left confident.",
      createdAt: hoursAgo(24 * 16)
    },
    {
      id: "30000000-0000-4000-8000-000000000004",
      requestId: "10000000-0000-4000-8000-000000000006",
      tutorId: "00000000-0000-4000-8000-000000000002",
      reviewerId: "00000000-0000-4000-8000-000000000006",
      stars: 5,
      note: "Clear free-body diagrams and a calm pace. I finally stopped mixing up tension and weight.",
      createdAt: hoursAgo(24 * 22)
    },
    {
      id: "30000000-0000-4000-8000-000000000005",
      requestId: "10000000-0000-4000-8000-000000000007",
      tutorId: "00000000-0000-4000-8000-000000000003",
      reviewerId: "00000000-0000-4000-8000-000000000004",
      stars: 5,
      note: "Zainab is patient and organised. The ledger corrections finally make sense.",
      createdAt: hoursAgo(24 * 6)
    },
    {
      id: "30000000-0000-4000-8000-000000000006",
      requestId: "10000000-0000-4000-8000-000000000008",
      tutorId: "00000000-0000-4000-8000-000000000003",
      reviewerId: "00000000-0000-4000-8000-000000000006",
      stars: 5,
      note: "The market-structures comparison was simple and memorable. Great study-group energy.",
      createdAt: hoursAgo(24 * 14)
    }
  ];

  const messages: HallMessage[] = [
    {
      id: "20000000-0000-4000-8000-000000000001",
      authorId: "00000000-0000-4000-8000-000000000007",
      kind: "shoutout",
      courseCode: "",
      body: "Welcome to the TuitMe Study Hall. Be kind, stay on topic, and use course codes so the right person can find you. This feed resets every Monday at 00:00 WAT.",
      isPinned: true,
      isSystem: true,
      createdAt: hoursAgo(48),
      expiresAt: null
    },
    {
      id: "20000000-0000-4000-8000-000000000002",
      authorId: "00000000-0000-4000-8000-000000000005",
      kind: "offering_help",
      courseCode: "BIO 202",
      body: "Offering a relaxed diagram-based review of cell division this afternoon. Two spots open at the Science Faculty gazebo.",
      isPinned: false,
      isSystem: false,
      createdAt: hoursAgo(0.3),
      expiresAt: resetAt
    },
    {
      id: "20000000-0000-4000-8000-000000000003",
      authorId: "00000000-0000-4000-8000-000000000002",
      kind: "need_tutor",
      courseCode: "MTH 301",
      body: "Does anyone have a clear way to approach differential equations? Hoping for a 45-minute online session before Friday.",
      isPinned: false,
      isSystem: false,
      createdAt: hoursAgo(0.7),
      expiresAt: resetAt
    },
    {
      id: "20000000-0000-4000-8000-000000000004",
      authorId: "00000000-0000-4000-8000-000000000003",
      kind: "offering_help",
      courseCode: "ACC 201",
      body: "I can help with trial balances and adjusting entries. Send a session request and tell me exactly where you are stuck.",
      isPinned: false,
      isSystem: false,
      createdAt: hoursAgo(2),
      expiresAt: resetAt
    },
    {
      id: "20000000-0000-4000-8000-000000000005",
      authorId: "00000000-0000-4000-8000-000000000004",
      kind: "shoutout",
      courseCode: "CSC 202",
      body: "Small data structures study group tomorrow at 16:00. We are comparing arrays, linked lists, and stacks.",
      isPinned: false,
      isSystem: false,
      createdAt: hoursAgo(4),
      expiresAt: resetAt
    },
    {
      id: "20000000-0000-4000-8000-000000000006",
      authorId: "00000000-0000-4000-8000-000000000001",
      kind: "offering_help",
      courseCode: "CSC 201",
      body: "Offering free peer help with pointers and memory diagrams this week. I am happy to meet online or at the main library.",
      isPinned: false,
      isSystem: false,
      createdAt: hoursAgo(5),
      expiresAt: resetAt
    }
  ];

  const database: Database = { version: 1, users, requests, messages, ratings };
  recomputeAllTutorRatings(database);
  return database;
}

function purgeExpiredMessages(database: Database) {
  const now = Date.now();
  const before = database.messages.length;
  database.messages = database.messages.filter(
    (message) =>
      message.isPinned ||
      (message.expiresAt !== null && new Date(message.expiresAt).getTime() > now)
  );
  return database.messages.length !== before;
}

export function recomputeTutorRating(database: Database, tutorId: string) {
  const tutor = database.users.find((user) => user.id === tutorId);
  if (!tutor) return;
  const tutorRatings = database.ratings.filter((rating) => rating.tutorId === tutorId);
  const ratingCount = tutorRatings.length;
  const avgRating = ratingCount
    ? Math.round(
        (tutorRatings.reduce((total, rating) => total + rating.stars, 0) / ratingCount) * 100
      ) / 100
    : 0;
  tutor.ratingCount = ratingCount;
  tutor.avgRating = avgRating;
  tutor.rankingScore = bayesianRankingScore(avgRating, ratingCount);
}

export function recomputeAllTutorRatings(database: Database) {
  for (const user of database.users) {
    recomputeTutorRating(database, user.id);
  }
}

function normalizeDatabase(database: Database) {
  let changed = false;
  if (!Array.isArray(database.ratings)) {
    database.ratings = [];
    changed = true;
  }
  for (const user of database.users) {
    if (
      typeof user.avgRating !== "number" ||
      typeof user.ratingCount !== "number" ||
      typeof user.rankingScore !== "number"
    ) {
      changed = true;
    }
  }
  const before = JSON.stringify(
    database.users.map((user) => [user.avgRating, user.ratingCount, user.rankingScore])
  );
  recomputeAllTutorRatings(database);
  const after = JSON.stringify(
    database.users.map((user) => [user.avgRating, user.ratingCount, user.rankingScore])
  );
  return changed || before !== after;
}

function readDatabaseFromDisk(): Database {
  if (!existsSync(RUNTIME_FILE)) return createSeedDatabase();
  try {
    const parsed = JSON.parse(readFileSync(RUNTIME_FILE, "utf8")) as Database;
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.requests) ||
      !Array.isArray(parsed.messages)
    ) {
      return createSeedDatabase();
    }
    if (!Array.isArray(parsed.ratings)) parsed.ratings = [];
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function persistDatabase(database: Database) {
  mkdirSync(DATA_DIRECTORY, { recursive: true });
  writeFileSync(TEMP_FILE, JSON.stringify(database, null, 2), "utf8");
  renameSync(TEMP_FILE, RUNTIME_FILE);
  globalDatabase.__tuitmeDatabase = database;
}

export function getDatabase() {
  if (!globalDatabase.__tuitmeDatabase) {
    globalDatabase.__tuitmeDatabase = readDatabaseFromDisk();
  }
  const database = globalDatabase.__tuitmeDatabase;
  const ratingsChanged = normalizeDatabase(database);
  const messagesChanged = purgeExpiredMessages(database);
  if (ratingsChanged || messagesChanged) {
    persistDatabase(database);
  }
  return database;
}

export function resetDatabase() {
  const seeded = createSeedDatabase();
  persistDatabase(seeded);
  return seeded;
}

export function findUserById(database: Database, id: string) {
  return database.users.find((user) => user.id === id);
}

export function completedSessionCount(database: Database, tutorId: string) {
  return database.requests.filter(
    (request) => request.tutorId === tutorId && request.status === "completed"
  ).length;
}

export function newId() {
  return randomUUID();
}

export function seedWeekBounds() {
  return {
    weekStartedAt: currentWeekStart().toISOString(),
    resetAt: nextWeeklyReset().toISOString()
  };
}
