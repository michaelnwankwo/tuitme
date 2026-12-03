"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Landing } from "./landing";
import { AppShell, type AppView } from "./app-shell";
import { Dashboard } from "./dashboard";
import { Discover } from "./discover";
import { Sessions } from "./sessions";
import { Hall } from "./hall";
import { Profile } from "./profile";
import { RequestDialog } from "./request-dialog";
import { Logo } from "./logo";
import { Spinner, Toast } from "./ui";
import { api, postJson, patchJson } from "@/lib/client/api";
import type {
  ActiveMode,
  HallMessageView,
  HallPostKind,
  HallResponse,
  MatchRequestView,
  PublicProfile,
  TutorCard,
  UserProfile
} from "@/lib/types";

type ToastState = { message: string; tone: "success" | "error" } | null;
type RequestTarget = { tutor: PublicProfile | TutorCard; courseCode?: string } | null;

export function TuitMeApp({ forceIntro = false }: { forceIntro?: boolean }) {
  const [user, setUser] = useState<UserProfile | null | undefined>(undefined);
  const [introVisible, setIntroVisible] = useState(forceIntro);
  const [view, setView] = useState<AppView>("dashboard");
  const [mode, setMode] = useState<ActiveMode>("student");
  const [requests, setRequests] = useState<MatchRequestView[]>([]);
  const [tutors, setTutors] = useState<TutorCard[]>([]);
  const [hallMessages, setHallMessages] = useState<HallMessageView[]>([]);
  const [hallResetAt, setHallResetAt] = useState<string | null>(null);
  const [hallWeekStartedAt, setHallWeekStartedAt] = useState<string | null>(null);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [tutorsLoading, setTutorsLoading] = useState(true);
  const [hallLoading, setHallLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");
  const [hallError, setHallError] = useState("");
  const [toast, setToast] = useState<ToastState>(null);
  const [requestTarget, setRequestTarget] = useState<RequestTarget>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
  }, []);

  const closeToast = useCallback(() => setToast(null), []);

  const navigate = useCallback((nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const refreshRequests = useCallback(async (showLoading = false) => {
    if (showLoading) setRequestsLoading(true);
    try {
      const data = await api<{ requests: MatchRequestView[] }>("/api/requests");
      setRequests(data.requests);
      setRequestsError("");
    } catch (error) {
      setRequestsError(error instanceof Error ? error.message : "Could not load sessions.");
    } finally {
      if (showLoading) setRequestsLoading(false);
    }
  }, []);

  const refreshHall = useCallback(async (showLoading = false) => {
    if (showLoading) setHallLoading(true);
    try {
      const data = await api<HallResponse>("/api/hall");
      setHallMessages(data.messages);
      setHallResetAt(data.resetAt);
      setHallWeekStartedAt(data.weekStartedAt);
      setHallError("");
    } catch (error) {
      setHallError(error instanceof Error ? error.message : "Could not load the Study Hall.");
    } finally {
      if (showLoading) setHallLoading(false);
    }
  }, []);

  const refreshTutors = useCallback(async () => {
    setTutorsLoading(true);
    try {
      const data = await api<{ tutors: TutorCard[]; subjects: string[] }>("/api/tutors");
      setTutors(data.tutors);
    } catch {
      setTutors([]);
    } finally {
      setTutorsLoading(false);
    }
  }, []);

  const userId = user?.id;
  const verificationStatus = user?.verificationStatus;

  const restorePreferredMode = useCallback((profile: UserProfile) => {
    const storedMode = window.localStorage.getItem(`tuitme-mode-${profile.id}`) as ActiveMode | null;
    if (storedMode === "student" || storedMode === "tutor") {
      setMode(storedMode);
    } else {
      setMode(profile.role === "tutor" ? "tutor" : "student");
    }
  }, []);

  useEffect(() => {
    let active = true;
    api<{ user: UserProfile | null }>("/api/auth/me")
      .then((data) => {
        if (!active) return;
        if (data.user) restorePreferredMode(data.user);
        setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [restorePreferredMode]);

  useEffect(() => {
    if (!userId) return;
    void Promise.resolve().then(async () => {
      await refreshRequests(true);
      if (verificationStatus === "verified") {
        await Promise.all([refreshTutors(), refreshHall(true)]);
      } else {
        setTutorsLoading(false);
        setHallLoading(false);
      }
    });
  }, [userId, verificationStatus, refreshHall, refreshRequests, refreshTutors]);

  useEffect(() => {
    if (!userId || verificationStatus !== "verified") return;
    const hallTimer = window.setInterval(() => void refreshHall(false), 7000);
    const requestTimer = window.setInterval(() => void refreshRequests(false), 15000);
    const onFocus = () => {
      void refreshHall(false);
      void refreshRequests(false);
    };
    window.addEventListener("focus", onFocus);

    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("tuitme-study-hall");
      channelRef.current = channel;
      channel.onmessage = (event) => {
        if (event.data === "hall-updated") void refreshHall(false);
        if (event.data === "requests-updated") void refreshRequests(false);
      };
    }

    return () => {
      window.clearInterval(hallTimer);
      window.clearInterval(requestTimer);
      window.removeEventListener("focus", onFocus);
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, [userId, verificationStatus, refreshHall, refreshRequests]);

  async function handleAuthenticated(authenticatedUser: UserProfile, isNew = false) {
    restorePreferredMode(authenticatedUser);
    setUser(authenticatedUser);
    setView(isNew ? "profile" : "dashboard");
    if (forceIntro) {
      setIntroVisible(false);
      window.history.replaceState(null, "", "/");
    }
    notify(
      isNew
        ? "Welcome to TuitMe. Verify your campus ID to unlock the full workspace."
        : `Welcome back, ${authenticatedUser.fullName.split(" ")[0]}.`
    );
  }

  function openWorkspaceFromIntro() {
    setIntroVisible(false);
    window.history.replaceState(null, "", "/");
  }

  async function handleLogout() {
    try {
      await postJson<{ ok: boolean }>("/api/auth/logout");
    } finally {
      setUser(null);
      setRequests([]);
      setTutors([]);
      setHallMessages([]);
      setRequestTarget(null);
      setView("dashboard");
    }
  }

  async function handleModeChange(nextMode: ActiveMode) {
    if (!user || nextMode === mode) return;
    if ((user.role === "student" && nextMode === "tutor") || (user.role === "tutor" && nextMode === "student")) {
      try {
        const data = await patchJson<{ user: UserProfile }>("/api/profile", { role: "both" });
        setUser(data.user);
        notify(`${nextMode === "tutor" ? "Tutor" : "Student"} mode enabled. You now have a dual-role account.`);
      } catch (error) {
        notify(error instanceof Error ? error.message : "Could not switch modes.", "error");
        return;
      }
    }
    setMode(nextMode);
    window.localStorage.setItem(`tuitme-mode-${user.id}`, nextMode);
    setView("dashboard");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleProfileSave(updates: Partial<UserProfile>) {
    try {
      const data = await patchJson<{ user: UserProfile }>("/api/profile", updates);
      setUser(data.user);
      if (data.user.role === "student" && mode === "tutor") setMode("student");
      if (data.user.role === "tutor" && mode === "student") setMode("tutor");
      notify("Your profile has been saved.");
      if (data.user.verificationStatus === "verified") void refreshTutors();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save your profile.", "error");
      throw error;
    }
  }

  async function handleVerify() {
    try {
      const data = await postJson<{ user: UserProfile }>("/api/profile/verify");
      setUser(data.user);
      notify("Campus ID verified. Requests and the Study Hall are now unlocked.");
      void refreshTutors();
      void refreshHall(true);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Verification failed.", "error");
      throw error;
    }
  }

  async function handleRateSession(requestId: string, stars: number, note: string) {
    const data = await postJson<{ rating: MatchRequestView["rating"] }>("/api/ratings", {
      requestId,
      stars,
      note
    });
    setRequests((current) =>
      current.map((request) =>
        request.id === requestId ? { ...request, rating: data.rating } : request
      )
    );
    channelRef.current?.postMessage("requests-updated");
    notify("Thanks — your rating is now part of your tutor's reputation.");
    void refreshTutors();
  }

  async function handleSessionAction(id: string, action: "accept" | "decline" | "complete" | "cancel") {
    try {
      const data = await patchJson<{ request: MatchRequestView }>("/api/requests", { id, action });
      setRequests((current) => current.map((request) => request.id === id ? data.request : request));
      channelRef.current?.postMessage("requests-updated");
      const messages = {
        accept: "Session accepted. Contact and meetup details are now unlocked.",
        decline: "The session request has been declined.",
        complete: "Session marked complete. Nice work showing up for each other.",
        cancel: "The session request has been cancelled."
      };
      notify(messages[action]);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not update this session.", "error");
    }
  }

  function handleRequestCreated(request: MatchRequestView) {
    setRequests((current) => [request, ...current.filter((item) => item.id !== request.id)]);
    channelRef.current?.postMessage("requests-updated");
    notify(`Request sent to ${request.tutor.fullName}. You can track it in My sessions.`);
  }

  async function handleHallPost(input: { kind: HallPostKind; courseCode: string; body: string }) {
    try {
      await postJson<{ message: HallMessageView }>("/api/hall", input);
      await refreshHall(false);
      channelRef.current?.postMessage("hall-updated");
      notify("Your post is live in this week's Study Hall.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Your post could not be published.", "error");
      throw error;
    }
  }

  function openRequest(tutor: PublicProfile | TutorCard, courseCode = "") {
    setRequestTarget({ tutor, courseCode });
  }

  if (user === undefined) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas">
        <Logo />
        <div className="mt-7 flex items-center gap-2 text-xs text-stonewarm"><Spinner className="h-4 w-4" /> Preparing your study space…</div>
      </div>
    );
  }

  if (user === null) {
    return <Landing onAuthenticated={handleAuthenticated} />;
  }

  if (introVisible) {
    return (
      <Landing
        isAuthenticated
        onOpenWorkspace={openWorkspaceFromIntro}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <>
      <AppShell
        user={user}
        mode={mode}
        view={view}
        onNavigate={navigate}
        onModeChange={handleModeChange}
        onLogout={handleLogout}
      >
        {view === "dashboard" ? (
          <Dashboard
            user={user}
            mode={mode}
            requests={requests}
            tutors={tutors}
            loading={(requestsLoading || tutorsLoading) && requests.length === 0 && tutors.length === 0}
            onNavigate={navigate}
            onRequestTutor={(tutor) => openRequest(tutor)}
          />
        ) : null}
        {view === "discover" ? <Discover onRequestTutor={(tutor) => openRequest(tutor)} /> : null}
        {view === "sessions" ? (
          <Sessions
            requests={requests}
            loading={requestsLoading}
            error={requestsError}
            onAction={handleSessionAction}
            onNavigate={navigate}
            onRefresh={() => void refreshRequests(true)}
            onRate={handleRateSession}
          />
        ) : null}
        {view === "hall" ? (
          <Hall
            user={user}
            messages={hallMessages}
            resetAt={hallResetAt}
            weekStartedAt={hallWeekStartedAt}
            loading={hallLoading}
            error={hallError}
            onPost={handleHallPost}
            onRefresh={() => refreshHall(true)}
            onRequestFromPost={(message) => openRequest(message.author, message.courseCode)}
            onVerify={() => navigate("profile")}
          />
        ) : null}
        {view === "profile" ? (
          <Profile
            key={`${user.id}-${user.updatedAt}`}
            user={user}
            onSave={handleProfileSave}
            onVerify={handleVerify}
            onLogout={handleLogout}
          />
        ) : null}
      </AppShell>

      {requestTarget ? (
        <RequestDialog
          key={`${requestTarget.tutor.id}-${requestTarget.courseCode || "general"}`}
          open
          tutor={requestTarget.tutor}
          defaultCourse={requestTarget.courseCode || ""}
          onClose={() => setRequestTarget(null)}
          onCreated={handleRequestCreated}
        />
      ) : null}
      {toast ? <Toast message={toast.message} tone={toast.tone} onClose={closeToast} /> : null}
    </>
  );
}
