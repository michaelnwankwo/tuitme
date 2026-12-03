"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  HandHelping,
  LibraryBig,
  Megaphone,
  MessageSquareText,
  Pin,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UsersRound
} from "lucide-react";
import { useNow } from "@/lib/client/hooks";
import type {
  HallMessageView,
  HallPostKind,
  UserProfile
} from "@/lib/types";
import {
  countdownParts,
  formatCourseCode,
  nextWeeklyReset,
  relativeTime,
  roleLabel
} from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeading,
  Skeleton,
  Textarea,
  VerificationBadge
} from "./ui";

const kindMeta: Record<HallPostKind, { label: string; shortLabel: string; icon: typeof Megaphone }> = {
  shoutout: { label: "Shoutout", shortLabel: "Shoutout", icon: Megaphone },
  need_tutor: { label: "Need a tutor", shortLabel: "Need a tutor", icon: HandHelping },
  offering_help: { label: "Offering help", shortLabel: "Offering help", icon: Sparkles }
};

export function Hall({
  user,
  messages,
  resetAt,
  weekStartedAt,
  loading,
  error,
  onPost,
  onRefresh,
  onRequestFromPost,
  onVerify
}: {
  user: UserProfile;
  messages: HallMessageView[];
  resetAt: string | null;
  weekStartedAt: string | null;
  loading: boolean;
  error: string;
  onPost: (input: { kind: HallPostKind; courseCode: string; body: string }) => Promise<void>;
  onRefresh: () => Promise<void> | void;
  onRequestFromPost: (message: HallMessageView) => void;
  onVerify: () => void;
}) {
  const now = useNow(1000);
  const [kind, setKind] = useState<HallPostKind>("shoutout");
  const [courseCode, setCourseCode] = useState("");
  const [body, setBody] = useState("");
  const [filter, setFilter] = useState<HallPostKind | "all">("all");
  const [query, setQuery] = useState("");
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState("");
  const resetHandled = useRef(false);

  const effectiveReset = resetAt || nextWeeklyReset(new Date(now)).toISOString();
  const effectiveWeekStart = weekStartedAt || new Date(new Date(effectiveReset).getTime() - 7 * 86400000).toISOString();
  const millisecondsLeft = new Date(effectiveReset).getTime() - now;
  const countdown = countdownParts(millisecondsLeft);
  const weekDuration = new Date(effectiveReset).getTime() - new Date(effectiveWeekStart).getTime();
  const elapsed = now - new Date(effectiveWeekStart).getTime();
  const progress = Math.min(100, Math.max(0, (elapsed / weekDuration) * 100));

  useEffect(() => {
    if (millisecondsLeft <= 0 && !resetHandled.current) {
      resetHandled.current = true;
      void onRefresh();
    }
    if (millisecondsLeft > 0) resetHandled.current = false;
  }, [millisecondsLeft, onRefresh]);

  const filteredMessages = useMemo(() => {
    const term = query.trim().toLowerCase();
    return messages.filter((message) => {
      if (filter !== "all" && message.kind !== filter) return false;
      if (!term) return true;
      return [
        message.body,
        message.courseCode,
        message.author.fullName,
        message.author.department
      ].join(" ").toLowerCase().includes(term);
    });
  }, [messages, filter, query]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPosting(true);
    setPostError("");
    try {
      await onPost({ kind, courseCode: formatCourseCode(courseCode), body: body.trim() });
      setBody("");
      setCourseCode("");
      setKind("shoutout");
      setFilter("all");
    } catch (caught) {
      setPostError(caught instanceof Error ? caught.message : "Your post could not be published.");
    } finally {
      setPosting(false);
    }
  }

  if (user.verificationStatus !== "verified") {
    return (
      <div>
        <PageHeading eyebrow="Weekly campus study hall" title="A fresh place to ask, offer, and belong." />
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="Verify your student ID to enter"
          description="The Study Hall is a trusted space for verified campus members. Complete the quick verification step on your profile first."
          action={<Button onClick={onVerify}>Go to verification <ArrowRight className="h-4 w-4" /></Button>}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeading
        eyebrow="Weekly campus study hall"
        title="What is everyone working on?"
        description="A lightweight shared room for quick questions and useful offers. No media, no clutter, no endless archive."
        action={<Button variant="secondary" onClick={() => void onRefresh()} loading={loading}><RefreshCw className="h-4 w-4" /> Refresh</Button>}
      />

      <Card className="relative mb-6 overflow-hidden border-burgundy-200 bg-burgundy-50/70 p-5 sm:p-6">
        <div className="paper-texture pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-burgundy-700 text-white shadow-sm">
              <LibraryBig className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-editorial text-2xl text-burgundy-950">This week&apos;s Study Hall</h2>
                <Badge tone="rose"><RefreshCw className="h-3 w-3" /> Auto-clearing</Badge>
              </div>
              <p className="mt-1.5 max-w-xl text-sm leading-6 text-burgundy-900/75">Unpinned posts permanently clear every Monday at 00:00 WAT. Pinned campus notices stay put.</p>
            </div>
          </div>
          <div className="shrink-0 rounded-2xl border border-burgundy-200 bg-white/85 p-3 shadow-sm">
            <p className="mb-2 flex items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-burgundy-700"><Clock3 className="h-3 w-3" /> Next reset</p>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                [countdown.days, "days"],
                [countdown.hours, "hrs"],
                [countdown.minutes, "min"],
                [countdown.seconds, "sec"]
              ].map(([value, label]) => (
                <div key={label} className="min-w-12 rounded-lg bg-burgundy-50 px-2 py-1.5 text-center">
                  <p className="font-editorial text-xl leading-none text-burgundy-800">{String(value).padStart(2, "0")}</p>
                  <p className="mt-1 text-[8px] font-semibold uppercase tracking-wider text-stonewarm">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="relative mt-5">
          <div className="h-1.5 overflow-hidden rounded-full bg-burgundy-200/70">
            <div className="h-full rounded-full bg-burgundy-700 transition-[width] duration-1000" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[9px] font-semibold uppercase tracking-wider text-burgundy-800/60">
            <span>Week started</span><span>{Math.round(progress)}% through this cycle</span><span>Monday reset</span>
          </div>
        </div>
      </Card>

      <div className="grid items-start gap-6 xl:grid-cols-[360px_1fr]">
        <div className="xl:sticky xl:top-[96px]">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700"><MessageSquareText className="h-4 w-4" /></div>
              <div>
                <h2 className="font-editorial text-xl">Post to the hall</h2>
                <p className="text-[10px] text-stonewarm">Posting as {user.fullName.split(" ")[0]}</p>
              </div>
            </div>
            <form onSubmit={submit} className="mt-5">
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-line bg-canvas p-1">
                {(Object.keys(kindMeta) as HallPostKind[]).map((item) => {
                  const Icon = kindMeta[item].icon;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setKind(item)}
                      aria-pressed={kind === item}
                      className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[9px] font-semibold transition ${
                        kind === item ? "bg-burgundy-700 text-white shadow-sm" : "text-stonewarm hover:bg-white hover:text-burgundy-700"
                      }`}
                    >
                      <Icon className="h-4 w-4" /> {kindMeta[item].shortLabel}
                    </button>
                  );
                })}
              </div>

              <label className="mt-4 block">
                <span className="mb-1.5 block text-xs font-semibold">Course code {kind === "shoutout" ? <span className="font-normal text-stonewarm">(optional)</span> : null}</span>
                <Input
                  value={courseCode}
                  onChange={(event) => setCourseCode(formatCourseCode(event.target.value))}
                  placeholder="e.g. CSC 201"
                  className="uppercase"
                  required={kind !== "shoutout"}
                  maxLength={24}
                />
              </label>

              <label className="mt-4 block">
                <span className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                  Your message
                  <span className={`font-normal ${body.length >= 260 ? "text-amber-700" : "text-stonewarm"}`}>{body.length}/280</span>
                </span>
                <Textarea
                  value={body}
                  onChange={(event) => setBody(event.target.value.slice(0, 280))}
                  placeholder={
                    kind === "need_tutor"
                      ? "What topic are you stuck on, and when would you like help?"
                      : kind === "offering_help"
                        ? "What can you help with? Add a time or available spots…"
                        : "Share a quick study update with your campus…"
                  }
                  rows={5}
                  maxLength={280}
                  required
                />
              </label>

              {postError ? <div role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-800">{postError}</div> : null}
              <Button type="submit" className="mt-4 w-full" loading={posting} disabled={!body.trim() || (kind !== "shoutout" && !courseCode.trim())}>
                <Send className="h-4 w-4" /> Publish to Study Hall
              </Button>
              <p className="mt-3 text-center text-[10px] leading-4 text-stonewarm">Text only · 280 characters · Clears at the next Monday reset</p>
            </form>
          </Card>
        </div>

        <div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-calm">
              {(["all", "need_tutor", "offering_help", "shoutout"] as Array<HallPostKind | "all">).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`min-h-9 shrink-0 rounded-full border px-3 text-[11px] font-semibold transition ${
                    filter === item
                      ? "border-burgundy-700 bg-burgundy-700 text-white"
                      : "border-line bg-white text-stonewarm hover:border-burgundy-300 hover:text-burgundy-700"
                  }`}
                >
                  {item === "all" ? "All posts" : kindMeta[item].label}
                </button>
              ))}
            </div>
            <div className="relative sm:w-52">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stonewarm" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter this week…" className="min-h-9 pl-9 text-xs" aria-label="Filter Study Hall posts" />
            </div>
          </div>

          {loading && messages.length === 0 ? (
            <div className="space-y-3"><Skeleton className="h-44" /><Skeleton className="h-44" /><Skeleton className="h-44" /></div>
          ) : error && messages.length === 0 ? (
            <EmptyState
              icon={<RefreshCw className="h-5 w-5" />}
              title="The Study Hall did not load"
              description={error}
              action={<Button onClick={() => void onRefresh()}>Try again</Button>}
            />
          ) : filteredMessages.length ? (
            <div className="space-y-3">
              {filteredMessages.map((message) => (
                <HallPostCard key={message.id} message={message} now={now} onRequest={() => onRequestFromPost(message)} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<LibraryBig className="h-5 w-5" />}
              title={messages.length ? "No posts match this filter" : "A fresh week, a blank page"}
              description={messages.length ? "Try another post type or clear your search to see the whole room." : "Be the first to ask for help or offer what you know. Your post will stay here until the Monday reset."}
              action={messages.length ? <Button variant="secondary" onClick={() => { setFilter("all"); setQuery(""); }}>Show all posts</Button> : undefined}
            />
          )}

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-line bg-white/70 p-4 text-xs leading-5 text-stonewarm">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-burgundy-700" />
            <p><strong className="text-ink">Storage-safe by design.</strong> Expired rows are excluded on every read and permanently removed by the cleanup cycle. Only pinned admin notices are preserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function HallPostCard({ message, now, onRequest }: { message: HallMessageView; now: number; onRequest: () => void }) {
  const meta = kindMeta[message.kind];
  const Icon = meta.icon;

  return (
    <Card className={`p-5 ${message.isPinned ? "border-burgundy-200 bg-burgundy-50/60" : ""}`}>
      <div className="flex items-start gap-3">
        {message.isSystem ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-burgundy-200 bg-burgundy-700 text-white"><LibraryBig className="h-4 w-4" /></div>
        ) : (
          <Avatar name={message.author.fullName} />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-semibold">{message.author.fullName}</p>
            {!message.isSystem ? <VerificationBadge verified compact /> : null}
            {message.isOwn ? <Badge tone="neutral">You</Badge> : null}
            <span className="text-[10px] text-stonewarm">· {relativeTime(message.createdAt, now)}</span>
          </div>
          <p className="mt-0.5 text-[10px] text-stonewarm">{message.isSystem ? "Official campus notice" : `${message.author.department} · ${roleLabel(message.author.role)}`}</p>
        </div>
        {message.isPinned ? <Pin className="h-4 w-4 shrink-0 text-burgundy-700" aria-label="Pinned notice" /> : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone={message.kind === "need_tutor" ? "warning" : message.kind === "offering_help" ? "success" : "rose"}>
          <Icon className="h-3 w-3" /> {meta.label}
        </Badge>
        {message.courseCode ? <Badge tone="neutral"><BookOpen className="h-3 w-3" /> {message.courseCode}</Badge> : null}
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-ink">{message.body}</p>

      <div className="mt-4 flex flex-col gap-3 border-t border-line/80 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="inline-flex items-center gap-1.5 text-[10px] text-stonewarm">
          {message.isPinned ? <><Pin className="h-3 w-3" /> Pinned · preserved after the weekly reset</> : <><Clock3 className="h-3 w-3" /> Clears at Monday 00:00 WAT</>}
        </p>
        {message.kind === "offering_help" && !message.isOwn && !message.isSystem ? (
          <Button size="sm" variant="soft" onClick={onRequest}><CalendarPlus className="h-3.5 w-3.5" /> Request session</Button>
        ) : null}
      </div>
    </Card>
  );
}
