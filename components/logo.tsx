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
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* The local SVG keeps the official emblem sharp at every size. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.svg"
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 shrink-0 rounded-xl shadow-sm"
        aria-hidden="true"
      />
      {!compact ? (
        <span
          className={cn(
            "font-editorial text-[1.65rem] font-bold leading-none tracking-tight",
            inverse ? "text-white" : "text-burgundy-800"
          )}
        >
          TuitMe
        </span>
      ) : null}
    </span>
  );
}
