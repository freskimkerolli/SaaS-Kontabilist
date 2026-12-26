import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";

export function MarketingHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex">
          <Link href="/#veqorite" className="transition-colors hover:text-foreground">
            Veçoritë
          </Link>
          <Link href="/#pakot" className="transition-colors hover:text-foreground">
            Çmimet
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" render={<Link href="/login" />} nativeButton={false}>
            Kyçu
          </Button>
          <Button
            render={<Link href="/trial" />}
            nativeButton={false}
            className="brand-gradient text-white hover:opacity-90"
          >
            Provo falas
          </Button>
        </div>
      </div>
    </header>
  );
}
