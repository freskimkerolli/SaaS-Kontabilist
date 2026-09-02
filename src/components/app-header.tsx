import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";

export function AppHeader({
  title,
  userName,
  links,
  actions,
}: {
  title: string;
  userName: string;
  links?: { href: string; label: string }[];
  actions?: React.ReactNode;
}) {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold tracking-tight">
            {title}
          </Link>
          <nav className="flex items-center gap-4 text-sm text-muted-foreground">
            {links?.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-foreground">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {actions}
          <span className="text-sm text-muted-foreground">{userName}</span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
