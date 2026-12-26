import Link from "next/link";
import { cn } from "@/lib/utils";

/** Shenja e markës: katror me gradient dhe "K", plus emri (opsional). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "brand-gradient flex size-8 shrink-0 items-center justify-center rounded-[10px] font-heading text-[15px] font-bold text-white shadow-[0_2px_8px_-2px_oklch(0.5_0.23_285/0.6),inset_0_1px_0_oklch(1_0_0/0.25)]",
        className
      )}
      aria-hidden
    >
      K
    </span>
  );
}

export function Logo({
  href = "/",
  tone = "dark",
  className,
}: {
  href?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-heading text-[17px] font-bold tracking-tight",
          tone === "light" ? "text-white" : "text-foreground"
        )}
      >
        Kontabilisti
      </span>
    </Link>
  );
}
