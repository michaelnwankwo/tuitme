"use client";

import { FormEvent, useState } from "react";
import { CalendarPlus, Clock3, LockKeyhole, MapPin, Send, Video } from "lucide-react";
import { postJson } from "@/lib/client/api";
import type {
  MatchRequestView,
  MeetupMode,
  PublicProfile,
  TutorCard
} from "@/lib/types";
import {
  formatCourseCode,
  meetupLabels,
  shortMeetupLabels,
  todayInputValue
} from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
  VerificationBadge
} from "./ui";

export function RequestDialog({
  open,
  tutor,
  defaultCourse = "",
  onClose,
  onCreated
}: {
  open: boolean;
  tutor: PublicProfile | TutorCard | null;
  defaultCourse?: string;
  onClose: () => void;
  onCreated: (request: MatchRequestView) => void;
}) {
  const [courseCode, setCourseCode] = useState(() =>
    formatCourseCode(defaultCourse || tutor?.subjects[0] || "")
  );
  const [topic, setTopic] = useState("");
  const [mode, setMode] = useState<MeetupMode>(() => tutor?.meetupModes[0] || "online");
  const [preferredDate, setPreferredDate] = useState(todayInputValue(1));
  const [preferredTime, setPreferredTime] = useState("15:00");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!tutor) return;
    setLoading(true);
    setError("");
    try {
      const data = await postJson<{ request: MatchRequestView }>("/api/requests", {
        tutorId: tutor.id,
        courseCode: formatCourseCode(courseCode),
        topic,
        mode,
        preferredDate,
        preferredTime,
        durationMinutes,
        message
      });
      onCreated(data.request);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not send your request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request a study session"
      description="Share a clear goal and suggest a time. Your tutor can accept or decline."
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-1.5 text-[11px] leading-5 text-stonewarm">
            <LockKeyhole className="h-3.5 w-3.5" /> Contact details unlock after acceptance.
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" form="session-request-form" loading={loading} disabled={!tutor}>
              <Send className="h-4 w-4" /> Send request
            </Button>
          </div>
        </div>
      }
    >
      {tutor ? (
        <form id="session-request-form" onSubmit={submit} className="space-y-5">
          <div className="flex items-center gap-3 rounded-2xl border border-burgundy-200 bg-burgundy-50 p-4">
            <Avatar name={tutor.fullName} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{tutor.fullName}</p>
                <VerificationBadge verified={tutor.verificationStatus === "verified"} compact />
              </div>
              <p className="mt-1 text-xs text-stonewarm">{tutor.department} · {tutor.level}</p>
            </div>
            <Badge tone="rose">{tutor.rateType === "free" ? "Free peer help" : tutor.hourlyRate ? `₦${tutor.hourlyRate.toLocaleString()}/hr` : "Custom rate"}</Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Course code" hint="Use the code on your course outline.">
              <Input
                required
                value={courseCode}
                onChange={(event) => setCourseCode(formatCourseCode(event.target.value))}
                placeholder="e.g. MTH 201"
                className="uppercase"
              />
            </Field>
            <Field label="What do you want to cover?">
              <Input
                value={topic}
                onChange={(event) => setTopic(event.target.value.slice(0, 160))}
                placeholder="e.g. Integration by parts"
                maxLength={160}
              />
            </Field>
          </div>

          {tutor.subjects.length ? (
            <div className="-mt-2 flex flex-wrap gap-1.5">
              {tutor.subjects.map((subject) => (
                <button
                  key={subject}
                  type="button"
                  onClick={() => setCourseCode(subject)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    courseCode === subject
                      ? "border-burgundy-700 bg-burgundy-700 text-white"
                      : "border-line bg-white text-stonewarm hover:border-burgundy-300 hover:text-burgundy-700"
                  }`}
                >
                  {subject}
                </button>
              ))}
            </div>
          ) : null}

          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-ink">Preferred meetup mode</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {tutor.meetupModes.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setMode(item)}
                  className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition ${
                    mode === item
                      ? "border-burgundy-700 bg-burgundy-100 text-burgundy-800 ring-1 ring-burgundy-700"
                      : "border-line bg-white text-stonewarm hover:border-burgundy-300"
                  }`}
                  aria-pressed={mode === item}
                >
                  {item === "online" ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                  {shortMeetupLabels[item]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-stonewarm">{meetupLabels[mode]}</p>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Preferred date">
              <Input type="date" required min={todayInputValue()} value={preferredDate} onChange={(event) => setPreferredDate(event.target.value)} />
            </Field>
            <Field label="Preferred time">
              <Input type="time" required value={preferredTime} onChange={(event) => setPreferredTime(event.target.value)} />
            </Field>
            <Field label="Duration">
              <Select value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))}>
                {[30, 45, 60, 90, 120, 150, 180, 240].map((duration) => (
                  <option key={duration} value={duration}>{duration < 60 ? `${duration} minutes` : `${duration / 60} ${duration === 60 ? "hour" : "hours"}`}</option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="A note for your tutor" hint={`${message.length}/500 · Specific questions get better sessions.`}>
            <Textarea
              rows={4}
              maxLength={500}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Tell your tutor what you have tried and where you keep getting stuck…"
            />
          </Field>

          <div className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-4 text-xs leading-5 text-stonewarm">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-burgundy-700" />
            <p>This is a preferred time, not a confirmed booking. The session is scheduled once {tutor.fullName.split(" ")[0]} accepts your request.</p>
          </div>

          {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{error}</div> : null}
        </form>
      ) : null}
    </Modal>
  );
}
