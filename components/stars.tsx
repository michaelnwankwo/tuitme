"use client";

import { useId, useState } from "react";
import { Sparkles, Star } from "lucide-react";
import { cn, formatRatingAverage } from "@/lib/utils";

const STAR_VALUES = [1, 2, 3, 4, 5];
const GOLD_FILL = "fill-[#EAB308]";
const GOLD_STROKE = "text-[#D99B06]";
const EMPTY_STROKE = "text-[#D8CDCF]";

export function StarRating({
  value,
  onChange,
  disabled = false,
  label = "Session rating",
  size = "md"
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label?: string;
  size?: "md" | "lg";
}) {
  const [hovered, setHovered] = useState(0);
  const hintId = useId();
  const active = hovered || value;
  const iconSize = size === "lg" ? "h-8 w-8" : "h-6 w-6";

  function choose(next: number) {
    if (!disabled) onChange(next);
  }

  return (
    <div>
      <div
        role="radiogroup"
        aria-label={label}
        aria-describedby={hintId}
        className="inline-flex items-center gap-1"
        onMouseLeave={() => setHovered(0)}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            choose(Math.min(5, (value || 0) + 1));
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            choose(Math.max(1, (value || 1) - 1));
          } else if (event.key >= "1" && event.key <= "5") {
            event.preventDefault();
            choose(Number(event.key));
          }
        }}
      >
        {STAR_VALUES.map((star) => {
          const filled = star <= active;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} star${star === 1 ? "" : "s"}`}
              disabled={disabled}
              onClick={() => choose(star)}
              onMouseEnter={() => setHovered(star)}
              onFocus={() => setHovered(star)}
              onBlur={() => setHovered(0)}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-xl transition-transform",
                "hover:scale-105 hover:bg-[#FBF3DC] focus-visible:bg-[#FBF3DC]",
                "disabled:cursor-not-allowed disabled:opacity-60"
              )}
            >
              <Star
                className={cn(
                  iconSize,
                  "transition-colors",
                  filled ? `${GOLD_FILL} ${GOLD_STROKE}` : `fill-transparent ${EMPTY_STROKE}`
                )}
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
      <span id={hintId} className="sr-only" aria-live="polite">
        {value ? `${value} of 5 stars selected` : "No rating selected"}
      </span>
    </div>
  );
}

export function StarRow({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} out of 5 stars`}>
      {STAR_VALUES.map((star) => (
        <Star
          key={star}
          className={cn(
            "h-4 w-4",
            star <= value ? `${GOLD_FILL} ${GOLD_STROKE}` : `fill-transparent ${EMPTY_STROKE}`
          )}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function RatingSummary({
  avgRating,
  ratingCount,
  className,
  showNewLabel = true
}: {
  avgRating: number;
  ratingCount: number;
  className?: string;
  showNewLabel?: boolean;
}) {
  if (ratingCount <= 0) {
    if (!showNewLabel) return null;
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-line bg-stone-50 px-2 py-0.5 text-[11px] font-semibold text-stonewarm",
          className
        )}
        title="No ratings yet"
      >
        <Sparkles className="h-3 w-3" aria-hidden="true" /> New
      </span>
    );
  }

  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      aria-label={`Rated ${formatRatingAverage(avgRating)} out of 5 from ${ratingCount} ${
        ratingCount === 1 ? "rating" : "ratings"
      }`}
      title={`${formatRatingAverage(avgRating)} out of 5 · ${ratingCount} ${
        ratingCount === 1 ? "rating" : "ratings"
      }`}
    >
      <Star className={cn("h-3.5 w-3.5", GOLD_FILL, GOLD_STROKE)} strokeWidth={1.6} aria-hidden="true" />
      <span className="text-xs font-bold text-ink">{formatRatingAverage(avgRating)}</span>
      <span className="text-[11px] text-stonewarm">({ratingCount})</span>
    </span>
  );
}
