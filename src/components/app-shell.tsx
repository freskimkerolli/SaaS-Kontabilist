import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "@/lib/auth";
import { Logo, LogoMark } from "@/components/logo";
import { MobileNav, SidebarNav, type NavItem } from "@/components/sidebar-nav";
import { cn } from "@/lib/utils";

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

async function logout() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

/**
 * Korniza e aplikacionit për kontabilistin dhe pronarin e platformës:
 * sidebar i errët në desktop, shirit i sipërm + menu horizontale në telefon.
 */
export function AppShell({
  workspace,
  workspaceLabel,
  nav,
  userName,
  userEmail,
  actions,
  banners,
  children,
  wide = false,
}: {
  /** Emri që shfaqet nën logo (p.sh. emri i studios). */
  workspace: string;
  /** Etiketa e vogël mbi emrin (p.sh. "Studio" ose "Platforma"). */
  workspaceLabel: string;
  nav: NavItem[];
  userName: string;
  userEmail: string;
  actions?: React.ReactNode;
  banners?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="app-canvas min-h-screen">
      {/* Sidebar — desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex print:hidden">
        <div className="px-5 pt-5 pb-4">
          <Logo tone="light" />
        </div>
        <div className="mx-3 mb-4 rounded-xl border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5">
          <p className="text-[11px] font-medium tracking-wide text-sidebar-foreground/50 uppercase">
            {workspaceLabel}
          </p>
          <p className="truncate text-sm font-semibold text-sidebar-accent-foreground" title={workspace}>
            {workspace}
          </p>
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <SidebarNav items={nav} />
        </div>
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2 rounded-lg p-1.5">
            <Link
              href="/account"
              title="Llogaria ime: fjalëkalimi dhe verifikimi me dy hapa"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-sidebar-accent/60"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-primary/20 text-xs font-semibold text-sidebar-accent-foreground ring-1 ring-sidebar-primary/40">
                {initials(userName)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-sidebar-accent-foreground">
                  {userName}
                </span>
                <span className="block truncate text-xs text-sidebar-foreground/55">{userEmail}</span>
              </span>
            </Link>
            <form action={logout}>
              <button
                type="submit"
                title="Dil"
                aria-label="Dil"
                className="flex size-8 items-center justify-center rounded-lg text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        {banners}
        {/* Shiriti i sipërm */}
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md print:hidden">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <LogoMark className="size-7 text-sm" />
              <span className="max-w-[45vw] truncate text-sm font-semibold">{workspace}</span>
            </Link>
            <p className="hidden text-sm text-muted-foreground lg:block">
              {workspaceLabel} <span className="text-foreground/30">/</span>{" "}
              <span className="font-medium text-foreground">{workspace}</span>
            </p>
            <div className="ml-auto flex items-center gap-1.5">
              {actions}
              <Link
                href="/account"
                title="Llogaria ime"
                className="flex size-9 items-center justify-center rounded-full brand-gradient text-xs font-semibold text-white lg:hidden"
              >
                {initials(userName)}
              </Link>
              <form action={logout} className="lg:hidden">
                <button
                  type="submit"
                  aria-label="Dil"
                  className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <LogOut className="size-4" />
                </button>
              </form>
            </div>
          </div>
          <MobileNav items={nav} />
        </header>

        <main
          className={cn(
            "mx-auto px-4 py-8 sm:px-6 lg:px-8 lg:py-10 print:p-0",
            wide ? "max-w-7xl" : "max-w-6xl"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

/** Titulli standard i një faqeje: titull, përshkrim dhe veprime në të djathtë. */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0 space-y-1">
        {eyebrow && <div className="text-sm font-medium text-primary">{eyebrow}</div>}
        <h1 className="text-2xl font-bold sm:text-[28px]">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
