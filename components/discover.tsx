"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarPlus,
  Check,
  Clock3,
  Compass,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  UsersRound,
  Video,
  X
} from "lucide-react";
import { api } from "@/lib/client/api";
import type {
  MeetupMode,
  RatingSummary as RatingSummaryData,
  SessionRatingView,
  TutorCard
} from "@/lib/types";
import {
  formatNaira,
  meetupLabels,
  relativeTime,
  shortMeetupLabels
} from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeading,
  Select,
  Skeleton,
  VerificationBadge
} from "./ui";
import { RatingSummary, StarRow } from "./stars";

interface TutorsResponse {
  tutors: TutorCard[];
  subjects: string[];
}

export function Discover({ onRequestTutor }: { onRequestTutor: (tutor: TutorCard) => void }) {
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("");
  const [mode, setMode] = useState("");
  const [price, setPrice] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [tutors, setTutors] = useState<TutorCard[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [selectedTutor, setSelectedTutor] = useState<TutorCard | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (subject) params.set("subject", subject);
        if (mode) params.set("mode", mode);
        const data = await api<TutorsResponse>(`/api/tutors?${params.toString()}`, {
          signal: controller.signal
        });
        setTutors(data.tutors);
        setSubjects(data.subjects);
      } catch (caught) {
        if (!controller.signal.aborted) {
          setError(caught instanceof Error ? caught.message : "Could not load tutors.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, query ? 250 : 0);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, subject, mode, reloadToken]);

  useEffect(() => {
    function closeSuggestions(event: MouseEvent) {
      if (!searchRef.current?.contains(event.target as Node)) setSearchFocused(false);
    }
    document.addEventListener("mousedown", closeSuggestions);
    return () => document.removeEventListener("mousedown", closeSuggestions);
  }, []);

  const visibleTutors = useMemo(
    () => tutors.filter((tutor) => {
      if (availableOnly && !tutor.isAvailable) return false;
      if (price === "free" && tutor.rateType !== "free") return false;
      if (price === "paid" && tutor.rateType !== "paid") return false;
      return true;
    }),
    [tutors, availableOnly, price]
  );

  const suggestions = useMemo(() => {
    const term = query.trim().toUpperCase();
    if (!term) return subjects.slice(0, 6);
    return subjects
      .filter((item) => item.includes(term))
      .slice(0, 6);
  }, [query, subjects]);

  function clearFilters() {
    setQuery("");
    setSubject("");
    setMode("");
    setPrice("");
    setAvailableOnly(false);
  }

  const hasFilters = Boolean(query || subject || mode || price || availableOnly);

  return (
    <div>
      <PageHeading
        eyebrow="Peer tutor discovery"
        title="Find someone who makes it click."
        description="Search by course code, topic, or department. Every tutor here has a verified campus ID."
        action={<Badge tone="rose" className="min-h-8 px-3">{visibleTutors.length} {visibleTutors.length === 1 ? "tutor" : "tutors"}</Badge>}
      />

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <div ref={searchRef} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-stonewarm" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setSearchFocused(true)}
              placeholder="Search MTH 201, pointers, accounting…"
              className="pl-10 pr-10"
              aria-label="Search tutors by course, topic, or department"
              autoComplete="off"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} className="absolute right-3 top-3 rounded-md p-1 text-stonewarm hover:bg-stone-100" aria-label="Clear search">
                <X className="h-4 w-4" />
              </button>
            ) : null}
            {searchFocused && suggestions.length ? (
              <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 rounded-xl border border-line bg-white p-2 shadow-soft">
                <p className="px-2 pb-1.5 pt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-stonewarm">Course tags</p>
                {suggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-burgundy-50"
                    onClick={() => {
                      setSubject(item);
                      setQuery("");
                      setSearchFocused(false);
                    }}
                  >
                    <span className="font-semibold text-burgundy-800">{item}</span>
                    <span className="text-xs text-stonewarm">Filter by course</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <Button variant={showFilters ? "soft" : "secondary"} onClick={() => setShowFilters((current) => !current)} aria-expanded={showFilters}>
            <SlidersHorizontal className="h-4 w-4" /> Filters
            {hasFilters ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-burgundy-700 text-[10px] text-white">!</span> : null}
          </Button>
        </div>

        {showFilters ? (
          <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold">Meetup mode</span>
              <Select value={mode} onChange={(event) => setMode(event.target.value)}>
                <option value="">Any mode</option>
                <option value="in_person">In-person campus spot</option>
                <option value="online">Online</option>
                <option value="study_group">Study group</option>
              </Select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold">Session cost</span>
              <Select value={price} onChange={(event) => setPrice(event.target.value)}>
                <option value="">Free or paid</option>
                <option value="free">Free peer help</option>
                <option value="paid">Custom rate</option>
              </Select>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 self-end rounded-xl border border-line bg-white px-3.5 py-2.5">
              <input type="checkbox" checked={availableOnly} onChange={(event) => setAvailableOnly(event.target.checked)} className="h-4 w-4 accent-burgundy-700" />
              <span className="text-sm font-medium">Available now only</span>
            </label>
          </div>
        ) : null}

        {hasFilters ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {subject ? <FilterChip label={subject} onClear={() => setSubject("")} /> : null}
            {mode ? <FilterChip label={shortMeetupLabels[mode as MeetupMode]} onClear={() => setMode("")} /> : null}
            {price ? <FilterChip label={price === "free" ? "Free peer help" : "Custom rate"} onClear={() => setPrice("")} /> : null}
            {availableOnly ? <FilterChip label="Available now" onClear={() => setAvailableOnly(false)} /> : null}
            <button type="button" onClick={clearFilters} className="px-2 text-xs font-semibold text-burgundy-700 hover:underline">Clear all</button>
          </div>
        ) : null}
      </Card>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => <Skeleton key={item} className="h-80" />)}
          </div>
        ) : error ? (
          <EmptyState
            icon={<RefreshCw className="h-5 w-5" />}
            title="We could not load tutors"
            description={error}
            action={<Button onClick={() => setReloadToken((value) => value + 1)}>Try again</Button>}
          />
        ) : visibleTutors.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleTutors.map((tutor) => (
              <TutorCardView
                key={tutor.id}
                tutor={tutor}
                onView={() => setSelectedTutor(tutor)}
                onRequest={() => onRequestTutor(tutor)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Compass className="h-5 w-5" />}
            title="No exact matches yet"
            description="Try a broader course code, remove a filter, or check back as more verified peers join your campus."
            action={hasFilters ? <Button variant="secondary" onClick={clearFilters}>Clear all filters</Button> : undefined}
          />
        )}
      </div>

      <Modal
        open={selectedTutor !== null}
        onClose={() => setSelectedTutor(null)}
        title="Tutor profile"
        description="Verified peer-to-peer support, on your terms."
        size="lg"
        footer={
          selectedTutor ? (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-stonewarm">Contact details unlock after your request is accepted.</p>
              <Button disabled={!selectedTutor.isAvailable} onClick={() => onRequestTutor(selectedTutor)}>
                <CalendarPlus className="h-4 w-4" /> {selectedTutor.isAvailable ? "Request a session" : "Currently unavailable"}
              </Button>
            </div>
          ) : null
        }
      >
        {selectedTutor ? <TutorProfile tutor={selectedTutor} /> : null}
      </Modal>
    </div>
  );
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button type="button" onClick={onClear} className="inline-flex items-center gap-1.5 rounded-full border border-burgundy-200 bg-burgundy-100 px-3 py-1.5 text-xs font-semibold text-burgundy-700 hover:bg-burgundy-200">
      {label} <X className="h-3 w-3" />
    </button>
  );
}

function TutorCardView({ tutor, onView, onRequest }: { tutor: TutorCard; onView: () => void; onRequest: () => void }) {
  return (
    <Card className="flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-burgundy-200 hover:shadow-soft">
      <div className="flex items-start gap-3">
        <Avatar name={tutor.fullName} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="truncate text-sm font-semibold">{tutor.fullName}</h2>
            <VerificationBadge verified compact />
          </div>
          <div className="mt-1.5">
            <RatingSummary avgRating={tutor.avgRating} ratingCount={tutor.ratingCount} />
          </div>
          <p className="mt-1 truncate text-xs text-stonewarm">{tutor.department}</p>
          <p className="mt-0.5 text-[11px] text-stonewarm">{tutor.level} · {tutor.institution}</p>
        </div>
        <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${tutor.isAvailable ? "bg-emerald-600" : "bg-stone-300"}`} title={tutor.isAvailable ? "Available" : "Unavailable"} />
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {tutor.subjects.slice(0, 4).map((subject) => <Badge key={subject} tone="rose">{subject}</Badge>)}
        {tutor.subjects.length > 4 ? <Badge tone="neutral">+{tutor.subjects.length - 4}</Badge> : null}
      </div>
      <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-stonewarm">{tutor.bio || "Peer tutor ready to help you work through this course."}</p>

      <div className="mt-4 space-y-2 text-xs text-stonewarm">
        <p className="flex items-center gap-2">
          {tutor.meetupModes.includes("online") ? <Video className="h-3.5 w-3.5 shrink-0" /> : <MapPin className="h-3.5 w-3.5 shrink-0" />}
          <span className="truncate">{tutor.meetupModes.map((mode) => shortMeetupLabels[mode]).join(" · ")}</span>
        </p>
        {tutor.campusSpot ? <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{tutor.campusSpot}</span></p> : null}
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between border-t border-line pt-4">
          <div>
            <p className="text-sm font-bold text-burgundy-800">{tutor.rateType === "free" ? "Free peer help" : tutor.hourlyRate ? `${formatNaira(tutor.hourlyRate)}/hr` : "Custom rate"}</p>
            <p className="mt-0.5 text-[10px] text-stonewarm">{tutor.completedSessions} completed {tutor.completedSessions === 1 ? "session" : "sessions"}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={onView}>Profile</Button>
            <Button size="sm" onClick={onRequest} disabled={!tutor.isAvailable}>Request</Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function TutorProfile({ tutor }: { tutor: TutorCard }) {
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Avatar name={tutor.fullName} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-editorial text-3xl">{tutor.fullName}</h3>
            <VerificationBadge verified />
          </div>
          <p className="mt-2 text-sm text-stonewarm">{tutor.department} · {tutor.level}</p>
          <p className="mt-1 text-sm text-stonewarm">{tutor.institution}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone={tutor.isAvailable ? "success" : "neutral"}>{tutor.isAvailable ? "Available for requests" : "Currently unavailable"}</Badge>
            <Badge tone="rose">{tutor.rateType === "free" ? "Free peer help" : tutor.hourlyRate ? `${formatNaira(tutor.hourlyRate)}/hour` : "Custom rate"}</Badge>
            <Badge tone="neutral"><Check className="h-3 w-3" /> {tutor.completedSessions} completed</Badge>
          </div>
          <div className="mt-3">
            <RatingSummary avgRating={tutor.avgRating} ratingCount={tutor.ratingCount} />
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-[1.2fr_0.8fr]">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-burgundy-700">About this tutor</h4>
          <p className="mt-3 text-sm leading-7 text-stonewarm">{tutor.bio || "A verified peer tutor ready to help you understand your course material."}</p>
          <h4 className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-burgundy-700">Courses offered</h4>
          <div className="mt-3 flex flex-wrap gap-2">
            {tutor.subjects.length ? tutor.subjects.map((subject) => <Badge key={subject} tone="rose" className="px-3 py-1.5">{subject}</Badge>) : <p className="text-sm text-stonewarm">Ask about available subjects in your request.</p>}
          </div>
          <h4 className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-burgundy-700">Recent student feedback</h4>
          <TutorFeedback tutorId={tutor.id} />
        </div>
        <div className="rounded-2xl border border-line bg-canvas p-4">
          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-burgundy-700">Session preferences</h4>
          <div className="mt-4 space-y-4">
            {tutor.meetupModes.map((mode) => (
              <div key={mode} className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-burgundy-700">
                  {mode === "online" ? <Video className="h-4 w-4" /> : mode === "study_group" ? <UsersRound className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                </div>
                <div>
                  <p className="text-xs font-semibold">{meetupLabels[mode]}</p>
                  <p className="mt-1 text-[11px] leading-5 text-stonewarm">
                    {mode === "online" ? "Meet through your preferred online channel." : mode === "study_group" ? "Learn together with a small peer group." : tutor.campusSpot || "Agree on a campus spot after acceptance."}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-[11px] leading-5 text-stonewarm">
            <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Exact contact and meetup details are revealed only after acceptance.
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-burgundy-200 bg-burgundy-50 p-4">
        <Sparkles className="h-5 w-5 shrink-0 text-burgundy-700" />
        <p className="text-xs leading-5 text-burgundy-900"><strong>A good request is specific.</strong> Mention the topic, what you have tried, and what you would like to walk away understanding.</p>
      </div>
    </div>
  );
}


interface RatingsResponse {
  summary: RatingSummaryData;
  ratings: SessionRatingView[];
}

function TutorFeedback({ tutorId }: { tutorId: string }) {
  const [ratings, setRatings] = useState<SessionRatingView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      setLoading(true);
      setError("");
    });
    api<RatingsResponse>(`/api/ratings?tutorId=${encodeURIComponent(tutorId)}`, {
      signal: controller.signal
    })
      .then((data) => setRatings(data.ratings))
      .catch((caught) => {
        if (!controller.signal.aborted) {
          setError(caught instanceof Error ? caught.message : "Could not load feedback.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [tutorId]);

  if (loading) {
    return (
      <div className="mt-3 space-y-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    );
  }

  if (error) {
    return <p className="mt-3 text-xs leading-5 text-red-700">{error}</p>;
  }

  if (!ratings.length) {
    return (
      <p className="mt-3 rounded-xl border border-dashed border-line bg-canvas px-4 py-4 text-xs leading-5 text-stonewarm">
        No written feedback yet. Completed-session ratings will appear here.
      </p>
    );
  }

  return (
    <ul className="mt-3 space-y-3">
      {ratings.map((rating) => (
        <li key={rating.id} className="rounded-xl border border-line bg-canvas p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Avatar name={rating.reviewer.fullName} size="sm" />
              <div>
                <p className="text-xs font-semibold">{rating.reviewer.fullName}</p>
                <p className="text-[10px] text-stonewarm">
                  {rating.courseCode || "Peer session"} · {relativeTime(rating.createdAt)}
                </p>
              </div>
            </div>
            <StarRow value={rating.stars} />
          </div>
          {rating.note ? <p className="mt-2 text-xs leading-5 text-stonewarm">{rating.note}</p> : null}
        </li>
      ))}
    </ul>
  );
}
