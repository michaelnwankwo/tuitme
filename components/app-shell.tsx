"use client";

import { ReactNode } from "react";
import {
  BookOpen,
  CalendarDays,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LibraryBig,
  LogOut,
  Search,
  ShieldAlert,
  UserRound
} from "lucide-react";
import { Logo } from "./logo";
import { Avatar, Button, VerificationBadge } from "./ui";
import type { ActiveMode, UserProfile } from "@/lib/types";
import { cn, roleLabel } from "@/lib/utils";

export type AppView = "dashboard" | "discover" | "sessions" | "hall" | "profile";

const navigation: Array<{ id: AppView; label: string; icon: typeof Compass }> = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "discover", label: "Find a tutor", icon: Compass },
  { id: "sessions", label: "My sessions", icon: CalendarDays },
  { id: "hall", label: "Study Hall", icon: LibraryBig },
  { id: "profile", label: "My profile", icon: UserRound }
];

export function AppShell({
  user,
  mode,
  view,
  onNavigate,
  onModeChange,
  onLogout,
  children
}: {
  user: UserProfile;
  mode: ActiveMode;
  view: AppView;
  onNavigate: (view: AppView) => void;
  onModeChange: (mode: ActiveMode) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="fixed inset-x-0 top-0 z-50 h-[72px] border-b border-line bg-white/95 backdrop-blur-md">
        <div className="flex h-full items-center gap-3 px-4 sm:px-6 lg:px-7">
          <button type="button" onClick={() => onNavigate("dashboard")} className="shrink-0 rounded-xl" aria-label="TuitMe overview">
            <span className="hidden sm:block"><Logo /></span>
            <span className="sm:hidden"><Logo compact /></span>
          </button>

          <div className="mx-auto flex rounded-xl border border-burgundy-200 bg-burgundy-50 p-1" role="group" aria-label="Switch between student and tutor mode">
            <button
              type="button"
              onClick={() => onModeChange("student")}
              aria-pressed={mode === "student"}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition sm:px-4",
                mode === "student"
                  ? "bg-burgundy-700 text-white shadow-sm"
                  : "text-burgundy-700 hover:bg-white/70"
              )}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Student
            </button>
            <button
              type="button"
              onClick={() => onModeChange("tutor")}
              aria-pressed={mode === "tutor"}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition sm:px-4",
                mode === "tutor"
                  ? "bg-burgundy-700 text-white shadow-sm"
                  : "text-burgundy-700 hover:bg-white/70"
              )}
            >
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" /> Tutor
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden xl:block"><VerificationBadge verified={user.verificationStatus === "verified"} compact /></div>
            <button
              type="button"
              onClick={() => onNavigate("profile")}
              className="flex items-center gap-2 rounded-xl p-1 transition hover:bg-burgundy-50"
              aria-label="Open my profile"
            >
              <Avatar name={user.fullName} size="sm" />
              <span className="hidden max-w-28 truncate text-xs font-semibold lg:block">{user.fullName.split(" ")[0]}</span>
            </button>
            <Button variant="ghost" size="icon" onClick={onLogout} aria-label="Sign out" title="Sign out" className="hidden sm:inline-flex">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-[72px] z-30 hidden w-60 border-r border-line bg-white lg:flex lg:flex-col">
        <div className="flex-1 px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-stonewarm">Your workspace</p>
          <nav className="space-y-1" aria-label="Workspace navigation">
            {navigation.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition",
                    active
                      ? "bg-burgundy-100 text-burgundy-800"
                      : "text-stonewarm hover:bg-burgundy-50 hover:text-burgundy-700"
                  )}
                >
                  <item.icon className={cn("h-[18px] w-[18px]", active && "text-burgundy-700")} aria-hidden="true" />
                  {item.label}
                  {item.id === "hall" ? <span className="ml-auto h-2 w-2 rounded-full bg-emerald-600" title="Live this week" /> : null}
                </button>
              );
            })}
          </nav>

          <div className="mt-7 rounded-2xl border border-burgundy-200 bg-burgundy-50 p-4">
            <div className="flex items-center gap-2 text-burgundy-800">
              <Search className="h-4 w-4" />
              <p className="text-xs font-bold">Quick course search</p>
            </div>
            <p className="mt-2 text-xs leading-5 text-stonewarm">Try “MTH 201” or “accounting” to find a peer who can help.</p>
            <Button variant="soft" size="sm" className="mt-3 w-full" onClick={() => onNavigate("discover")}>Explore tutors</Button>
          </div>
        </div>

        <div className="border-t border-line p-4">
          <div className="flex items-center gap-3 rounded-xl p-2">
            <Avatar name={user.fullName} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">{user.fullName}</p>
              <p className="mt-0.5 truncate text-[10px] text-stonewarm">{roleLabel(user.role)}</p>
            </div>
            <button type="button" onClick={onLogout} aria-label="Sign out" className="rounded-lg p-2 text-stonewarm hover:bg-burgundy-50 hover:text-burgundy-700">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-h-screen pb-24 pt-[72px] lg:pb-10 lg:pl-60">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-9 lg:py-9">
          {user.verificationStatus !== "verified" ? (
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
              <ShieldAlert className="h-5 w-5 shrink-0 text-amber-800" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-950">Your student ID is pending verification</p>
                <p className="mt-0.5 text-xs leading-5 text-amber-900">Verify your ID to request sessions, post in the Study Hall, and appear as a tutor.</p>
              </div>
              <Button size="sm" variant="secondary" className="border-amber-300 bg-white" onClick={() => onNavigate("profile")}>Verify now</Button>
            </div>
          ) : null}
          {children}
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Mobile navigation">
        <div className="grid h-16 grid-cols-5">
          {navigation.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[9px] font-semibold transition",
                  active ? "text-burgundy-700" : "text-stonewarm"
                )}
              >
                <span className={cn("flex h-7 w-11 items-center justify-center rounded-full", active && "bg-burgundy-100")}>
                  <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                {item.id === "dashboard" ? "Overview" : item.id === "discover" ? "Discover" : item.id === "sessions" ? "Sessions" : item.id === "hall" ? "Study Hall" : "Profile"}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
