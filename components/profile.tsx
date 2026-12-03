"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Fingerprint,
  GraduationCap,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  UserRound,
  X
} from "lucide-react";
import type {
  CampusRole,
  MeetupMode,
  RateType,
  RatingSummary as RatingSummaryData,
  SessionRatingView,
  UserProfile
} from "@/lib/types";
import {
  formatCourseCode,
  formatNaira,
  formatRatingAverage,
  isDemoMatric,
  meetupLabels,
  normalizeMatric,
  relativeTime,
  roleLabel
} from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  Input,
  PageHeading,
  Select,
  Skeleton,
  Textarea,
  VerificationBadge
} from "./ui";
import { api } from "@/lib/client/api";
import { RatingSummary, StarRow } from "./stars";

const courseCatalog = [
  "ACC 101", "ACC 201", "BIO 202", "BCH 301", "BUS 204", "CHM 201",
  "CSC 201", "CSC 202", "CSC 301", "CSC 305", "ECO 202", "ECO 204",
  "ENG 201", "GST 201", "MEE 201", "MTH 101", "MTH 201", "MTH 301",
  "PHY 101", "PHY 201", "POL 201", "PSY 201", "SOC 201", "STA 201"
];

export function Profile({
  user,
  onSave,
  onVerify,
  onLogout
}: {
  user: UserProfile;
  onSave: (updates: Partial<UserProfile>) => Promise<void>;
  onVerify: () => Promise<void>;
  onLogout: () => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [institution, setInstitution] = useState(user.institution);
  const [department, setDepartment] = useState(user.department);
  const [level, setLevel] = useState(user.level);
  const [role, setRole] = useState<CampusRole>(user.role);
  const [bio, setBio] = useState(user.bio);
  const [subjects, setSubjects] = useState<string[]>(user.subjects);
  const [subjectInput, setSubjectInput] = useState("");
  const [meetupModes, setMeetupModes] = useState<MeetupMode[]>(user.meetupModes);
  const [campusSpot, setCampusSpot] = useState(user.campusSpot);
  const [rateType, setRateType] = useState<RateType>(user.rateType);
  const [hourlyRate, setHourlyRate] = useState(user.hourlyRate?.toString() || "1500");
  const [isAvailable, setIsAvailable] = useState(user.isAvailable);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [subjectFocused, setSubjectFocused] = useState(false);

  const suggestions = useMemo(() => {
    const term = subjectInput.trim().toUpperCase();
    return courseCatalog
      .filter((course) => !subjects.includes(course))
      .filter((course) => !term || course.includes(term))
      .slice(0, 7);
  }, [subjectInput, subjects]);

  const tutorEnabled = role === "tutor" || role === "both";
  const completionChecks = [
    { label: "Campus ID verified", done: user.verificationStatus === "verified" },
    { label: "Teaching bio added", done: bio.trim().length >= 30 },
    { label: "At least one subject", done: subjects.length > 0 },
    { label: "Meetup preference set", done: meetupModes.length > 0 },
    { label: "Campus spot or online option", done: Boolean(campusSpot.trim()) || meetupModes.includes("online") }
  ];
  const completion = Math.round((completionChecks.filter((item) => item.done).length / completionChecks.length) * 100);

  function addSubject(value = subjectInput) {
    const formatted = formatCourseCode(value);
    if (formatted.length < 2) return;
    setSubjects((current) => current.includes(formatted) || current.length >= 12 ? current : [...current, formatted]);
    setSubjectInput("");
  }

  function toggleMode(mode: MeetupMode) {
    setMeetupModes((current) =>
      current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode]
    );
  }

  async function verify() {
    setVerifying(true);
    setError("");
    try {
      await onVerify();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Verification failed. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (fullName.trim().length < 2) throw new Error("Enter your full name.");
      if (tutorEnabled && meetupModes.length === 0) throw new Error("Choose at least one meetup mode for your tutor profile.");
      if (rateType === "paid" && (!Number.isFinite(Number(hourlyRate)) || Number(hourlyRate) < 100)) {
        throw new Error("Enter a custom hourly rate of at least ₦100.");
      }
      await onSave({
        fullName: fullName.trim(),
        institution: institution.trim(),
        department: department.trim(),
        level,
        role,
        bio: bio.trim(),
        subjects,
        meetupModes,
        campusSpot: campusSpot.trim(),
        rateType,
        hourlyRate: rateType === "paid" ? Number(hourlyRate) : null,
        isAvailable: tutorEnabled ? isAvailable : false
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Your profile could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeading
        eyebrow="Identity & tutor settings"
        title="Make TuitMe yours."
        description="Your campus identity stays private. Tutors only see the details needed to arrange a useful session."
        action={<VerificationBadge verified={user.verificationStatus === "verified"} />}
      />

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
        <form onSubmit={submit} className="space-y-5">
          <Card className={`overflow-hidden ${user.verificationStatus === "verified" ? "border-emerald-200" : "border-amber-200"}`}>
            <div className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6 ${user.verificationStatus === "verified" ? "bg-emerald-50/60" : "bg-amber-50/70"}`}>
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${user.verificationStatus === "verified" ? "bg-emerald-700 text-white" : "bg-amber-700 text-white"}`}>
                {user.verificationStatus === "verified" ? <BadgeCheck className="h-6 w-6" /> : <Fingerprint className="h-6 w-6" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-editorial text-2xl">{user.verificationStatus === "verified" ? "Your campus ID is verified" : "Verify your campus ID"}</h2>
                  <VerificationBadge verified={user.verificationStatus === "verified"} compact />
                </div>
                <p className="mt-1.5 text-sm leading-6 text-stonewarm">
                  {user.verificationStatus === "verified"
                    ? `${user.matricNo} is uniquely linked to this account${user.verifiedAt ? ` · Verified ${new Date(user.verifiedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}` : ""}.`
                    : `${user.matricNo} is reserved for this account. Complete one-tap local verification to unlock all features.`}
                </p>
              </div>              {user.verificationStatus !== "verified" ? (
                <Button type="button" onClick={verify} loading={verifying} className="shrink-0"><ShieldCheck className="h-4 w-4" /> One-tap verify</Button>
              ) : null}
            </div>
            {user.verificationStatus !== "verified" ? (
              <div className="border-t border-amber-200 bg-white px-5 py-3 text-[11px] leading-5 text-stonewarm sm:px-6">
                <strong className="text-ink">Local testing mode:</strong> any valid ID can be self-verified here. The production SQL migration limits one-tap verification to DEMO-/TEST- IDs; real campus IDs remain pending for registrar/admin review.
              </div>
            ) : null}
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700"><UserRound className="h-5 w-5" /></div>
              <div>
                <h2 className="font-editorial text-2xl">Campus identity</h2>
                <p className="text-xs text-stonewarm">The basics attached to your TuitMe account.</p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input required value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={100} />
              </Field>
              <Field label="Email address" hint="Used for sign-in and accepted-session contact.">
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-stonewarm" />
                  <Input value={user.email} readOnly className="bg-stone-50 pl-10 text-stonewarm" />
                </div>
              </Field>
              <Field label="Matric / Student ID" hint="Normalized and unique. Contact support to change it.">
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-stonewarm" />
                  <Input value={normalizeMatric(user.matricNo)} readOnly className="bg-stone-50 pl-10 font-mono text-xs text-stonewarm" />
                </div>
              </Field>
              <Field label="Campus role" hint="Dual role lets you switch modes without another account.">
                <Select value={role} onChange={(event) => setRole(event.target.value as CampusRole)}>
                  <option value="student">Student</option>
                  <option value="tutor">Tutor</option>
                  <option value="both">Both / Dual role</option>
                </Select>
              </Field>
              <Field label="Institution" className="sm:col-span-2">
                <Input required value={institution} onChange={(event) => setInstitution(event.target.value)} maxLength={160} />
              </Field>
              <Field label="Department">
                <Input required value={department} onChange={(event) => setDepartment(event.target.value)} maxLength={120} />
              </Field>
              <Field label="Level">
                <Select value={level} onChange={(event) => setLevel(event.target.value)}>
                  {["100 Level", "200 Level", "300 Level", "400 Level", "500 Level", "600 Level", "Postgraduate", "Staff"].map((item) => <option key={item}>{item}</option>)}
                </Select>
              </Field>
            </div>
          </Card>

          <Card className={`p-5 sm:p-6 ${!tutorEnabled ? "opacity-75" : ""}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700"><GraduationCap className="h-5 w-5" /></div>
                <div>
                  <h2 className="font-editorial text-2xl">Tutor profile</h2>
                  <p className="text-xs text-stonewarm">What students see when they discover you.</p>
                </div>
              </div>
              {tutorEnabled ? (
                <label className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-canvas px-3 py-2">
                  <input type="checkbox" checked={isAvailable} onChange={(event) => setIsAvailable(event.target.checked)} className="h-4 w-4 accent-burgundy-700" />
                  <span className="text-xs font-semibold">{isAvailable ? "Available for requests" : "Profile paused"}</span>
                </label>
              ) : <Badge tone="neutral">Enable Tutor or Dual role to publish</Badge>}
            </div>

            <fieldset disabled={!tutorEnabled} className="mt-6 space-y-5 disabled:cursor-not-allowed">
              <Field label="Teaching bio" hint={`${bio.length}/500 · A warm, specific bio helps students know what to expect.`}>
                <Textarea value={bio} onChange={(event) => setBio(event.target.value.slice(0, 500))} rows={4} maxLength={500} placeholder="How do you explain difficult ideas? What can a student expect from a session with you?" />
              </Field>

              <div>
                <span className="mb-1.5 block text-xs font-semibold">Courses / subjects offered <span className="font-normal text-stonewarm">({subjects.length}/12)</span></span>
                <div className="relative">
                  <div className="flex gap-2">
                    <Input
                      value={subjectInput}
                      onChange={(event) => setSubjectInput(formatCourseCode(event.target.value))}
                      onFocus={() => setSubjectFocused(true)}
                      onBlur={() => window.setTimeout(() => setSubjectFocused(false), 120)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === ",") {
                          event.preventDefault();
                          addSubject();
                        }
                      }}
                      placeholder="Type a code, e.g. MTH 201"
                      className="uppercase"
                      disabled={subjects.length >= 12}
                    />
                    <Button type="button" variant="secondary" onClick={() => addSubject()} disabled={!subjectInput.trim() || subjects.length >= 12}><Plus className="h-4 w-4" /> Add</Button>
                  </div>
                  {subjectFocused && suggestions.length && subjectInput ? (
                    <div className="absolute inset-x-0 top-[calc(100%+5px)] z-20 rounded-xl border border-line bg-white p-2 shadow-soft">
                      {suggestions.map((course) => (
                        <button key={course} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => addSubject(course)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-burgundy-50">
                          <span className="font-semibold text-burgundy-800">{course}</span><Plus className="h-3.5 w-3.5 text-stonewarm" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="mt-3 flex min-h-8 flex-wrap gap-2">
                  {subjects.length ? subjects.map((subject) => (
                    <span key={subject} className="inline-flex items-center gap-1.5 rounded-full border border-burgundy-200 bg-burgundy-100 px-3 py-1.5 text-xs font-semibold text-burgundy-800">
                      {subject}
                      <button type="button" onClick={() => setSubjects((current) => current.filter((item) => item !== subject))} aria-label={`Remove ${subject}`} className="rounded-full hover:bg-burgundy-200"><X className="h-3 w-3" /></button>
                    </span>
                  )) : <p className="text-xs leading-6 text-stonewarm">Add at least one course you can confidently help with.</p>}
                </div>
              </div>

              <fieldset>
                <legend className="mb-2 text-xs font-semibold">Preferred meetup modes</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(Object.keys(meetupLabels) as MeetupMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => toggleMode(mode)}
                      aria-pressed={meetupModes.includes(mode)}
                      className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition ${
                        meetupModes.includes(mode)
                          ? "border-burgundy-700 bg-burgundy-100 text-burgundy-800"
                          : "border-line bg-white text-stonewarm hover:border-burgundy-300"
                      }`}
                    >
                      {meetupModes.includes(mode) ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      {meetupLabels[mode]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <Field label="Preferred campus spot" hint="Only shared with a student after you accept their request.">
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-stonewarm" />
                  <Input value={campusSpot} onChange={(event) => setCampusSpot(event.target.value)} maxLength={140} className="pl-10" placeholder="e.g. Main Library · Quiet Study Zone" />
                </div>
              </Field>

              <div>
                <span className="mb-2 block text-xs font-semibold">Session rate</span>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button type="button" onClick={() => setRateType("free")} className={`rounded-xl border p-4 text-left transition ${rateType === "free" ? "border-burgundy-700 bg-burgundy-50 ring-1 ring-burgundy-700" : "border-line bg-white hover:border-burgundy-300"}`}>
                    <span className="flex items-center justify-between text-sm font-semibold">Free peer help {rateType === "free" ? <CheckCircle2 className="h-4 w-4 text-burgundy-700" /> : null}</span>
                    <span className="mt-1 block text-xs leading-5 text-stonewarm">Pay it forward with no session charge.</span>
                  </button>
                  <button type="button" onClick={() => setRateType("paid")} className={`rounded-xl border p-4 text-left transition ${rateType === "paid" ? "border-burgundy-700 bg-burgundy-50 ring-1 ring-burgundy-700" : "border-line bg-white hover:border-burgundy-300"}`}>
                    <span className="flex items-center justify-between text-sm font-semibold">Custom hourly rate {rateType === "paid" ? <CheckCircle2 className="h-4 w-4 text-burgundy-700" /> : null}</span>
                    <span className="mt-1 block text-xs leading-5 text-stonewarm">Set a fair rate for your time.</span>
                  </button>
                </div>
                {rateType === "paid" ? (
                  <Field label="Hourly rate (NGN)" className="mt-4 max-w-xs">
                    <Input type="number" min={100} max={1000000} step={100} value={hourlyRate} onChange={(event) => setHourlyRate(event.target.value)} />
                    <p className="mt-1.5 text-xs text-stonewarm">Students will see {Number(hourlyRate) >= 100 ? `${formatNaira(Number(hourlyRate))}/hour` : "your custom rate"}.</p>
                  </Field>
                ) : null}
              </div>
            </fieldset>
          </Card>

          {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{error}</div> : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button type="button" variant="ghost" onClick={onLogout} className="text-red-700 hover:bg-red-50 hover:text-red-800"><LogOut className="h-4 w-4" /> Sign out</Button>
            <Button type="submit" size="lg" loading={saving}><Save className="h-4 w-4" /> Save all changes</Button>
          </div>
        </form>

        <div className="space-y-5 xl:sticky xl:top-[96px]">
          <Card className="p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-burgundy-700">Profile preview</p>
            <div className="mt-4 flex items-center gap-3">
              <Avatar name={fullName || user.fullName} size="xl" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{fullName || "Your name"}</p>
                <p className="mt-1 truncate text-xs text-stonewarm">{department || "Department"} · {level}</p>
              </div>
            </div>
            <div className="mt-3"><VerificationBadge verified={user.verificationStatus === "verified"} compact /></div>
            <p className="mt-4 line-clamp-3 min-h-12 text-xs leading-5 text-stonewarm">{bio || "Your teaching bio will appear here. Tell students how you can help."}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {subjects.slice(0, 5).map((subject) => <Badge key={subject} tone="rose">{subject}</Badge>)}
              {subjects.length > 5 ? <Badge tone="neutral">+{subjects.length - 5}</Badge> : null}
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs">
              <span className="text-stonewarm">{roleLabel(role)}</span>
              <span className="font-semibold text-burgundy-700">{rateType === "free" ? "Free peer help" : Number(hourlyRate) >= 100 ? `${formatNaira(Number(hourlyRate))}/hr` : "Custom rate"}</span>
            </div>
          </Card>

          {tutorEnabled ? <TutorRatingCard user={user} /> : null}

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-burgundy-700">Tutor readiness</p>
                <h2 className="mt-1 font-editorial text-xl">{completion}% complete</h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-burgundy-100 text-xs font-bold text-burgundy-700">{completionChecks.filter((item) => item.done).length}/{completionChecks.length}</div>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-burgundy-700 transition-[width]" style={{ width: `${completion}%` }} /></div>
            <ul className="mt-5 space-y-3">
              {completionChecks.map((item) => (
                <li key={item.label} className="flex items-center gap-2.5 text-xs">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full ${item.done ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-400"}`}>
                    {item.done ? <Check className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                  </span>
                  <span className={item.done ? "text-ink" : "text-stonewarm"}>{item.label}</span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="rounded-2xl border border-burgundy-200 bg-burgundy-50 p-5">
            <Sparkles className="h-5 w-5 text-burgundy-700" />
            <h3 className="mt-3 font-editorial text-xl text-burgundy-950">Good tutors are specific.</h3>
            <p className="mt-2 text-xs leading-6 text-burgundy-900/75">List the exact courses you know, name a comfortable meetup spot, and describe how you like to explain things.</p>
          </div>
        </div>
      </div>
    </div>
  );
}


interface RatingsResponse {
  summary: RatingSummaryData;
  ratings: SessionRatingView[];
}

function TutorRatingCard({ user }: { user: UserProfile }) {
  const [summary, setSummary] = useState<RatingSummaryData>({
    avgRating: user.avgRating,
    ratingCount: user.ratingCount,
    rankingScore: user.rankingScore
  });
  const [ratings, setRatings] = useState<SessionRatingView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      setLoading(true);
      setError("");
    });
    api<RatingsResponse>("/api/ratings", { signal: controller.signal })
      .then((data) => {
        setSummary(data.summary);
        setRatings(data.ratings);
      })
      .catch((caught) => {
        if (!controller.signal.aborted) {
          setError(caught instanceof Error ? caught.message : "Could not load your ratings.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [user.id, user.updatedAt, reloadToken]);

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-burgundy-700">Reputation</p>
          <h2 className="mt-1 font-editorial text-xl">Rating summary</h2>
        </div>
        <RatingSummary avgRating={summary.avgRating} ratingCount={summary.ratingCount} />
      </div>

      <div className="mt-4 flex items-end gap-3">
        <p className="font-editorial text-4xl text-burgundy-800">
          {summary.ratingCount ? formatRatingAverage(summary.avgRating) : "—"}
        </p>
        <div className="pb-1">
          <StarRow value={Math.round(summary.avgRating)} />
          <p className="mt-1 text-[10px] text-stonewarm">
            {summary.ratingCount
              ? `${summary.ratingCount} completed-${summary.ratingCount === 1 ? "session" : "sessions"} rating${
                  summary.ratingCount === 1 ? "" : "s"
                }`
              : "No ratings yet"}
          </p>
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-stonewarm">
        Top-rated ranking uses a Bayesian score so a single review cannot outweigh consistent great sessions.
      </p>

      <div className="mt-5 border-t border-line pt-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stonewarm">Recent feedback</p>
        {loading ? (
          <div className="mt-3 space-y-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : error ? (
          <div className="mt-3">
            <p className="text-xs leading-5 text-red-700">{error}</p>
            <Button size="sm" variant="secondary" className="mt-2" onClick={() => setReloadToken((value) => value + 1)}>
              Try again
            </Button>
          </div>
        ) : ratings.length ? (
          <ul className="mt-3 space-y-3">
            {ratings.map((rating) => (
              <li key={rating.id} className="rounded-xl border border-line bg-canvas p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold">{rating.reviewer.fullName}</p>
                  <StarRow value={rating.stars} />
                </div>
                {rating.note ? <p className="mt-1.5 text-[11px] leading-5 text-stonewarm">{rating.note}</p> : null}
                <p className="mt-1.5 text-[10px] text-stonewarm">
                  {rating.courseCode || "Peer session"} · {relativeTime(rating.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-line bg-canvas px-3 py-4 text-[11px] leading-5 text-stonewarm">
            Complete sessions and your students&apos; ratings will appear here.
          </p>
        )}
      </div>
    </Card>
  );
}
