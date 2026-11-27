import Link from "next/link";
import { redirect } from "next/navigation";
import {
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
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center blur-3xl"
          aria-hidden
        >
          <div className="h-96 w-[60rem] bg-gradient-to-tr from-indigo-500/30 via-violet-500/20 to-transparent" />
        </div>
        <div className="mx-auto max-w-4xl px-4 py-24 text-center sm:py-32">
          <div className="mx-auto mb-6 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-indigo-500" />
            E ndërtuar posaçërisht për studio kontabël
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Menaxho studion tënde kontabël,{" "}
            <span className="bg-gradient-to-r from-indigo-500 to-violet-600 bg-clip-text text-transparent">
              pa kaos
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground text-balance">
            Klientë, dokumente, pagesa, detyra dhe komunikim — të gjitha në një vend. Kurse kohë
            çdo muaj dhe jepu klientëve tuaj një përvojë profesionale.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              render={<Link href="/trial" />}
              nativeButton={false}
              className="bg-gradient-to-r from-indigo-500 to-violet-600 px-6 text-white hover:opacity-90"
            >
              Provo falas 14 ditë
            </Button>
            <Button size="lg" variant="outline" render={<Link href="#pakot" />} nativeButton={false} className="px-6">
              Shiko paketat
            </Button>
            <Button size="lg" variant="outline" render={<Link href="/login" />} nativeButton={false} className="px-6">
              Kyçu
            </Button>
          </div>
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
            <Card key={feature.title} className="transition-shadow hover:shadow-md">
              <CardContent className="pt-6">
                <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/10 to-violet-600/10 text-indigo-600">
                  <feature.icon className="size-5" />
                </div>
                <h3 className="font-medium">{feature.title}</h3>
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

      <footer className="border-t px-4 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Kontabilist. Të gjitha të drejtat e rezervuara.</p>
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
