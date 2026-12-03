"use client";

import { FormEvent, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CalendarCheck2,
  Check,
  ChevronRight,
  Clock3,
  LibraryBig,
  MapPin,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Video
} from "lucide-react";
import { Logo } from "./logo";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  Input,
  Modal,
  Select,
  VerificationBadge
} from "./ui";
import { postJson } from "@/lib/client/api";
import type { CampusRole, UserProfile } from "@/lib/types";
import { isValidMatric, normalizeMatric } from "@/lib/utils";

type AuthMode = "login" | "register";

export function Landing({
  onAuthenticated
}: {
  onAuthenticated: (user: UserProfile, isNew?: boolean) => void;
}) {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");

  async function startDemo() {
    setDemoLoading(true);
    setDemoError("");
    try {
      const data = await postJson<{ user: UserProfile }>("/api/auth/demo");
      onAuthenticated(data.user);
    } catch (error) {
      setDemoError(error instanceof Error ? error.message : "Demo login failed. Please try again.");
      setAuthMode("login");
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm font-medium text-stonewarm md:flex" aria-label="Main navigation">
            <a href="#how-it-works" className="transition hover:text-burgundy-700">How it works</a>
            <a href="#study-hall" className="transition hover:text-burgundy-700">Study Hall</a>
            <a href="#roles" className="transition hover:text-burgundy-700">For tutors</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => setAuthMode("login")}>Sign in</Button>
            <Button className="hidden sm:inline-flex" onClick={() => setAuthMode("register")}>
              Join TuitMe <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-32 -top-40 h-[520px] w-[520px] rounded-full bg-burgundy-100/60 blur-3xl" />
          <div className="pointer-events-none absolute -left-48 top-80 h-96 w-96 rounded-full bg-rose-50 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.03fr_0.97fr] lg:pb-28 lg:pt-24">
            <div className="max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-burgundy-200 bg-burgundy-50 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.15em] text-burgundy-700">
                <Sparkles className="h-3.5 w-3.5" /> Your campus, your study circle
              </div>
              <h1 className="font-editorial text-[3.25rem] leading-[1.02] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[4.65rem]">
                A little help.<br />
                <span className="italic text-burgundy-700">A lot further.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-stonewarm sm:text-lg">
                Find a verified course-mate who gets it, offer what you know, and turn stressful topics into focused study sessions.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" onClick={startDemo} loading={demoLoading} className="sm:min-w-48">
                  One-tap demo login <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="secondary" onClick={() => setAuthMode("register")}>
                  Create your account
                </Button>
              </div>
              {demoError ? <p role="alert" className="mt-3 text-sm text-red-700">{demoError}</p> : null}
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-stonewarm">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-burgundy-700" /> Verified campus IDs</span>
                <span className="inline-flex items-center gap-1.5"><RefreshCw className="h-4 w-4 text-burgundy-700" /> Fresh hall every Monday</span>
                <span className="inline-flex items-center gap-1.5"><UsersRound className="h-4 w-4 text-burgundy-700" /> Student, tutor, or both</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[520px] lg:mx-0">
              <div className="editorial-grid absolute -inset-5 rounded-[2rem] border border-burgundy-100/70" />
              <Card className="relative overflow-hidden p-5 shadow-soft sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-burgundy-700">Your next study session</p>
                    <h2 className="mt-1 font-editorial text-2xl">A match that makes sense</h2>
                  </div>
                  <div className="rounded-full bg-burgundy-100 p-2.5 text-burgundy-700"><Search className="h-5 w-5" /></div>
                </div>
                <div className="mt-5 rounded-2xl border border-burgundy-200 bg-burgundy-50/70 p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name="Amara Eze" size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">Amara Eze</p>
                        <VerificationBadge verified compact />
                      </div>
                      <p className="mt-1 text-xs text-stonewarm">Biochemistry · 500 Level</p>
                    </div>
                    <Badge tone="rose">Free peer help</Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="neutral">BIO 202</Badge>
                    <Badge tone="neutral">CHM 201</Badge>
                    <Badge tone="neutral">BCH 301</Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-burgundy-200/70 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs text-stonewarm"><MapPin className="h-3.5 w-3.5" /> Science Faculty · Gazebo</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy-700">View match <ChevronRight className="h-3.5 w-3.5" /></span>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-line bg-white p-4">
                    <CalendarCheck2 className="h-5 w-5 text-burgundy-700" />
                    <p className="mt-3 text-xs text-stonewarm">Thursday, 15:00</p>
                    <p className="mt-1 text-sm font-semibold">MTH 201 · 60 min</p>
                    <Badge tone="success" className="mt-3">Accepted</Badge>
                  </div>
                  <div className="rounded-2xl border border-line bg-white p-4">
                    <MessageSquareText className="h-5 w-5 text-burgundy-700" />
                    <p className="mt-3 text-xs text-stonewarm">Weekly Study Hall</p>
                    <p className="mt-1 text-sm font-semibold">6 fresh conversations</p>
                    <p className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-stonewarm"><Clock3 className="h-3 w-3" /> Resets Monday</p>
                  </div>
                </div>
              </Card>
              <div className="absolute -bottom-5 -left-3 flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 shadow-soft sm:-left-8">
                <div className="flex -space-x-2">
                  <Avatar name="Chidi Nwosu" size="sm" className="border-2 border-white" />
                  <Avatar name="Zainab Bello" size="sm" className="border-2 border-white" />
                  <Avatar name="Tunde Adeyemi" size="sm" className="border-2 border-white" />
                </div>
                <p className="text-xs font-medium text-stonewarm">Peers ready to help</p>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-line bg-white py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-burgundy-700">Less searching. More understanding.</p>
              <h2 className="mt-3 font-editorial text-4xl tracking-tight">From stuck to sorted in three calm steps.</h2>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                {
                  icon: BadgeCheck,
                  number: "01",
                  title: "Claim your campus identity",
                  text: "Register with your matric or student ID. Your normalized ID stays unique to your account."
                },
                {
                  icon: Search,
                  number: "02",
                  title: "Find your kind of help",
                  text: "Search a course code, compare peer tutors, and choose a time and place that works for both of you."
                },
                {
                  icon: BookOpen,
                  number: "03",
                  title: "Learn it, then pass it on",
                  text: "Meet, mark the session complete, and switch to tutor mode whenever you are ready to help someone else."
                }
              ].map((step) => (
                <Card key={step.number} className="relative p-6">
                  <span className="absolute right-6 top-5 font-editorial text-4xl text-burgundy-100">{step.number}</span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700">
                    <step.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-editorial text-2xl">{step.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-stonewarm">{step.text}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="study-hall" className="py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <Badge tone="rose"><RefreshCw className="h-3 w-3" /> Weekly by design</Badge>
              <h2 className="mt-5 font-editorial text-4xl leading-tight tracking-tight sm:text-5xl">A busy noticeboard.<br /><span className="italic text-burgundy-700">Never a data attic.</span></h2>
              <p className="mt-5 max-w-xl text-base leading-8 text-stonewarm">
                Post a quick shoutout, ask for a tutor, or offer help. Every unpinned post clears automatically on Monday at 00:00 WAT—so the conversation stays useful and storage stays lean.
              </p>
              <ul className="mt-7 space-y-4">
                {[
                  "Text-only posts, limited to 280 characters",
                  "Course-code tags make every post easier to scan",
                  "Request a session directly from an Offering Help post"
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-6 text-ink">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-burgundy-100 text-burgundy-700"><Check className="h-3 w-3" /></span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-burgundy-50/70 px-5 py-4">
                <div className="flex items-center gap-2"><LibraryBig className="h-5 w-5 text-burgundy-700" /><span className="font-semibold">TuitMe Study Hall</span></div>
                <span className="inline-flex items-center gap-1.5 text-xs text-stonewarm"><Clock3 className="h-3.5 w-3.5" /> 4d : 12h : 36m</span>
              </div>
              <div className="space-y-3 p-5">
                {[
                  { name: "Amara Eze", tag: "OFFERING HELP", course: "BIO 202", text: "Offering a relaxed diagram-based review of cell division this afternoon.", time: "18m ago" },
                  { name: "Chidi Nwosu", tag: "NEED A TUTOR", course: "MTH 301", text: "Does anyone have a clear way to approach differential equations?", time: "42m ago" },
                  { name: "Zainab Bello", tag: "OFFERING HELP", course: "ACC 201", text: "I can help with trial balances and adjusting entries.", time: "2h ago" }
                ].map((post) => (
                  <div key={post.name} className="rounded-2xl border border-line p-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={post.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">{post.name}</p>
                        <p className="text-[10px] text-stonewarm">{post.time}</p>
                      </div>
                      <Badge tone="neutral">{post.course}</Badge>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-ink">{post.text}</p>
                    <p className="mt-2 text-[9px] font-bold tracking-[0.14em] text-burgundy-700">{post.tag}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </section>

        <section id="roles" className="border-t border-line bg-white py-20">
          <div className="mx-auto max-w-5xl px-5 text-center sm:px-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-burgundy-100 text-burgundy-700"><UsersRound className="h-6 w-6" /></div>
            <h2 className="mt-5 font-editorial text-4xl tracking-tight sm:text-5xl">You do not have to choose just one.</h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-stonewarm">
              Tutor a 100-level course you have mastered while asking for help in your 300-level course. Switch modes from the header—no second account, no logging out.
            </p>
            <div className="mt-8 inline-flex rounded-2xl border border-line bg-canvas p-1.5">
              <span className="rounded-xl bg-burgundy-700 px-5 py-3 text-sm font-semibold text-white">Student mode</span>
              <span className="px-5 py-3 text-sm font-semibold text-stonewarm">Tutor mode</span>
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-burgundy-800 px-6 py-12 text-center text-white sm:px-12 sm:py-16">
            <div className="paper-texture absolute inset-0 opacity-30" />
            <div className="relative">
              <h2 className="font-editorial text-4xl sm:text-5xl">Your next “I get it now” starts here.</h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-burgundy-100">Explore the complete product instantly with our verified demo account. No setup, no API keys, no empty screens.</p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button size="lg" className="bg-white text-burgundy-800 hover:bg-burgundy-50" onClick={startDemo} loading={demoLoading}>
                  Enter the demo <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="ghost" className="border border-white/25 text-white hover:bg-white/10 hover:text-white" onClick={() => setAuthMode("register")}>
                  Create an account
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo compact={false} />
          <p className="text-xs leading-5 text-stonewarm">Calm, peer-powered learning for campus life.</p>
          <div className="flex gap-5 text-xs text-stonewarm">
            <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Privacy-minded</span>
            <span className="inline-flex items-center gap-1"><Video className="h-3.5 w-3.5" /> Online or in person</span>
          </div>
        </div>
      </footer>

      <AuthDialog
        mode={authMode || "login"}
        open={authMode !== null}
        onClose={() => setAuthMode(null)}
        onSwitchMode={setAuthMode}
        onAuthenticated={onAuthenticated}
        onDemo={startDemo}
        demoLoading={demoLoading}
        demoError={demoError}
      />
    </div>
  );
}

function AuthDialog({
  mode,
  open,
  onClose,
  onSwitchMode,
  onAuthenticated,
  onDemo,
  demoLoading,
  demoError
}: {
  mode: AuthMode;
  open: boolean;
  onClose: () => void;
  onSwitchMode: (mode: AuthMode) => void;
  onAuthenticated: (user: UserProfile, isNew?: boolean) => void;
  onDemo: () => void;
  demoLoading: boolean;
  demoError: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    matricNo: "",
    institution: "",
    department: "",
    level: "100 Level",
    role: "student" as CampusRole
  });

  function closeDialog() {
    setError("");
    onClose();
  }

  function switchMode(nextMode: AuthMode) {
    setError("");
    onSwitchMode(nextMode);
  }

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (mode === "register") {
        if (!isValidMatric(form.matricNo)) {
          throw new Error("Use a valid ID such as ESUT/2023/104920, UNILAG-210805, or DEMO-12345.");
        }
        const data = await postJson<{ user: UserProfile }>("/api/auth/register", {
          ...form,
          matricNo: normalizeMatric(form.matricNo)
        });
        onAuthenticated(data.user, true);
      } else {
        const data = await postJson<{ user: UserProfile }>("/api/auth/login", {
          email: form.email,
          password: form.password
        });
        onAuthenticated(data.user);
      }
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const visibleError = error || demoError;

  return (
    <Modal
      open={open}
      onClose={closeDialog}
      title={mode === "login" ? "Welcome back" : "Join your study circle"}
      description={
        mode === "login"
          ? "Sign in to continue learning with your campus community."
          : "One account for finding help and offering what you know."
      }
      size={mode === "register" ? "lg" : "sm"}
      footer={
        <div className="flex flex-col gap-3">
          <Button type="submit" form="tuitme-auth-form" size="lg" loading={loading}>
            {mode === "login" ? "Sign in" : "Create my account"} <ArrowRight className="h-4 w-4" />
          </Button>
          <p className="text-center text-xs text-stonewarm">
            {mode === "login" ? "New to TuitMe?" : "Already have an account?"}{" "}
            <button
              type="button"
              className="font-semibold text-burgundy-700 hover:underline"
              onClick={() => switchMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      }
    >
      <form id="tuitme-auth-form" onSubmit={submit} className="space-y-4">
        {mode === "register" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input required autoComplete="name" placeholder="e.g. Adaeze Okafor" value={form.fullName} onChange={(event) => update("fullName", event.target.value)} />
              </Field>
              <Field label="Email address">
                <Input required type="email" autoComplete="email" placeholder="you@campus.edu" value={form.email} onChange={(event) => update("email", event.target.value)} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Matric / Student ID" hint="DEMO-* and TEST-* IDs work instantly.">
                <Input
                  required
                  placeholder="ESUT/2023/104920"
                  value={form.matricNo}
                  onChange={(event) => update("matricNo", event.target.value)}
                  onBlur={() => update("matricNo", normalizeMatric(form.matricNo))}
                  className="uppercase"
                />
              </Field>
              <Field label="Password" hint="At least 8 characters.">
                <Input required minLength={8} type="password" autoComplete="new-password" placeholder="Create a secure password" value={form.password} onChange={(event) => update("password", event.target.value)} />
              </Field>
            </div>
            <Field label="Institution">
              <Input required list="institutions" placeholder="Your university or college" value={form.institution} onChange={(event) => update("institution", event.target.value)} />
              <datalist id="institutions">
                <option value="Enugu State University of Science and Technology" />
                <option value="University of Lagos" />
                <option value="University of Nigeria, Nsukka" />
                <option value="Obafemi Awolowo University" />
              </datalist>
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Department" className="sm:col-span-1">
                <Input required placeholder="Computer Science" value={form.department} onChange={(event) => update("department", event.target.value)} />
              </Field>
              <Field label="Level">
                <Select value={form.level} onChange={(event) => update("level", event.target.value)}>
                  {["100 Level", "200 Level", "300 Level", "400 Level", "500 Level", "600 Level", "Postgraduate", "Staff"].map((level) => <option key={level}>{level}</option>)}
                </Select>
              </Field>
              <Field label="I want to join as">
                <Select value={form.role} onChange={(event) => update("role", event.target.value)}>
                  <option value="student">Student</option>
                  <option value="tutor">Tutor</option>
                  <option value="both">Both / Dual role</option>
                </Select>
              </Field>
            </div>
          </>
        ) : (
          <>
            <Field label="Email address">
              <Input required type="email" autoComplete="email" placeholder="you@campus.edu" value={form.email} onChange={(event) => update("email", event.target.value)} />
            </Field>
            <Field label="Password">
              <Input required type="password" autoComplete="current-password" placeholder="Your password" value={form.password} onChange={(event) => update("password", event.target.value)} />
            </Field>
          </>
        )}
        {visibleError ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{visibleError}</div> : null}
        <div className="relative py-1 text-center">
          <div className="absolute inset-x-0 top-1/2 border-t border-line" />
          <span className="relative bg-white px-3 text-[10px] font-semibold uppercase tracking-widest text-stonewarm">or explore instantly</span>
        </div>
        <Button type="button" variant="secondary" className="w-full" onClick={onDemo} loading={demoLoading}>
          <Sparkles className="h-4 w-4 text-burgundy-700" /> One-tap demo login
        </Button>
        <p className="text-center text-[11px] leading-5 text-stonewarm">Demo account: demo@tuitme.app · Password: DemoPass123!</p>
      </form>
    </Modal>
  );
}
