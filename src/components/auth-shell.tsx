import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/logo";

const HIGHLIGHTS = [
  "Portal për klientët: ngarkojnë faturat direkt nga telefoni",
  "Kujtesa automatike për TVSH-në, pagat dhe deklaratat",
  "Leximi i faturave me AI: shuma, TVSH-ja dhe furnitori",
  "Chat, pagesa dhe raporte në një vend të vetëm",
];

/** Faqe e ndarë për kyçjen dhe rivendosjen e fjalëkalimit: paneli i markës majtas, forma djathtas. */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-10 text-white lg:flex lg:flex-col">
        <div
          className="pointer-events-none absolute -top-40 -left-32 size-[32rem] rounded-full bg-indigo-500/30 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-24 -bottom-40 size-[28rem] rounded-full bg-fuchsia-500/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:40px_40px]"
          aria-hidden
        />
        <div className="relative">
          <Logo tone="light" />
        </div>
        <div className="relative mt-auto max-w-md space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl leading-tight font-bold">
              Studioja jote kontabël,{" "}
              <span className="bg-gradient-to-r from-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
                e organizuar
              </span>
              .
            </h2>
            <p className="text-sm text-white/65">
              Më pak email-e dhe telefonata, më shumë kohë për punën që ka rëndësi.
            </p>
          </div>
          <ul className="space-y-3">
            {HIGHLIGHTS.map((h) => (
              <li key={h} className="flex items-start gap-3 text-sm text-white/85">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-indigo-300" />
                {h}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-10 text-xs text-white/40">
          © {new Date().getFullYear()} Kontabilisti
        </p>
      </aside>

      <main className="app-canvas flex flex-col px-4 py-8 sm:px-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <div className="mb-8 space-y-2">
            <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {children}
          {footer && <div className="mt-8 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

/** Faqe e thjeshtë me logo dhe një kartë në mes (konfirmime, udhëzime pagese). */
export function CenteredShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-canvas flex min-h-screen flex-col items-center px-4 py-10">
      <div className="mb-10">
        <Logo />
      </div>
      <div className="flex w-full flex-1 items-start justify-center sm:items-center">{children}</div>
    </div>
  );
}
