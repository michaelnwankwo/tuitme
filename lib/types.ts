export type CampusRole = "student" | "tutor" | "both";
export type VerificationStatus = "pending" | "verified";
export type MeetupMode = "in_person" | "online" | "study_group";
export type MatchStatus = "pending" | "accepted" | "declined" | "completed" | "cancelled";
export type HallPostKind = "shoutout" | "need_tutor" | "offering_help";
export type RateType = "free" | "paid";
export type ActiveMode = "student" | "tutor";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  matricNo: string;
  institution: string;
  department: string;
  level: string;
  role: CampusRole;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  bio: string;
  subjects: string[];
  meetupModes: MeetupMode[];
  campusSpot: string;
  rateType: RateType;
  hourlyRate: number | null;
  isAvailable: boolean;
  isAdmin: boolean;
  avgRating: number;
  ratingCount: number;
  rankingScore: number;
  createdAt: string;
  updatedAt: string;
}

export type PublicProfile = Omit<UserProfile, "email" | "matricNo">;

export interface TutorCard extends PublicProfile {
  completedSessions: number;
}

export interface MatchRequest {
  id: string;
  requesterId: string;
  tutorId: string;
  courseCode: string;
  topic: string;
  mode: MeetupMode;
  message: string;
  preferredDate: string;
  preferredTime: string;
  durationMinutes: number;
  status: MatchStatus;
  responseNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface MatchContact {
  name: string;
  email: string;
  campusSpot: string;
}

export interface SessionRating {
  id: string;
  requestId: string;
  tutorId: string;
  reviewerId: string;
  stars: number;
  note: string;
  createdAt: string;
}

export interface SessionRatingView extends SessionRating {
  reviewer: PublicProfile;
  courseCode: string;
}

export interface RatingSummary {
  avgRating: number;
  ratingCount: number;
  rankingScore: number;
}

export interface MatchRequestView extends MatchRequest {
  requester: PublicProfile;
  tutor: PublicProfile;
  counterpart: PublicProfile;
  direction: "incoming" | "outgoing";
  contact: MatchContact | null;
  rating: SessionRating | null;
}

export interface HallMessage {
  id: string;
  authorId: string;
  kind: HallPostKind;
  courseCode: string;
  body: string;
  isPinned: boolean;
  isSystem: boolean;
  createdAt: string;
  expiresAt: string | null;
}

export interface HallMessageView extends HallMessage {
  author: PublicProfile;
  isOwn: boolean;
}

export interface HallResponse {
  messages: HallMessageView[];
  serverNow: string;
  weekStartedAt: string;
  resetAt: string;
}

export interface SessionUser extends UserProfile {}

export interface ApiErrorBody {
  error: string;
}
