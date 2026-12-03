"use client";

import { FormEvent, useState } from "react";
import {
  ArrowRight,
  LibraryBig,
  ShieldCheck,
  Sparkles,
  UsersRound
} from "lucide-react";
import { Logo } from "./logo";
import {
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
    title: "Matric ID verification",
    text: "Unique campus IDs build trust. DEMO-* and TEST-* IDs verify instantly."
  },
  {
    icon: UsersRound,
    title: "Subject matching & dual roles",
    text: "Match by course code. Learn, tutor, or switch between both."
  },
  {
    icon: LibraryBig,
    title: "Weekly Study Hall",
    text: "Ask or offer help. Unpinned posts clear Monday at 00:00 WAT."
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
          <Logo />
          <div className="flex items-center gap-1.5 sm:gap-2">
            {isAuthenticated ? (
              <Button onClick={onOpenWorkspace}>
                Open workspace <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setAuthMode("login")}>Sign in</Button>
                <Button onClick={() => setAuthMode("register")}>
                  Join TuitMe <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-burgundy-100/60 blur-3xl" />
          <div className="relative mx-auto max-w-4xl px-5 pb-12 pt-12 text-center sm:px-8 sm:pb-16 sm:pt-16">
            <div className="inline-flex items-center gap-2 rounded-full border border-burgundy-200 bg-burgundy-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-burgundy-700">
              <Sparkles className="h-3.5 w-3.5" /> Campus learning, made personal
            </div>
            <h1 className="mx-auto mt-5 max-w-3xl font-editorial text-[2.75rem] leading-[1.05] tracking-[-0.03em] text-ink sm:text-6xl">
              Matric-verified peer tutoring,{" "}
              <span className="italic text-burgundy-700">right on campus.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-stonewarm sm:text-lg">
              Find a verified course-mate and match by course code. The Study Hall auto-clears unpinned posts every Monday.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              {isAuthenticated ? (
                <Button size="lg" onClick={onOpenWorkspace} className="sm:min-w-48">
                  Open my workspace <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <>
                  <Button size="lg" onClick={() => setAuthMode("register")} className="sm:min-w-48">
                    Create your account <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button size="lg" variant="secondary" onClick={startDemo} loading={demoLoading} className="sm:min-w-48">
                    One-tap demo login
                  </Button>
                </>
              )}
            </div>
            {demoError ? <p role="alert" className="mt-3 text-sm text-red-700">{demoError}</p> : null}
          </div>
        </section>

        <section aria-label="Core features" className="pb-14 sm:pb-16">
          <div className="mx-auto grid max-w-5xl gap-4 px-5 sm:grid-cols-3 sm:px-8">
            {coreFeatures.map((feature) => (
              <Card key={feature.title} className="p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-ink">{feature.title}</h2>
                <p className="mt-2 text-sm leading-6 text-stonewarm">{feature.text}</p>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-white">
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