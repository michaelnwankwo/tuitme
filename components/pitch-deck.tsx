"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  Database,
  FileCheck2,
  GraduationCap,
  KeyRound,
  Layers3,
  LibraryBig,
  LockKeyhole,
  Maximize2,
  Minimize2,
  MessageSquareText,
  Pause,
  Play,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Workflow
} from "lucide-react";
import { Logo } from "./logo";
import { Avatar, Badge } from "./ui";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 4000;
const SLIDE_COUNT = 5;

const slideLabels = [
  "Welcome",
  "Find the right help",
  "A fresh week",
  "How TuitMe works",
  "Built for rollout"
];

export function PitchDeck() {
  const deckRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const elapsedRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [autoEnabled, setAutoEnabled] = useState(true);
  const [stageHovered, setStageHovered] = useState(false);
  const [stageFocused, setStageFocused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);

  const resetAutoplay = useCallback(() => {
    elapsedRef.current = 0;
    setElapsed(0);
  }, []);

  const goTo = useCallback((nextIndex: number) => {
    resetAutoplay();
    setIndex(Math.max(0, Math.min(SLIDE_COUNT - 1, nextIndex)));
  }, [resetAutoplay]);

  const previous = useCallback(() => {
    resetAutoplay();
    setIndex((current) => Math.max(0, current - 1));
  }, [resetAutoplay]);

  const next = useCallback(() => {
    resetAutoplay();
    setIndex((current) => Math.min(SLIDE_COUNT - 1, current + 1));
  }, [resetAutoplay]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      setReducedMotion(media.matches);
      if (media.matches) setAutoEnabled(false);
    };
    updateMotion();
    media.addEventListener("change", updateMotion);
    return () => media.removeEventListener("change", updateMotion);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setPageHidden(document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        previous();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      } else if (event.key === "Home") {
        event.preventDefault();
        goTo(0);
      } else if (event.key === "End") {
        event.preventDefault();
        goTo(SLIDE_COUNT - 1);
      } else if (event.key === "Escape") {
        setFallbackFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo, next, previous]);

  useEffect(() => {
    const onFullscreenChange = () => setNativeFullscreen(document.fullscreenElement === deckRef.current);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!fallbackFullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [fallbackFullscreen]);

  const running = autoEnabled && !stageHovered && !stageFocused && !pageHidden && !reducedMotion;

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let previousTick = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(now - previousTick, 120);
      previousTick = now;
      elapsedRef.current += delta;
      if (elapsedRef.current >= AUTOPLAY_MS) {
        elapsedRef.current = 0;
        setElapsed(0);
        setIndex((current) => (current + 1) % SLIDE_COUNT);
        return;
      }
      setElapsed(elapsedRef.current);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [running, index]);

  async function toggleFullscreen() {
    if (fallbackFullscreen) {
      setFallbackFullscreen(false);
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    const deck = deckRef.current;
    if (deck?.requestFullscreen && document.fullscreenEnabled) {
      try {
        await deck.requestFullscreen();
        return;
      } catch {
        // The fixed-position presentation mode below keeps the control useful.
      }
    }
    setFallbackFullscreen(true);
  }

  const isFullscreen = nativeFullscreen || fallbackFullscreen;
  const slides = [
    <TitleSlide key="title" />,
    <FindHelpSlide key="find-help" />,
    <FreshWeekSlide key="fresh-week" />,
    <WorkflowSlide key="workflow" />,
    <RolloutSlide key="rollout" />
  ];

  return (
    <div
      ref={deckRef}
      className={cn(
        "flex h-[100svh] flex-col overflow-hidden bg-canvas text-ink",
        fallbackFullscreen && "fixed inset-0 z-[200]"
      )}
      aria-label="TuitMe unlisted pitch deck"
    >
      <div data-testid="deck-toolbar" className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-line bg-white px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <Logo compact />
          <div className="min-w-0 leading-none">
            <p className="truncate font-editorial text-lg font-bold text-burgundy-800">TuitMe</p>
            <p className="mt-1 hidden text-[9px] font-bold uppercase tracking-[0.18em] text-stonewarm min-[380px]:block">Unlisted pitch</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoEnabled((current) => !current)}
            aria-label={autoEnabled ? "Pause Auto 4s autoplay" : "Play Auto 4s autoplay"}
            aria-pressed={autoEnabled}
            title={autoEnabled ? "Pause Auto 4s autoplay" : "Play Auto 4s autoplay"}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-2.5 text-xs font-semibold text-burgundy-800 transition hover:border-burgundy-300 hover:bg-burgundy-50"
          >
            {autoEnabled ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span className="hidden min-[380px]:inline">{autoEnabled ? "Auto 4s" : "Auto off"}</span>
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-white text-burgundy-800 transition hover:border-burgundy-300 hover:bg-burgundy-50"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="h-1 shrink-0 bg-burgundy-100" aria-hidden="true" data-testid="autoplay-progress">
        <div
          data-testid="autoplay-progress-fill"
          className="h-full bg-burgundy-700"
          style={{ width: `${(elapsed / AUTOPLAY_MS) * 100}%` }}
        />
      </div>
      <div
        role="progressbar"
        aria-label="Auto-advance progress"
        aria-valuemin={0}
        aria-valuemax={AUTOPLAY_MS}
        aria-valuenow={Math.round(elapsed)}
        aria-valuetext={running ? `${(elapsed / 1000).toFixed(1)} of 4 seconds` : "Autoplay paused"}
        className="sr-only"
      >
        <span style={{ width: `${(elapsed / AUTOPLAY_MS) * 100}%` }} />
      </div>

      <div
        className="relative min-h-0 flex-1 overflow-hidden"
        data-testid="pitch-stage"
        aria-label="Pitch slide stage"
        onMouseEnter={() => setStageHovered(true)}
        onMouseLeave={() => setStageHovered(false)}
        onFocusCapture={() => setStageFocused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setStageFocused(false);
        }}
        onTouchStart={(event) => {
          const touch = event.changedTouches[0];
          touchStart.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const touch = event.changedTouches[0];
          touchStart.current = null;
          if (!start) return;
          const deltaX = touch.clientX - start.x;
          const deltaY = touch.clientY - start.y;
          if (Math.abs(deltaX) < 56 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
          if (deltaX < 0) next();
          else previous();
        }}
      >
        <div
          className="flex h-full will-change-transform"
          style={{
            transform: `translate3d(-${index * 100}%, 0, 0)`,
            transition: reducedMotion ? "none" : "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)"
          }}
        >
          {slides.map((slide, slideIndex) => (
            <section
              key={slideLabels[slideIndex]}
              role="group"
              aria-roledescription="slide"
              aria-label={`${slideIndex + 1} of ${SLIDE_COUNT}: ${slideLabels[slideIndex]}`}
              aria-hidden={slideIndex !== index}
              inert={slideIndex !== index}
              className="h-full w-full shrink-0 overflow-x-hidden overflow-y-auto"
            >
              <div className="mx-auto flex min-h-full w-full max-w-[1440px] flex-col justify-center px-5 py-7 sm:px-8 sm:py-9 lg:px-12 min-[1440px]:px-16">
                {slide}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div data-testid="deck-controls" className="shrink-0 border-t border-line bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-3">
            <span className="hidden text-[10px] font-bold uppercase tracking-[0.14em] text-stonewarm sm:inline">Deck progress</span>
            <div
              role="progressbar"
              aria-label="Deck progress"
              data-testid="deck-progress"
              aria-valuemin={1}
              aria-valuemax={SLIDE_COUNT}
              aria-valuenow={index + 1}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-burgundy-100"
            >
              <div
                className="h-full rounded-full bg-burgundy-700 transition-[width] duration-500"
                style={{ width: `${((index + 1) / SLIDE_COUNT) * 100}%` }}
              />
            </div>
            <span className="w-14 text-right font-mono text-xs font-semibold tabular-nums text-burgundy-800" aria-live="polite">
              {String(index + 1).padStart(2, "0")} / {String(SLIDE_COUNT).padStart(2, "0")}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <button
              type="button"
              onClick={previous}
              disabled={index === 0}
              aria-label="Previous slide"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 justify-self-start rounded-xl border border-line bg-white px-3 text-xs font-semibold text-ink transition hover:border-burgundy-300 hover:bg-burgundy-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">Previous</span>
            </button>
            <p className="max-w-44 truncate text-center text-[11px] font-medium text-stonewarm sm:max-w-xs sm:text-xs">
              {slideLabels[index]}
            </p>
            <button
              type="button"
              onClick={next}
              disabled={index === SLIDE_COUNT - 1}
              aria-label="Next slide"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 justify-self-end rounded-xl bg-burgundy-700 px-3 text-xs font-semibold text-white transition hover:bg-burgundy-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="hidden sm:inline">Next</span> <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{`Slide ${index + 1} of ${SLIDE_COUNT}: ${slideLabels[index]}`}</p>
    </div>
  );
}

function SlideHeading({
  eyebrow,
  title,
  description
}: {
  eyebrow: string;
  title: ReactNode;
  description: string;
}) {
  return (
    <div className="max-w-3xl">
      <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.17em] text-burgundy-700">
        <Sparkles className="h-3.5 w-3.5" /> {eyebrow}
      </p>
      <h2 className="mt-3 font-editorial text-[2rem] leading-[1.08] tracking-[-0.025em] text-ink sm:text-4xl lg:text-[3.25rem]">
        {title}
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-stonewarm sm:text-base sm:leading-7">{description}</p>
    </div>
  );
}

function LaunchLink({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Launch Live App"
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm transition",
        inverse
          ? "bg-white text-burgundy-800 hover:bg-burgundy-50"
          : "bg-burgundy-700 text-white hover:bg-burgundy-800"
      )}
    >
      Launch Live App <span aria-hidden="true" className="text-base leading-none">↗</span>
    </Link>
  );
}

function MockWindow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-line bg-white shadow-card", className)}>
      <div className="flex h-9 items-center gap-2 border-b border-line bg-canvas px-3">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-burgundy-200" />
          <span className="h-2 w-2 rounded-full bg-burgundy-200" />
          <span className="h-2 w-2 rounded-full bg-burgundy-200" />
        </span>
        <span className="mx-auto rounded-md border border-line bg-white px-3 py-1 text-[9px] font-medium text-stonewarm">TuitMe workspace</span>
        <Logo compact className="scale-[0.55]" />
      </div>
      {children}
    </div>
  );
}

function TitleSlide() {
  return (
    <div className="grid items-center gap-9 lg:grid-cols-[1.03fr_0.97fr] lg:gap-12">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-burgundy-200 bg-burgundy-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-burgundy-700 sm:text-[11px]">
          <Sparkles className="h-3.5 w-3.5" /> Campus learning, made personal
        </div>
        <h1 className="mt-5 font-editorial text-[clamp(2.7rem,7vw,6.25rem)] leading-[0.98] tracking-[-0.045em] text-ink">
          Find your people.<br /><span className="italic text-burgundy-700">Learn better.</span>
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-stonewarm sm:text-lg">
          Matric-verified peer tutoring, course-based matching, and a Study Hall that starts fresh every Monday.
        </p>
        <div className="mt-7 flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:items-center">
          <LaunchLink />
          <p className="text-xs leading-5 text-stonewarm">One account to learn, tutor, or both.</p>
        </div>
        <ul className="mt-6 flex flex-wrap gap-2">
          {["Matric-verified", "Course-code matching", "Monday 00:00 WAT reset"].map((item) => (
            <li key={item} className="rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold text-stonewarm">{item}</li>
          ))}
        </ul>
      </div>

      <MockWindow className="rotate-[0.5deg]">
        <div className="bg-gradient-to-br from-white to-burgundy-50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy-700">Student workspace</p>
              <p className="mt-1 font-editorial text-xl text-ink sm:text-2xl">Welcome, Adaeze.</p>
            </div>
            <Badge tone="rose"><BadgeCheck className="h-3 w-3" /> ID Verified</Badge>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {["CSC 201", "MTH 201", "CSC 305"].map((course) => (
              <div key={course} className="rounded-xl border border-line bg-white p-2.5 text-center">
                <BookOpenCheck className="mx-auto h-4 w-4 text-burgundy-700" />
                <p className="mt-1.5 text-[9px] font-bold text-ink sm:text-[10px]">{course}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-burgundy-200 bg-white p-3.5">
            <div className="flex items-center gap-3">
              <Avatar name="Zainab Bello" size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink">Zainab Bello</p>
                <p className="mt-0.5 text-[10px] text-stonewarm">ACC 201 · Accountancy · Verified peer tutor</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-burgundy-700" />
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-white p-3">
              <CalendarCheck2 className="h-4 w-4 text-burgundy-700" />
              <p className="mt-2 text-[10px] font-semibold text-ink">Request accepted</p>
              <p className="mt-1 text-[9px] leading-4 text-stonewarm">Contact and meetup details unlocked.</p>
            </div>
            <div className="rounded-xl border border-line bg-white p-3">
              <LibraryBig className="h-4 w-4 text-burgundy-700" />
              <p className="mt-2 text-[10px] font-semibold text-ink">Study Hall</p>
              <p className="mt-1 text-[9px] leading-4 text-stonewarm">Fresh unpinned posts, all week.</p>
            </div>
          </div>
        </div>
      </MockWindow>
    </div>
  );
}

function FindHelpSlide() {
  return (
    <div>
      <SlideHeading
        eyebrow="Problem 01 → Product fix"
        title={<>The right course-mate is hard to find in a noisy group chat.</>}
        description="TuitMe turns an unstructured ask into a verified, course-specific request—without opening private contact details to everyone."
      />
      <div className="mt-7 grid items-stretch gap-4 lg:grid-cols-[0.9fr_auto_1.1fr] lg:gap-5">
        <div className="rounded-2xl border border-line bg-white p-5">
          <Badge tone="neutral">Before TuitMe</Badge>
          <div className="mt-4 space-y-2.5">
            {[
              ["Anyone understand MTH 201?", "buried under 80+ unrelated messages"],
              ["I can help—DM me", "no shared course or identity signal"],
              ["Is this person in my class?", "no trusted student profile"]
            ].map(([message, note], itemIndex) => (
              <div key={message} className={cn("rounded-xl border border-line bg-canvas p-3", itemIndex === 1 && "ml-5", itemIndex === 2 && "ml-2")}>
                <p className="flex items-start gap-2 text-xs font-medium text-ink"><MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stonewarm" /> {message}</p>
                <p className="mt-1 pl-5 text-[10px] text-stonewarm">{note}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {["No course filter", "No verification", "No guardrails"].map((item) => (
              <span key={item} className="rounded-lg bg-stone-100 px-2 py-2 text-[9px] font-semibold text-stonewarm">{item}</span>
            ))}
          </div>
        </div>

        <div className="hidden items-center text-burgundy-300 lg:flex" aria-hidden="true"><ArrowRight className="h-7 w-7" /></div>

        <div className="rounded-2xl border border-burgundy-200 bg-burgundy-50/70 p-5">
          <Badge tone="rose">The TuitMe fix</Badge>
          <div className="mt-4 rounded-2xl border border-burgundy-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar name="Adaeze Okafor" size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-ink">Adaeze Okafor</p>
                  <Badge tone="rose"><CheckCircle2 className="h-3 w-3" /> ID Verified</Badge>
                </div>
                <p className="mt-1 text-[11px] text-stonewarm">Computer Science · 300 Level · Student + Tutor</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {["CSC 201", "MTH 201", "CSC 305"].map((course) => (
                <span key={course} className="rounded-lg border border-burgundy-200 bg-burgundy-50 px-2.5 py-1.5 text-[10px] font-bold text-burgundy-800">{course}</span>
              ))}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {[
                [Search, "Search by course"],
                [ShieldCheck, "Verified profiles"],
                [LockKeyhole, "Accepted-only contact"]
              ].map(([Icon, label]) => {
                const FeatureIcon = Icon as typeof Search;
                return (
                  <div key={label as string} className="rounded-xl border border-line bg-canvas p-2.5">
                    <FeatureIcon className="h-4 w-4 text-burgundy-700" />
                    <p className="mt-2 text-[10px] font-semibold leading-4 text-ink">{label as string}</p>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-stonewarm">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-burgundy-700" /> Matric IDs are normalized and unique. Student, Tutor, and dual-role accounts share the same trusted identity.
          </p>
        </div>
      </div>
    </div>
  );
}

function FreshWeekSlide() {
  return (
    <div>
      <SlideHeading
        eyebrow="Problem 02 → Product fix"
        title={<>An always-on chat should not mean always-stale advice.</>}
        description="The Study Hall keeps this week’s asks visible, then permanently clears unpinned posts at the next Monday 00:00 WAT boundary."
      />
      <div className="mt-7 grid items-stretch gap-4 lg:grid-cols-2 lg:gap-5">
        <div className="rounded-2xl border border-line bg-white p-5">
          <Badge tone="neutral">The stale-feed problem</Badge>
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-line bg-canvas p-3.5 opacity-60">
              <p className="text-[10px] font-semibold text-stonewarm">LAST SEMESTER · NEED A TUTOR</p>
              <p className="mt-1.5 text-xs text-stonewarm">“Does anyone have PHY 101 notes?”</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3.5 opacity-75">
              <p className="text-[10px] font-semibold text-stonewarm">THREE WEEKS AGO · SHOUTOUT</p>
              <p className="mt-1.5 text-xs text-stonewarm">“Old meetup moved—please ignore this thread.”</p>
            </div>
            <div className="rounded-xl border border-burgundy-200 bg-burgundy-50 p-3.5">
              <p className="text-xs font-semibold text-burgundy-800">Useful current asks get pushed out of view.</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-burgundy-200 bg-white p-5 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="rose"><LibraryBig className="h-3 w-3" /> This week&apos;s Study Hall</Badge>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-stonewarm"><Clock3 className="h-3.5 w-3.5 text-burgundy-700" /> Monday 00:00 WAT</span>
          </div>
          <div className="mt-4 space-y-2.5">
            <div className="rounded-xl border border-line bg-canvas p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="success">Offering help</Badge>
                <span className="text-[10px] font-bold text-burgundy-700">BIO 202</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-ink">Relaxed diagram-based review of cell division at the Science Faculty gazebo.</p>
              <p className="mt-2 text-[10px] text-stonewarm">Amara Eze · ID Verified · This week only</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="warning">Need a tutor</Badge>
                <span className="text-[10px] font-bold text-burgundy-700">MTH 301</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-ink">A clear way to approach differential equations before Friday.</p>
              <p className="mt-2 text-[10px] text-stonewarm">Chidi Nwosu · ID Verified · This week only</p>
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-burgundy-200 bg-burgundy-50 p-3.5">
            <div className="flex items-center justify-between gap-3 text-[10px] font-semibold text-burgundy-800">
              <span className="inline-flex items-center gap-1.5"><RefreshCw className="h-3.5 w-3.5" /> Weekly cycle</span>
              <span>Auto-clear + permanent purge</span>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-burgundy-200">
              <div className="h-full w-[68%] rounded-full bg-burgundy-700" />
            </div>
            <p className="mt-2 text-[10px] leading-4 text-stonewarm">Unpinned posts expire. Pinned campus guidance stays. Expired rows are deleted on local reads and writes.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function WorkflowSlide() {
  const steps = [
    { icon: FileCheck2, title: "Verify", text: "Register with a unique Matric / Student ID." },
    { icon: Compass, title: "Discover", text: "Search verified peers by course, topic, or department." },
    { icon: CalendarCheck2, title: "Request", text: "Choose a course, time, duration, mode, and topic." },
    { icon: CheckCircle2, title: "Learn", text: "Acceptance reveals contact and meetup details." }
  ];
  return (
    <div>
      <SlideHeading
        eyebrow="The actual product loop"
        title={<>From “I’m stuck” to a focused study session.</>}
        description="Four real app surfaces form one guarded workflow. The same verified profile can learn, tutor, or do both."
      />
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, stepIndex) => (
          <div key={step.title} className="relative rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700"><step.icon className="h-[18px] w-[18px]" /></span>
              <span className="font-mono text-[10px] font-bold text-burgundy-300">0{stepIndex + 1}</span>
            </div>
            <h3 className="mt-3 text-sm font-semibold text-ink">{step.title}</h3>
            <p className="mt-1 text-[11px] leading-5 text-stonewarm">{step.text}</p>
          </div>
        ))}
      </div>

      <MockWindow className="mt-5">
        <div className="grid sm:grid-cols-[128px_1fr]">
          <aside className="hidden border-r border-line bg-white p-3 sm:block">
            <div className="flex items-center gap-2 px-1"><Logo compact className="scale-75" /><span className="text-[10px] font-bold text-burgundy-800">Workspace</span></div>
            <div className="mt-4 space-y-1.5">
              {[
                [Layers3, "Overview"],
                [Compass, "Find a tutor"],
                [CalendarCheck2, "My sessions"],
                [LibraryBig, "Study Hall"]
              ].map(([Icon, label], itemIndex) => {
                const NavIcon = Icon as typeof Compass;
                return (
                  <div key={label as string} className={cn("flex items-center gap-2 rounded-lg px-2.5 py-2 text-[9px] font-semibold", itemIndex === 2 ? "bg-burgundy-100 text-burgundy-800" : "text-stonewarm")}>
                    <NavIcon className="h-3.5 w-3.5" /> {label as string}
                  </div>
                );
              })}
            </div>
          </aside>
          <div className="bg-canvas p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-burgundy-700">My sessions</p>
                <p className="mt-1 font-editorial text-lg text-ink">From request to real progress.</p>
              </div>
              <Badge tone="success"><BadgeCheck className="h-3 w-3" /> Verified member</Badge>
            </div>
            <div className="mt-3 grid gap-2.5 md:grid-cols-3">
              {[
                ["Pending", "MTH 201 · Integration by parts", "Chidi Nwosu", "warning"],
                ["Accepted", "ECO 202 · Elasticity", "Zainab Bello", "success"],
                ["Completed", "CSC 201 · Pointers", "Amara Eze", "rose"]
              ].map(([status, topic, person, tone]) => (
                <div key={status} className="rounded-xl border border-line bg-white p-3">
                  <Badge tone={tone as "warning" | "success" | "rose"}>{status}</Badge>
                  <p className="mt-2.5 text-[10px] font-semibold leading-4 text-ink">{topic}</p>
                  <p className="mt-1 text-[9px] text-stonewarm">{person}</p>
                  <div className="mt-3 h-1 rounded-full bg-burgundy-100"><div className={cn("h-full rounded-full bg-burgundy-700", status === "Pending" ? "w-1/3" : status === "Accepted" ? "w-2/3" : "w-full")} /></div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-burgundy-200 bg-burgundy-50 px-3 py-2.5">
              <p className="inline-flex items-center gap-2 text-[10px] font-medium text-burgundy-800"><LockKeyhole className="h-3.5 w-3.5" /> Email and meetup details stay hidden until acceptance.</p>
              <span className="text-[9px] font-semibold text-stonewarm">Server-enforced transitions</span>
            </div>
          </div>
        </div>
      </MockWindow>
    </div>
  );
}

function RolloutSlide() {
  const architecture = [
    {
      icon: Layers3,
      title: "Calm product surface",
      text: "Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, and Lucide. Mobile navigation, accessible dialogs, and reduced-motion-safe transitions."
    },
    {
      icon: ShieldCheck,
      title: "Server-side trust",
      text: "Signed HTTP-only sessions, salted scrypt passwords, participant checks, guarded request transitions, and serializers that omit email and Matric IDs."
    },
    {
      icon: Database,
      title: "Explicit data lifecycle",
      text: "A runnable local repository uses atomic JSON persistence. The included Supabase/Postgres contract adds RLS, triggers, Realtime enrollment, and pg_cron cleanup."
    }
  ];
  return (
    <div>
      <SlideHeading
        eyebrow="Reliability, architecture, rollout"
        title={<>Runnable today. A clear path to a campus deployment.</>}
        description="No invented traction or black-box claims—just the working product, its trust boundaries, and the included deployment path."
      />
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {architecture.map((item) => (
          <article key={item.title} className="rounded-2xl border border-line bg-white p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700"><item.icon className="h-[18px] w-[18px]" /></span>
            <h3 className="mt-3 text-sm font-semibold text-ink">{item.title}</h3>
            <p className="mt-1.5 text-[11px] leading-5 text-stonewarm">{item.text}</p>
          </article>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_0.95fr]">
        <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-burgundy-700">Rollout path</p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1 min-[1440px]:grid-cols-3">
            {[
              ["01", "Run the demo", "npm install · npm run dev"],
              ["02", "Pilot the loop", "One verified campus community"],
              ["03", "Connect production", "Supabase + admin ID verification"]
            ].map(([number, title, text]) => (
              <div key={number} className="rounded-xl border border-line bg-canvas p-3">
                <span className="font-mono text-[10px] font-bold text-burgundy-400">{number}</span>
                <p className="mt-1.5 text-[11px] font-semibold text-ink">{title}</p>
                <p className="mt-1 text-[9px] leading-4 text-stonewarm">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[9px] font-medium text-stonewarm">
            <span className="inline-flex items-center gap-1"><Server className="h-3 w-3 text-burgundy-700" /> app/api route handlers</span>
            <span className="inline-flex items-center gap-1"><KeyRound className="h-3 w-3 text-burgundy-700" /> lib/server trust boundary</span>
            <span className="inline-flex items-center gap-1"><RefreshCw className="h-3 w-3 text-burgundy-700" /> lib/utils weekly cycle</span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-burgundy-800 p-5 text-white sm:p-6">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-burgundy-200"><Sparkles className="h-3.5 w-3.5" /> See it, don&apos;t just hear it</p>
            <h3 className="mt-3 font-editorial text-2xl leading-tight sm:text-3xl">Open the working TuitMe product.</h3>
            <p className="mt-2 text-xs leading-6 text-burgundy-100">Use the one-tap demo, switch roles, match a course, and watch the weekly Study Hall reset logic in action.</p>
          </div>
          <div className="mt-5 flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:items-center">
            <LaunchLink inverse />
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-burgundy-100"><GraduationCap className="h-4 w-4" /> demo@tuitme.app</span>
          </div>
        </div>
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[9px] font-medium text-stonewarm">
        <span className="inline-flex items-center gap-1"><Workflow className="h-3 w-3 text-burgundy-700" /> Grounded in app/, components/, lib/, and supabase/</span>
        <span className="inline-flex items-center gap-1"><UsersRound className="h-3 w-3 text-burgundy-700" /> Student · Tutor · Both</span>
      </p>
    </div>
  );
}
