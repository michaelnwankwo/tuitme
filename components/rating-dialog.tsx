"use client";

import { FormEvent, useState } from "react";
import { Send, Star } from "lucide-react";
import { MAX_RATING_NOTE } from "@/lib/utils";
import { Button, Field, Modal, Textarea } from "./ui";
import { StarRating } from "./stars";

export function RatingDialog({
  open,
  tutorName,
  courseCode,
  onClose,
  onSubmit
}: {
  open: boolean;
  tutorName: string;
  courseCode: string;
  onClose: () => void;
  onSubmit: (input: { stars: number; note: string }) => Promise<void>;
}) {
  const [stars, setStars] = useState(0);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (stars < 1) {
      setError("Choose between 1 and 5 stars before submitting.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await onSubmit({ stars, note: note.trim().slice(0, MAX_RATING_NOTE) });
      setStars(0);
      setNote("");
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Your rating could not be saved.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Rate this session"
      description={`Share honest feedback about your ${courseCode} session with ${tutorName}.`}
      icon={
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FBF3DC] text-[#D99B06]">
          <Star className="h-5 w-5 fill-[#EAB308]" strokeWidth={1.6} aria-hidden="true" />
        </span>
      }
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-5 text-stonewarm">
            One rating per completed session. Feedback helps future students choose well.
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="session-rating-form" loading={loading}>
              <Send className="h-4 w-4" /> Submit rating
            </Button>
          </div>
        </div>
      }
    >
      <form id="session-rating-form" onSubmit={submit} className="space-y-5">
        <div>
          <p className="mb-2 text-xs font-semibold text-ink">Your rating</p>
          <StarRating value={stars} onChange={setStars} size="lg" label="Your session rating" />
          <p className="mt-2 text-xs text-stonewarm" aria-hidden="true">
            {stars === 0
              ? "Select 1–5 gold stars"
              : stars === 1
                ? "1 star · Needs improvement"
                : stars === 2
                  ? "2 stars · Fair"
                  : stars === 3
                    ? "3 stars · Good"
                    : stars === 4
                      ? "4 stars · Very good"
                      : "5 stars · Excellent"}
          </p>
        </div>
        <Field
          label="Short note (optional)"
          hint={`${note.length}/${MAX_RATING_NOTE} characters`}
        >
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value.slice(0, MAX_RATING_NOTE))}
            maxLength={MAX_RATING_NOTE}
            rows={4}
            placeholder="What went well? What should future students know?"
          />
        </Field>
        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">
            {error}
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
