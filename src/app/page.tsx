import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckSquare,
  FileText,
  MessageCircle,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarketingHeader } from "@/components/marketing-header";
import { PlanCards } from "@/components/plan-cards";
import { getCurrentUser } from "@/lib/session";

const STEPS = [
  {
    title: "Krijo studion",
    description: "Regjistrohu falas për 14 ditë dhe shto klientët e tu në pak minuta.",
  },
  {
    title: "Fto klientët",
    description: "Secili merr portalin e vet: ngarkon faturat me telefon dhe sheh pagesat.",
  },
  {
    title: "Puno pa ndjekje",
    description: "Kujtesat, kërkesat për dokumente dhe raportet ndodhin vetë.",
  },
];

const FEATURES = [
  {
    icon: Users,
    title: "Portal i dedikuar për klientët",
    description: "Çdo klient ka llogarinë e vet për të ngarkuar dokumente dhe ndjekur pagesat.",
  },
  {
    icon: FileText,
    title: "Dokumente të organizuara",
    description: "Fatura, shpenzime dhe dokumente të tjera, të renditura dhe të kërkueshme.",
  },
  {
    icon: Bell,
    title: "Kërkesa & njoftime",
    description: "Kërko dokumente që mungojnë dhe njofto klientët automatikisht.",
  },
  {
    icon: CheckSquare,
    title: "Afate & detyra",
    description: "Menaxho afatet e deklaratave dhe detyrat e ekipit në një panel të vetëm.",
  },
  {
    icon: MessageCircle,
    title: "Chat i drejtpërdrejtë",
    description: "Komuniko me çdo klient direkt në platformë, pa email të humbur.",
  },
  {
    icon: Receipt,
    title: "Faturim & pagesa",
    description: "Pagesa të përsëritura dhe fatura të printueshme për paketat Professional+.",
  },
  {
    icon: BarChart3,
    title: "Raporte të avancuara",
    description: "Gjendja e klientëve, pagesat mujore dhe eksport CSV kur të duhet.",
  },
  {
    icon: ShieldCheck,
    title: "Stafi, role & audit log",
    description: "Shto anëtarë stafi me role të kufizuara dhe ndiq çdo veprim në studio.",
  },
];

export default async function Home() {
  const user = await getCurrentUser();
  if (user) {
    if (user.role === "OWNER") redirect("/owner");
    redirect(user.role === "ADMIN" ? "/dashboard" : "/portal");
  }

  return (
    <div className="min-h-screen bg-background">
      <MarketingHeader />

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 -top-48 -z-10 flex justify-center" aria-hidden>
          <div className="h-[36rem] w-[72rem] rounded-full bg-[radial-gradient(closest-side,oklch(0.62_0.2_282/0.28),transparent)]" />
        </div>
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.35] [background-image:radial-gradient(oklch(0.55_0.05_276/0.25)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
          aria-hidden
        />
        <div className="mx-auto max-w-4xl px-4 pt-20 pb-14 text-center sm:pt-28">
          <div className="mx-auto mb-6 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            E ndërtuar posaçërisht për studio kontabël në Kosovë
          </div>
          <h1 className="text-4xl font-extrabold text-balance sm:text-6xl">
            Menaxho studion tënde kontabël, <span className="brand-text">pa kaos</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-balance text-muted-foreground">
            Klientë, dokumente, pagesa, afate tatimore dhe komunikim, të gjitha në një vend. Kurse
            orë çdo muaj dhe jepu klientëve një përvojë profesionale.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              render={<Link href="/trial" />}
              nativeButton={false}
              className="brand-gradient h-11 px-6 text-base text-white hover:opacity-90"
            >
              Provo falas 14 ditë
              <ArrowRight className="size-4" />
            </Button>
            <Button size="lg" variant="outline" render={<Link href="#pakot" />} nativeButton={false} className="h-11 px-6 text-base">
              Shiko paketat
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Pa kartë krediti · Anulo kur të duash</p>
        </div>

        {/* Pamje e produktit */}
        <div className="mx-auto max-w-5xl px-4 pb-20">
          <div className="rounded-2xl bg-gradient-to-b from-primary/25 to-transparent p-px shadow-[0_30px_80px_-30px_oklch(0.45_0.2_285/0.45)]">
            <div className="overflow-hidden rounded-2xl bg-background">
              <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-2.5">
                <span className="size-2.5 rounded-full bg-red-400/80" />
                <span className="size-2.5 rounded-full bg-amber-400/80" />
                <span className="size-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-3 rounded-md bg-background px-3 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border">
                  kontabilisti.app/dashboard
                </span>
              </div>
              <div className="grid grid-cols-[150px_1fr] text-left sm:grid-cols-[190px_1fr]">
                <div className="hidden space-y-1 bg-sidebar p-3 text-[12px] text-sidebar-foreground/70 sm:block">
                  {["Paneli", "Klientët", "Detyrat", "Afatet tatimore", "Raportet"].map((item, i) => (
                    <div
                      key={item}
                      className={
                        i === 0
                          ? "rounded-md bg-sidebar-accent px-2.5 py-1.5 font-medium text-white"
                          : "px-2.5 py-1.5"
                      }
                    >
                      {item}
                    </div>
                  ))}
                </div>
                <div className="col-span-2 space-y-3 p-4 sm:col-span-1 sm:p-5">
                  <p className="font-heading text-base font-bold">Mirëmëngjes, Drita</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { l: "Klientë", v: "48", c: "text-indigo-600 bg-indigo-500/10" },
                      { l: "Dokumente të reja", v: "12", c: "text-sky-600 bg-sky-500/10" },
                      { l: "Mungojnë", v: "5", c: "text-amber-600 bg-amber-500/10" },
                      { l: "Të vonuara", v: "2", c: "text-red-600 bg-red-500/10" },
                    ].map((s) => (
                      <div key={s.l} className="rounded-lg p-2.5 ring-1 ring-border">
                        <p className="text-[10px] text-muted-foreground">{s.l}</p>
                        <p className="font-heading text-lg font-bold">{s.v}</p>
                        <div className={`mt-1 h-1 w-8 rounded-full ${s.c}`} />
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {[
                      ["Arbëria Trade", "Faturë · fatura-tetor.pdf", "AI: 1.240,00 €"],
                      ["Kafe Prishtina", "Shpenzim · qiraja.jpg", "AI: 450,00 €"],
                      ["Dardania Construction", "Faturë · materiale.pdf", "AI: 3.980,50 €"],
                      ["Tech Solutions", "Dokument · kontrata.pdf", "Në shqyrtim"],
                    ].map(([name, file, tag]) => (
                      <div key={name} className="flex items-center gap-2.5 rounded-lg p-2.5 ring-1 ring-border">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <FileText className="size-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium">{name}</p>
                          <p className="truncate text-[10px] text-muted-foreground">{file}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-primary/8 px-2 py-0.5 text-[10px] font-medium text-primary">
                          {tag}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Si funksionon */}
      <section className="border-y bg-muted/30 px-4 py-16">
        <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="space-y-2">
              <span className="brand-gradient flex size-9 items-center justify-center rounded-full font-heading text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="font-semibold">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="veqorite" className="mx-auto max-w-6xl px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight">Gjithçka që të duhet, në një platformë</h2>
          <p className="mt-3 text-muted-foreground">
            Nga dokumentet e para të klientit deri te raportet e avancuara.
          </p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <Card key={feature.title} className="transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/20">
              <CardContent className="">
                <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                  <feature.icon className="size-5" />
                </div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pakot" className="border-t bg-muted/30 px-4 py-20">
        <div className="mx-auto max-w-5xl space-y-10">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <h2 className="text-3xl font-semibold tracking-tight">Zgjidh paketën tënde</h2>
            <p className="text-muted-foreground">
              Sipas numrit të klientëve dhe stafit. Ndryshoje ose anuloje kur të duash.
            </p>
          </div>

          <PlanCards />

          <p className="text-center text-sm text-muted-foreground">
            <Link href="/pricing" className="underline hover:text-foreground">
              Shiko krahasimin e plotë të veçorive
            </Link>
          </p>
        </div>
      </section>

      <section className="px-4 py-20">
        <div className="brand-gradient relative mx-auto max-w-5xl overflow-hidden rounded-3xl px-6 py-14 text-center text-white shadow-[0_24px_60px_-24px_oklch(0.45_0.22_285/0.6)]">
          <div className="pointer-events-none absolute -top-20 -right-20 size-72 rounded-full bg-white/10 blur-2xl" aria-hidden />
          <h2 className="relative text-3xl font-bold text-balance">Gati ta provosh në studion tënde?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/80">
            14 ditë falas, me të gjitha veçoritë. Pa kartë krediti.
          </p>
          <Button
            size="lg"
            render={<Link href="/trial" />}
            nativeButton={false}
            className="relative mt-8 h-11 bg-white px-6 text-base text-primary hover:bg-white/90"
          >
            Fillo provën falas
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </section>

      <footer className="border-t px-4 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Kontabilisti. Të gjitha të drejtat e rezervuara.</p>
          <div className="flex items-center gap-4">
            <Link href="/pricing" className="hover:text-foreground">
              Çmimet
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Kyçu
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
