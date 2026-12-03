"use client";

import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  GraduationCap,
  LibraryBig,
  MapPin,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  UsersRound,
  Video
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeading,
  Skeleton,
  StatusBadge,
  VerificationBadge
} from "./ui";
import { RatingSummary } from "./stars";
import type { ActiveMode, MatchRequestView, TutorCard, UserProfile } from "@/lib/types";
import {
  countdownParts,
  formatDate,
  formatNaira,
  formatTime,
  nextWeeklyReset,
  shortMeetupLabels
} from "@/lib/utils";
import { useNow } from "@/lib/client/hooks";
import type { AppView } from "./app-shell";

export function Dashboard({
  user,
  mode,
  requests,
  tutors,
  loading,
  onNavigate,
  onRequestTutor
}: {
  user: UserProfile;
  mode: ActiveMode;
  requests: MatchRequestView[];
  tutors: TutorCard[];
  loading: boolean;
  onNavigate: (view: AppView) => void;
  onRequestTutor: (tutor: TutorCard) => void;
}) {
  const now = useNow(1000);
  const reset = nextWeeklyReset(new Date(now));
  const countdown = countdownParts(reset.getTime() - now);
  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const upcoming = requests.filter((request) => request.status === "accepted");
  const pending = requests.filter((request) => request.status === "pending");
  const completed = requests.filter((request) => request.status === "completed");
  const incomingPending = pending.filter((request) => request.direction === "incoming");
  const nextSession = [...upcoming].sort((a, b) =>
    `${a.preferredDate}${a.preferredTime}`.localeCompare(`${b.preferredDate}${b.preferredTime}`)
  )[0];

  if (loading) {
    return (
      <div>
        <Skeleton className="h-20 w-full max-w-xl" />
        <div className="mt-7 grid gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_0.8fr]"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
      </div>
    );
  }

  return (
    <div>
      <PageHeading
        eyebrow={mode === "student" ? "Student workspace" : "Tutor workspace"}
        title={`${greeting}, ${user.fullName.split(" ")[0]}.`}
        description={
          mode === "student"
            ? "What would you like to understand better today?"
            : "Your knowledge can be the turning point in someone else's semester."
        }
        action={
          mode === "student" ? (
            <Button onClick={() => onNavigate("discover")}><Compass className="h-4 w-4" /> Find a tutor</Button>
          ) : (
            <Button onClick={() => onNavigate("profile")}><GraduationCap className="h-4 w-4" /> Edit tutor profile</Button>
          )
        }
      />

      {mode === "student" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={CalendarDays} label="Upcoming sessions" value={upcoming.length} note={nextSession ? `${formatDate(nextSession.preferredDate)} · ${nextSession.courseCode}` : "No accepted sessions yet"} />
            <StatCard icon={Clock3} label="Awaiting a response" value={pending.filter((request) => request.direction === "outgoing").length} note="Pending tutor requests" />
            <StatCard icon={UsersRound} label="Peer tutors available" value={tutors.filter((tutor) => tutor.isAvailable).length} note="Verified and ready to help" />
          </div>

          <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-burgundy-700">Your learning plan</p>
                  <h2 className="mt-1 font-editorial text-2xl">Next up</h2>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onNavigate("sessions")}>All sessions <ChevronRight className="h-4 w-4" /></Button>
              </div>
              <div className="p-5 sm:p-6">
                {nextSession ? (
                  <SessionHighlight request={nextSession} onNavigate={onNavigate} />
                ) : (
                  <EmptyState
                    icon={<CalendarDays className="h-5 w-5" />}
                    title="Your calendar is wide open"
                    description="Find a course-mate, choose a time, and send your first session request."
                    action={<Button onClick={() => onNavigate("discover")}>Explore peer tutors <ArrowRight className="h-4 w-4" /></Button>}
                  />
                )}
              </div>
            </Card>

            <StudyHallCard countdown={countdown} onNavigate={onNavigate} />
          </div>

          <section className="mt-8">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-burgundy-700">Recommended for you</p>
                <h2 className="mt-1 font-editorial text-2xl">Peers you can learn from</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate("discover")}>View all <ArrowRight className="h-4 w-4" /></Button>
            </div>
            {tutors.length ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {tutors.slice(0, 3).map((tutor) => (
                  <CompactTutorCard key={tutor.id} tutor={tutor} onRequest={() => onRequestTutor(tutor)} />
                ))}
              </div>
            ) : (
              <EmptyState title="No tutors yet" description="New verified peer tutors will appear here as they join your campus." />
            )}
          </section>
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={MessageSquareText} label="Requests to review" value={incomingPending.length} note="Students waiting for you" />
            <StatCard icon={CheckCircle2} label="Sessions completed" value={completed.filter((request) => request.direction === "incoming").length} note="Peer learning delivered" />
            <StatCard icon={BookOpenCheck} label="Courses you offer" value={user.subjects.length} note={user.isAvailable ? "Profile is discoverable" : "Profile is paused"} />
          </div>

          <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-burgundy-700">Your tutor desk</p>
                  <h2 className="mt-1 font-editorial text-2xl">Requests to review</h2>
                </div>
                {incomingPending.length ? <Badge tone="warning">{incomingPending.length} pending</Badge> : null}
              </div>
              <div className="p-5 sm:p-6">
                {incomingPending.length ? (
                  <div className="space-y-3">
                    {incomingPending.slice(0, 3).map((request) => (
                      <div key={request.id} className="rounded-2xl border border-line p-4">
                        <div className="flex items-start gap-3">
                          <Avatar name={request.requester.fullName} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold">{request.requester.fullName}</p>
                              <Badge tone="rose">{request.courseCode}</Badge>
                            </div>
                            <p className="mt-1 text-xs leading-5 text-stonewarm">{request.topic} · {formatDate(request.preferredDate)} at {formatTime(request.preferredTime)}</p>
                          </div>
                          <StatusBadge status={request.status} />
                        </div>
                        <div className="mt-3 flex justify-end">
                          <Button size="sm" variant="secondary" onClick={() => onNavigate("sessions")}>Review request <ChevronRight className="h-3.5 w-3.5" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={<Sparkles className="h-5 w-5" />}
                    title="You are all caught up"
                    description="New student requests will appear here. Keep your subjects and availability current so the right students can find you."
                    action={<Button variant="secondary" onClick={() => onNavigate("profile")}>Update availability</Button>}
                  />
                )}
              </div>
            </Card>

            <div className="space-y-5">
              <Card className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-burgundy-700">Tutor profile</p>
                    <h2 className="mt-1 font-editorial text-2xl">How students see you</h2>
                  </div>
                  <span className={`mt-1 h-2.5 w-2.5 rounded-full ${user.isAvailable ? "bg-emerald-600" : "bg-stone-400"}`} title={user.isAvailable ? "Available" : "Paused"} />
                </div>
                <div className="mt-5 flex items-center gap-3">
                  <Avatar name={user.fullName} size="lg" />
                  <div>
                    <p className="font-semibold">{user.fullName}</p>
                    <p className="mt-1 text-xs text-stonewarm">{user.department} · {user.level}</p>
                    <div className="mt-1.5">
                      <RatingSummary avgRating={user.avgRating} ratingCount={user.ratingCount} />
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {user.subjects.length ? user.subjects.slice(0, 5).map((subject) => <Badge key={subject} tone="rose">{subject}</Badge>) : <p className="text-xs text-stonewarm">No subjects added yet.</p>}
                </div>
                <div className="mt-5 space-y-2 border-t border-line pt-4 text-xs text-stonewarm">
                  <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> {user.campusSpot || "Add your preferred campus spot"}</p>
                  <p className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5" /> {user.rateType === "free" ? "Free peer help" : user.hourlyRate ? `${formatNaira(user.hourlyRate)}/hour` : "Custom rate"}</p>
                </div>
                <Button variant="secondary" className="mt-5 w-full" onClick={() => onNavigate("profile")}>Edit profile</Button>
              </Card>
              <StudyHallCard countdown={countdown} onNavigate={onNavigate} compact />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note }: { icon: typeof CalendarDays; label: string; value: number; note: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700"><Icon className="h-5 w-5" /></div>
        <span className="font-editorial text-4xl text-burgundy-800">{value}</span>
      </div>
      <p className="mt-4 text-sm font-semibold text-ink">{label}</p>
      <p className="mt-1 truncate text-xs text-stonewarm">{note}</p>
    </Card>
  );
}

function SessionHighlight({ request, onNavigate }: { request: MatchRequestView; onNavigate: (view: AppView) => void }) {
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Avatar name={request.counterpart.fullName} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-editorial text-2xl">{request.topic}</h3>
            <StatusBadge status={request.status} />
          </div>
          <p className="mt-2 text-sm text-stonewarm">with <span className="font-semibold text-ink">{request.counterpart.fullName}</span> · {request.counterpart.department}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="rose">{request.courseCode}</Badge>
            <Badge tone="neutral"><CalendarDays className="h-3 w-3" /> {formatDate(request.preferredDate)} · {formatTime(request.preferredTime)}</Badge>
            <Badge tone="neutral">{request.mode === "online" ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />} {shortMeetupLabels[request.mode]}</Badge>
          </div>
        </div>
      </div>
      {request.contact ? (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs font-semibold text-emerald-900">Session details unlocked</p>
          <p className="mt-1 text-sm leading-6 text-emerald-950">{request.contact.campusSpot || "Contact your tutor to agree on a meetup spot."}</p>
          <p className="mt-1 text-xs text-emerald-800">{request.contact.email}</p>
        </div>
      ) : null}
      <div className="mt-5 flex justify-end">
        <Button variant="secondary" onClick={() => onNavigate("sessions")}>Open session details <ArrowRight className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}

function StudyHallCard({ countdown, onNavigate, compact = false }: { countdown: ReturnType<typeof countdownParts>; onNavigate: (view: AppView) => void; compact?: boolean }) {
  return (
    <Card className={`relative overflow-hidden ${compact ? "p-5" : "p-5 sm:p-6"}`}>
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-burgundy-100/70" />
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy-700 text-white"><LibraryBig className="h-5 w-5" /></div>
          <Badge tone="rose"><RefreshCw className="h-3 w-3" /> Weekly reset</Badge>
        </div>
        <h2 className={`mt-4 font-editorial ${compact ? "text-xl" : "text-2xl"}`}>The Study Hall is open</h2>
        <p className="mt-2 text-sm leading-6 text-stonewarm">Quick questions, course tags, and peer help—fresh every Monday.</p>
        <div className="mt-5 grid grid-cols-4 gap-2">
          {[
            [countdown.days, "days"],
            [countdown.hours, "hrs"],
            [countdown.minutes, "min"],
            [countdown.seconds, "sec"]
          ].map(([value, label]) => (
            <div key={label} className="rounded-xl border border-line bg-canvas py-2.5 text-center">
              <p className="font-editorial text-xl text-burgundy-800">{String(value).padStart(2, "0")}</p>
              <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-stonewarm">{label}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-[10px] text-stonewarm">Monday 00:00 WAT · unpinned posts clear automatically</p>
        <Button variant={compact ? "secondary" : "primary"} className="mt-4 w-full" onClick={() => onNavigate("hall")}>Enter Study Hall <ArrowRight className="h-4 w-4" /></Button>
      </div>
    </Card>
  );
}

function CompactTutorCard({ tutor, onRequest }: { tutor: TutorCard; onRequest: () => void }) {
  return (
    <Card className="p-5 transition hover:border-burgundy-200 hover:shadow-soft">
      <div className="flex items-start gap-3">
        <Avatar name={tutor.fullName} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-semibold">{tutor.fullName}</p>
            <VerificationBadge verified compact />
          </div>
          <p className="mt-1 truncate text-xs text-stonewarm">{tutor.department} · {tutor.level}</p>
          <div className="mt-1.5">
            <RatingSummary avgRating={tutor.avgRating} ratingCount={tutor.ratingCount} />
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {tutor.subjects.slice(0, 3).map((subject) => <Badge key={subject} tone="neutral">{subject}</Badge>)}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
        <span className="text-xs font-semibold text-burgundy-700">{tutor.rateType === "free" ? "Free peer help" : tutor.hourlyRate ? `${formatNaira(tutor.hourlyRate)}/hr` : "Custom rate"}</span>
        <Button size="sm" variant="soft" onClick={onRequest}>Request <ArrowRight className="h-3.5 w-3.5" /></Button>
      </div>
    </Card>
  );
}
