import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  violet: "bg-violet-500/10 text-violet-600 ring-violet-500/15",
  indigo: "bg-indigo-500/10 text-indigo-600 ring-indigo-500/15",
  amber: "bg-amber-500/12 text-amber-600 ring-amber-500/20",
  red: "bg-red-500/10 text-red-600 ring-red-500/15",
  emerald: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/15",
  sky: "bg-sky-500/10 text-sky-600 ring-sky-500/15",
  slate: "bg-slate-500/10 text-slate-600 ring-slate-500/15",
} as const;

export type StatTone = keyof typeof TONES;

/** Kartë statistike: ikonë me ngjyrë, vlerë e madhe, etiketë dhe një rresht ndihmës. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "violet",
  href,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", TONES[tone])}>
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-2 font-heading text-2xl sm:text-3xl font-bold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </>
  );

  const classes = cn(
    "block rounded-xl bg-card p-4 sm:p-5 shadow-[0_1px_2px_oklch(0.2_0.04_276/0.04),0_4px_16px_-6px_oklch(0.2_0.04_276/0.06)] ring-1 ring-foreground/[0.07]",
    href && "transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/25",
    className
  );

  return href ? (
    <Link href={href} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/** Gjendje bosh brenda një karte ose liste. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-4 py-8 text-center", className)}>
      <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}
