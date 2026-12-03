import { BookOpenCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  compact = false,
  inverse = false
}: {
  className?: string;
  compact?: boolean;
  inverse?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)} aria-label="TuitMe home">
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl shadow-sm",
          inverse ? "bg-white text-burgundy-700" : "bg-burgundy-700 text-white"
        )}
      >
        <BookOpenCheck className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </div>
      {!compact ? (
        <span
          className={cn(
            "font-editorial text-[1.65rem] font-bold tracking-tight",
            inverse ? "text-white" : "text-burgundy-800"
          )}
        >
          TuitMe
        </span>
      ) : null}
    </div>
  );
}
