import Link from "next/link";
import { LogOut } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { initials } from "@/components/app-shell";
import { requireClient } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { signOut } from "@/lib/auth";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireClient();
  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: user.firmId } });
  const userName = user.name ?? user.email ?? "";

  return (
    <div className="app-canvas min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Link href="/portal" className="flex min-w-0 items-center gap-2.5">
            <LogoMark />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold">{firm.name}</span>
              <span className="block text-xs text-muted-foreground">Portali i klientit</span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href="/account"
              title="Llogaria ime"
              className="flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm transition-colors hover:bg-muted"
            >
              <span className="brand-gradient flex size-8 items-center justify-center rounded-full text-xs font-semibold text-white">
                {initials(userName)}
              </span>
              <span className="hidden max-w-40 truncate font-medium sm:block">{userName}</span>
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button
                type="submit"
                aria-label="Dil"
                title="Dil"
                className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">{children}</main>
    </div>
  );
}
