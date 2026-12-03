"use client";

import {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  useEffect,
  useId,
  useRef
} from "react";
import { AlertCircle, CheckCircle2, Inbox, Loader2, X } from "lucide-react";
import { cn, initials, statusLabels } from "@/lib/utils";
import type { MatchStatus } from "@/lib/types";

type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-burgundy-700 text-white shadow-sm hover:bg-burgundy-800 active:bg-burgundy-900 disabled:bg-burgundy-300",
    secondary:
      "border border-line bg-white text-ink hover:border-burgundy-300 hover:bg-burgundy-50",
    soft:
      "bg-burgundy-100 text-burgundy-700 hover:bg-burgundy-200",
    ghost:
      "text-stonewarm hover:bg-burgundy-50 hover:text-burgundy-700",
    danger:
      "border border-red-200 bg-white text-red-700 hover:bg-red-50"
  };
  const sizes: Record<ButtonSize, string> = {
    sm: "min-h-9 gap-1.5 rounded-lg px-3 text-xs font-semibold",
    md: "min-h-11 gap-2 rounded-xl px-4 text-sm font-semibold",
    lg: "min-h-12 gap-2 rounded-xl px-5 text-sm font-semibold",
    icon: "h-10 w-10 justify-center rounded-xl p-0"
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "min-h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-stone-400 hover:border-stone-300 focus:border-burgundy-500 focus:ring-2 focus:ring-burgundy-100 disabled:bg-stone-50",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full resize-none rounded-xl border border-line bg-white px-3.5 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-stone-400 hover:border-stone-300 focus:border-burgundy-500 focus:ring-2 focus:ring-burgundy-100",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "min-h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none transition hover:border-stone-300 focus:border-burgundy-500 focus:ring-2 focus:ring-burgundy-100",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  className
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-xs font-semibold text-ink">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-xs text-red-700">{error}</span> : null}
      {!error && hint ? <span className="mt-1.5 block text-xs leading-5 text-stonewarm">{hint}</span> : null}
    </label>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-line bg-white shadow-card", className)}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className
}: {
  children: ReactNode;
  tone?: "neutral" | "rose" | "success" | "warning" | "danger";
  className?: string;
}) {
  const tones = {
    neutral: "border-line bg-stone-50 text-stonewarm",
    rose: "border-burgundy-200 bg-burgundy-100 text-burgundy-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    danger: "border-red-200 bg-red-50 text-red-700"
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function VerificationBadge({ verified, compact = false }: { verified: boolean; compact?: boolean }) {
  return verified ? (
    <Badge tone="rose" className={compact ? "px-2 py-1" : undefined}>
      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      {compact ? "Verified" : "ID Verified"}
    </Badge>
  ) : (
    <Badge tone="warning" className={compact ? "px-2 py-1" : undefined}>
      <AlertCircle className="h-3 w-3" aria-hidden="true" />
      {compact ? "Pending" : "Pending Verification"}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: MatchStatus }) {
  const tones: Record<MatchStatus, "warning" | "success" | "danger" | "neutral" | "rose"> = {
    pending: "warning",
    accepted: "success",
    declined: "danger",
    completed: "rose",
    cancelled: "neutral"
  };
  return <Badge tone={tones[status]}>{statusLabels[status]}</Badge>;
}

export function Avatar({
  name,
  size = "md",
  className
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizes = {
    sm: "h-8 w-8 text-[10px]",
    md: "h-10 w-10 text-xs",
    lg: "h-12 w-12 text-sm",
    xl: "h-16 w-16 text-lg"
  };
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-burgundy-200 bg-burgundy-100 font-bold text-burgundy-700",
        sizes[size],
        className
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-burgundy-700", className)} aria-label="Loading" />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-stone-100", className)} />;
}

export function EmptyState({
  title,
  description,
  action,
  icon
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-100 text-burgundy-700">
        {icon || <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="font-editorial text-xl text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-stonewarm">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
  footer,
  icon
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  footer?: ReactNode;
  icon?: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    window.setTimeout(() => panelRef.current?.focus(), 0);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-5">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 h-full w-full cursor-default bg-ink/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative max-h-[92vh] w-full overflow-hidden rounded-t-3xl border border-line bg-white shadow-2xl outline-none sm:rounded-3xl",
          widths[size]
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            {icon ? <div className="shrink-0">{icon}</div> : null}
            <div className="min-w-0">
              <h2 id={titleId} className="font-editorial text-2xl text-ink">{title}</h2>
              {description ? <p className="mt-1 text-sm leading-6 text-stonewarm">{description}</p> : null}
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close dialog" className="h-11 w-11 shrink-0">
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div className="max-h-[calc(92vh-9rem)] overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer ? <div className="border-t border-line bg-canvas px-5 py-4 sm:px-6">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Toast({
  message,
  tone = "success",
  onClose
}: {
  message: string;
  tone?: "success" | "error";
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 4500);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-3 rounded-2xl border border-line bg-white p-4 text-sm shadow-2xl"
    >
      {tone === "success" ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
      ) : (
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
      )}
      <p className="flex-1 leading-6 text-ink">{message}</p>
      <button type="button" onClick={onClose} aria-label="Dismiss notification" className="text-stonewarm hover:text-ink">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-burgundy-700">{eyebrow}</p>
        ) : null}
        <h1 className="font-editorial text-3xl tracking-tight text-ink sm:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-stonewarm">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
