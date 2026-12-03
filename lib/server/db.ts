import "server-only";

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type {
  HallMessage,
  MatchRequest,
  UserProfile
} from "../types";
import { currentWeekStart, nextWeeklyReset, todayInputValue } from "../utils";
import { hashPassword } from "./password";

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface Database {
  version: 1;
  users: StoredUser[];
  requests: MatchRequest[];
  messages: HallMessage[];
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

  return { version: 1, users, requests, messages };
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

function readDatabaseFromDisk(): Database {
  if (!existsSync(RUNTIME_FILE)) return createSeedDatabase();
  try {
    const parsed = JSON.parse(readFileSync(RUNTIME_FILE, "utf8")) as Database;
    if (parsed.version !== 1 || !Array.isArray(parsed.users) || !Array.isArray(parsed.requests) || !Array.isArray(parsed.messages)) {
      return createSeedDatabase();
    }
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
  if (purgeExpiredMessages(globalDatabase.__tuitmeDatabase)) {
    persistDatabase(globalDatabase.__tuitmeDatabase);
  }
  return globalDatabase.__tuitmeDatabase;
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
