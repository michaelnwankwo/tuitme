"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Inbox,
  LockKeyhole,
  Mail,
  MapPin,
  MessageSquareText,
  RefreshCw,
  Send,
  Star,
  Video,
  X
} from "lucide-react";
import type { MatchRequestView, MatchStatus } from "@/lib/types";
import {
  formatDate,
  formatTime,
  meetupLabels,
  relativeTime,
  shortMeetupLabels,
  statusLabels
} from "@/lib/utils";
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
import type { AppView } from "./app-shell";
import { RatingDialog } from "./rating-dialog";
import { StarRow } from "./stars";

type DirectionFilter = "all" | "incoming" | "outgoing";
type SessionAction = "accept" | "decline" | "complete" | "cancel";

export function Sessions({
  requests,
  loading,
  error,
  onAction,
  onNavigate,
  onRefresh,
  onRate
}: {
  requests: MatchRequestView[];
  loading: boolean;
  error: string;
  onAction: (id: string, action: SessionAction) => Promise<void>;
  onNavigate: (view: AppView) => void;
  onRefresh: () => void;
  onRate: (requestId: string, stars: number, note: string) => Promise<void>;
}) {
  const [direction, setDirection] = useState<DirectionFilter>("all");
  const [status, setStatus] = useState<MatchStatus | "all">("all");
  const [busyId, setBusyId] = useState("");
  const [ratingTarget, setRatingTarget] = useState<MatchRequestView | null>(null);

  const counts = {
    all: requests.length,
    incoming: requests.filter((request) => request.direction === "incoming").length,
    outgoing: requests.filter((request) => request.direction === "outgoing").length
  };

  const filtered = useMemo(
    () => requests.filter((request) => {
      if (direction !== "all" && request.direction !== direction) return false;
      if (status !== "all" && request.status !== status) return false;
      return true;
    }),
    [requests, direction, status]
  );

  async function perform(id: string, action: SessionAction) {
    setBusyId(id);
    try {
      await onAction(id, action);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div>
      <PageHeading
        eyebrow="Session requests"
        title="From request to real progress."
        description="Review incoming requests, track the help you have asked for, and keep every next step clear."
        action={<Button variant="secondary" onClick={onRefresh}><RefreshCw className="h-4 w-4" /> Refresh</Button>}
      />

      <div className="mb-5 flex w-full rounded-2xl border border-line bg-white p-1.5 sm:w-auto sm:inline-flex">
        {([
          ["all", "All sessions"],
          ["incoming", "Incoming"],
          ["outgoing", "Outgoing"]
        ] as Array<[DirectionFilter, string]>).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setDirection(value)}
            className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition sm:flex-none ${
              direction === value ? "bg-burgundy-700 text-white" : "text-stonewarm hover:bg-burgundy-50 hover:text-burgundy-700"
            }`}
          >
            {label}
            <span className={`rounded-full px-1.5 py-0.5 text-[9px] ${direction === value ? "bg-white/20 text-white" : "bg-stone-100 text-stonewarm"}`}>{counts[value]}</span>
          </button>
        ))}
      </div>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 scrollbar-calm">
        {(["all", "pending", "accepted", "completed", "declined", "cancelled"] as Array<MatchStatus | "all">).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setStatus(value)}
            className={`min-h-8 shrink-0 rounded-full border px-3 text-[11px] font-semibold transition ${
              status === value
                ? "border-burgundy-700 bg-burgundy-100 text-burgundy-800"
                : "border-line bg-white text-stonewarm hover:border-burgundy-300"
            }`}
          >
            {value === "all" ? "Any status" : statusLabels[value]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
      ) : error ? (
        <EmptyState
          icon={<RefreshCw className="h-5 w-5" />}
          title="Sessions could not be loaded"
          description={error}
          action={<Button onClick={onRefresh}>Try again</Button>}
        />
      ) : filtered.length ? (
        <div className="space-y-4">
          {filtered.map((request) => (
            <SessionCard
              key={request.id}
              request={request}
              busy={busyId === request.id}
              onAction={(action) => perform(request.id, action)}
              onRateRequest={() => setRatingTarget(request)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title={requests.length ? "No sessions match this view" : "Your session journey starts here"}
          description={
            requests.length
              ? "Try another direction or status filter to see more requests."
              : direction === "incoming"
                ? "When a student requests your help, their request will appear here."
                : "Find a verified peer tutor and send a specific request for a course or topic."
          }
          action={
            requests.length ? (
              <Button variant="secondary" onClick={() => { setDirection("all"); setStatus("all"); }}>Show all sessions</Button>
            ) : direction !== "incoming" ? (
              <Button onClick={() => onNavigate("discover")}>Find a tutor <ArrowRight className="h-4 w-4" /></Button>
            ) : (
              <Button variant="secondary" onClick={() => onNavigate("profile")}>Improve my tutor profile</Button>
            )
          }
        />
      )}

      {ratingTarget ? (
        <RatingDialog
          open
          tutorName={ratingTarget.counterpart.fullName}
          courseCode={ratingTarget.courseCode}
          onClose={() => setRatingTarget(null)}
          onSubmit={async ({ stars, note }) => {
            await onRate(ratingTarget.id, stars, note);
          }}
        />
      ) : null}
    </div>
  );
}

function SessionCard({
  request,
  busy,
  onAction,
  onRateRequest
}: {
  request: MatchRequestView;
  busy: boolean;
  onAction: (action: SessionAction) => void;
  onRateRequest: () => void;
}) {
  const incoming = request.direction === "incoming";
  const actionablePending = request.status === "pending";
  const canComplete = request.status === "accepted";
  const canCancel = !incoming && (request.status === "pending" || request.status === "accepted");

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-line bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2">
          <Badge tone={incoming ? "rose" : "neutral"}>{incoming ? "Incoming request" : "Your request"}</Badge>
          <StatusBadge status={request.status} />
        </div>
        <div className="flex items-center gap-2 text-[11px] text-stonewarm sm:ml-auto">
          <Clock3 className="h-3.5 w-3.5" />
          {relativeTime(request.createdAt)}
          <span aria-hidden="true">·</span>
          <span className="font-mono">{request.id.slice(0, 8).toUpperCase()}</span>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            <Avatar name={request.counterpart.fullName} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-editorial text-2xl">{request.topic}</h2>
                <Badge tone="rose">{request.courseCode}</Badge>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stonewarm">
                <span>{incoming ? "From" : "To"} <strong className="text-ink">{request.counterpart.fullName}</strong></span>
                <VerificationBadge verified={request.counterpart.verificationStatus === "verified"} compact />
              </div>
              <p className="mt-1 text-xs text-stonewarm">{request.counterpart.department} · {request.counterpart.level}</p>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2 md:w-64 md:grid-cols-1">
            <div className="rounded-xl border border-line bg-canvas px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-stonewarm">Preferred time</p>
              <p className="mt-1 text-xs font-semibold">{formatDate(request.preferredDate)} · {formatTime(request.preferredTime)}</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-stonewarm">Format</p>
              <p className="mt-1 flex items-center gap-1 text-xs font-semibold">
                {request.mode === "online" ? <Video className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
                {shortMeetupLabels[request.mode]} · {request.durationMinutes}m
              </p>
            </div>
          </div>
        </div>

        {request.message ? (
          <div className="mt-5 rounded-xl border border-line bg-canvas p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-stonewarm"><MessageSquareText className="h-3.5 w-3.5" /> Session note</p>
            <p className="mt-2 text-sm leading-6 text-ink">{request.message}</p>
          </div>
        ) : null}

        {request.responseNote ? (
          <div className="mt-3 rounded-xl border border-burgundy-200 bg-burgundy-50 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-burgundy-700">Tutor response</p>
            <p className="mt-1.5 text-sm leading-6 text-burgundy-950">{request.responseNote}</p>
          </div>
        ) : null}

        {request.status === "completed" ? (
          request.rating ? (
            <div className="mt-4 rounded-xl border border-[#F0DFB2] bg-[#FDF9EC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#8A6408]">
                  {incoming ? "Student's rating" : "Your rating"}
                </p>
                <StarRow value={request.rating.stars} />
              </div>
              {request.rating.note ? (
                <p className="mt-2 text-sm leading-6 text-ink">{request.rating.note}</p>
              ) : (
                <p className="mt-2 text-xs text-stonewarm">No written note was added.</p>
              )}
              <p className="mt-2 text-[10px] text-stonewarm">
                {request.rating.stars} out of 5 · {relativeTime(request.rating.createdAt)}
              </p>
            </div>
          ) : incoming ? (
            <div className="mt-4 flex items-center gap-2 text-[11px] leading-5 text-stonewarm">
              <Star className="h-3.5 w-3.5" aria-hidden="true" /> The student has not rated this session yet.
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#F0DFB2] bg-[#FDF9EC] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[#6B4B06]">How was this session?</p>
                <p className="mt-1 text-[11px] leading-5 text-stonewarm">
                  Rate {request.counterpart.fullName} to help other students choose with confidence.
                </p>
              </div>
              <Button size="sm" onClick={onRateRequest} className="shrink-0">
                <Star className="h-3.5 w-3.5 fill-[#EAB308] text-[#D99B06]" strokeWidth={1.6} /> Rate this session
              </Button>
            </div>
          )
        ) : null}

        {request.contact ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900"><CheckCircle2 className="h-4 w-4" /> Contact & meetup details unlocked</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <a href={`mailto:${request.contact.email}`} className="flex items-center gap-2 text-sm font-medium text-emerald-950 hover:underline">
                <Mail className="h-4 w-4" /> {request.contact.email}
              </a>
              <p className="flex items-start gap-2 text-sm leading-5 text-emerald-950">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {request.contact.campusSpot || meetupLabels[request.mode]}
              </p>
            </div>
          </div>
        ) : request.status === "pending" ? (
          <div className="mt-4 flex items-center gap-2 text-[11px] leading-5 text-stonewarm">
            <LockKeyhole className="h-3.5 w-3.5" /> Contact and meetup details stay private until the tutor accepts.
          </div>
        ) : null}

        <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 text-[10px] text-stonewarm">
            <span className={`h-2 w-2 rounded-full ${request.status === "pending" ? "bg-amber-500" : request.status === "accepted" ? "bg-emerald-600" : request.status === "completed" ? "bg-burgundy-700" : "bg-stone-400"}`} />
            {request.status === "pending"
              ? incoming ? "Your response is needed" : "Waiting for the tutor's response"
              : request.status === "accepted"
                ? "Session accepted — you are good to meet"
                : request.status === "completed"
                  ? "Learning session completed"
                  : request.status === "declined"
                    ? "This request was declined"
                    : "This request was cancelled"}
          </div>
          <div className="flex flex-wrap gap-2">
            {incoming && actionablePending ? (
              <>
                <Button size="sm" variant="danger" loading={busy} onClick={() => onAction("decline")}><X className="h-3.5 w-3.5" /> Decline</Button>
                <Button size="sm" loading={busy} onClick={() => onAction("accept")}><Check className="h-3.5 w-3.5" /> Accept request</Button>
              </>
            ) : null}
            {canComplete ? <Button size="sm" variant="soft" loading={busy} onClick={() => onAction("complete")}><CheckCircle2 className="h-3.5 w-3.5" /> Mark completed</Button> : null}
            {canCancel ? <Button size="sm" variant="secondary" loading={busy} onClick={() => onAction("cancel")}>Cancel request</Button> : null}
          </div>
        </div>
      </div>
    </Card>
  );
}
