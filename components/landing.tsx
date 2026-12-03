"use client";

import { FormEvent, useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  LibraryBig,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound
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
  Select
} from "./ui";
import { postJson } from "@/lib/client/api";
import type { CampusRole, UserProfile } from "@/lib/types";
import { isValidMatric, normalizeMatric } from "@/lib/utils";

type AuthMode = "login" | "register";

const coreFeatures = [
  {
    icon: ShieldCheck,
    title: "Verified, not anonymous",
    text: "A unique Matric / Student ID anchors every learner and tutor profile."
  },
  {
    icon: UsersRound,
    title: "Matched by your courses",
    text: "Search a course code, choose a peer, and learn or tutor from one account."
  },
  {
    icon: LibraryBig,
    title: "Fresh every Monday",
    text: "Unpinned Study Hall posts clear at 00:00 WAT. Pinned guidance stays put."
  }
];

export function Landing({
  onAuthenticated,
  isAuthenticated = false,
  onOpenWorkspace
}: {
  onAuthenticated: (user: UserProfile, isNew?: boolean) => void;
  isAuthenticated?: boolean;
  onOpenWorkspace?: () => void;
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
      <header className="border-b border-line/80 bg-white/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <span className="hidden min-[380px]:inline-flex"><Logo /></span>
          <span className="min-[380px]:hidden"><Logo compact /></span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {isAuthenticated ? (
              <Button onClick={onOpenWorkspace}>
                Open workspace <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setAuthMode("login")}>Sign in</Button>
                <Button onClick={() => setAuthMode("register")}>
                  Get started <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-burgundy-100/70 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-burgundy-100/50 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:pb-20 lg:pt-16">
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-burgundy-200 bg-burgundy-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-burgundy-700">
                <Sparkles className="h-3.5 w-3.5" /> Verified students. Real course help.
              </div>
              <h1 className="mx-auto mt-5 max-w-2xl font-editorial text-[2.55rem] leading-[1.04] tracking-[-0.035em] text-ink sm:text-6xl lg:mx-0 lg:text-[4rem]">
                Matric-verified peer tutoring,{" "}
                <span className="italic text-burgundy-700">right on campus.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-stonewarm sm:text-lg lg:mx-0">
                Match by course code with a verified course-mate. Keep questions moving in a Study Hall that clears unpinned posts every Monday.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 min-[420px]:flex-row lg:justify-start">
                {isAuthenticated ? (
                  <Button size="lg" onClick={onOpenWorkspace} className="min-h-12 min-[420px]:min-w-52">
                    Open my workspace <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <>
                    <Button size="lg" onClick={() => setAuthMode("register")} className="min-h-12 min-[420px]:min-w-44">
                      Get started <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button size="lg" variant="secondary" onClick={startDemo} loading={demoLoading} className="min-h-12 min-[420px]:min-w-48">
                      One-tap demo login
                    </Button>
                  </>
                )}
              </div>
              {demoError ? <p role="alert" className="mt-3 text-sm text-red-700">{demoError}</p> : null}
              <ul className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[11px] font-medium text-stonewarm lg:justify-start">
                <li className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-burgundy-700" /> Matric / Student ID</li>
                <li className="inline-flex items-center gap-1.5"><UsersRound className="h-3.5 w-3.5 text-burgundy-700" /> Student, Tutor or Both</li>
                <li className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-burgundy-700" /> Monday 00:00 WAT reset</li>
              </ul>
            </div>

            <CampusLoopPreview />
          </div>
        </section>

        <section aria-label="Why TuitMe works" className="border-y border-line bg-white">
          <div className="mx-auto grid max-w-6xl divide-y divide-line px-5 sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0">
            {coreFeatures.map((feature) => (
              <article key={feature.title} className="py-6 md:px-6 md:py-7 md:first:pl-0 md:last:pr-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700">
                  <feature.icon className="h-[18px] w-[18px]" />
                </div>
                <h2 className="mt-3 text-sm font-semibold text-ink">{feature.title}</h2>
                <p className="mt-1.5 text-[13px] leading-5 text-stonewarm">{feature.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo />
          <p className="text-xs leading-5 text-stonewarm">Matric-verified learning. A fresh Study Hall every Monday.</p>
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

function CampusLoopPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[520px]" aria-label="TuitMe product preview">
      <div className="absolute -inset-3 rounded-[2rem] border border-burgundy-200/60 bg-white/40" aria-hidden="true" />
      <Card className="relative overflow-hidden border-burgundy-200/80 bg-white p-4 shadow-soft sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo compact />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-ink">Your campus study loop</p>
              <p className="mt-0.5 text-[10px] text-stonewarm">Verify · Match · Learn</p>
            </div>
          </div>
          <Badge tone="success" className="shrink-0"><CheckCircle2 className="h-3 w-3" /> Verified</Badge>
        </div>

        <div className="mt-4 rounded-2xl border border-burgundy-200 bg-burgundy-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy-700">
              <Search className="h-3.5 w-3.5" /> Course match
            </p>
            <Badge tone="rose">CSC 201</Badge>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Avatar name="Adaeze Okafor" size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm font-semibold text-ink">Adaeze Okafor</p>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800"><CheckCircle2 className="h-3 w-3" /> ID Verified</span>
              </div>
              <p className="mt-1 text-[11px] leading-4 text-stonewarm">Pointers, memory diagrams and calm past-question practice.</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[10px] font-medium text-stonewarm">Main Library</span>
            <span className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[10px] font-medium text-stonewarm">Free peer help</span>
            <span className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-lg bg-burgundy-700 px-3 text-[10px] font-semibold text-white">
              Request <ArrowRight className="h-3 w-3" />
            </span>
          </div>
        </div>

        <div className="mt-3 grid gap-3 min-[420px]:grid-cols-2">
          <div className="rounded-2xl border border-line bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-burgundy-100 text-burgundy-700"><ShieldCheck className="h-4 w-4" /></span>
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            </div>
            <p className="mt-3 text-[11px] font-semibold text-ink">Identity checked</p>
            <p className="mt-1 font-mono text-[10px] tracking-tight text-stonewarm">ESUT/2023/••••••</p>
            <p className="mt-2 text-[10px] leading-4 text-stonewarm">One profile for learning and tutoring.</p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-burgundy-100 text-burgundy-700"><LibraryBig className="h-4 w-4" /></span>
              <RefreshCw className="h-4 w-4 text-burgundy-700" />
            </div>
            <p className="mt-3 text-[11px] font-semibold text-ink">Weekly Study Hall</p>
            <p className="mt-1 text-[10px] text-stonewarm">Next reset · Monday 00:00 WAT</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-burgundy-100">
              <div className="h-full w-[62%] rounded-full bg-burgundy-700" />
            </div>
            <p className="mt-2 text-[10px] leading-4 text-stonewarm">Unpinned posts clear. The week starts fresh.</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-dashed border-burgundy-200 bg-canvas px-3 py-2.5">
          <p className="inline-flex items-center gap-1.5 text-[10px] font-medium text-stonewarm"><CalendarCheck2 className="h-3.5 w-3.5 text-burgundy-700" /> Contact unlocks after acceptance</p>
          <BookOpenCheck className="h-4 w-4 shrink-0 text-burgundy-700" />
        </div>
      </Card>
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
          ? "Sign in to your campus workspace."
          : "Use your Matric / Student ID to learn and tutor with one account."
      }
      size={mode === "register" ? "lg" : "sm"}
      icon={<Logo compact />}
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
              <Field label="Department">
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
