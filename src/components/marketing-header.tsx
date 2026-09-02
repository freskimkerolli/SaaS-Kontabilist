import Link from "next/link";
import { Button } from "@/components/ui/button";

export function MarketingHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white">
            K
          </span>
          <span className="text-lg font-semibold tracking-tight">Kontabilist</span>
        </Link>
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
            render={<Link href="/#pakot" />}
            nativeButton={false}
            className="bg-gradient-to-r from-indigo-500 to-violet-600 text-white hover:opacity-90"
          >
            Fillo tani
          </Button>
        </div>
      </div>
    </header>
  );
}
