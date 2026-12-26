import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { PasswordForm } from "./password/password-form";
import { TwoFactorCard } from "./two-factor-card";

const HOME_PATH = { OWNER: "/owner", ADMIN: "/dashboard", CLIENT: "/portal" } as const;

export default async function AccountPage() {
  const user = await requireUser();
  const account =
    user.role === "OWNER"
      ? await prisma.owner.findUnique({ where: { id: user.id }, select: { totpEnabled: true } })
      : await prisma.user.findUnique({ where: { id: user.id }, select: { totpEnabled: true } });

  return (
    <div className="app-canvas min-h-screen px-4 py-10">
      <div className="mx-auto max-w-lg space-y-4">
        <Link
          href={HOME_PATH[user.role]}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Kthehu
        </Link>
        <div>
          <h1 className="text-2xl font-bold sm:text-[28px]">Llogaria ime</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Verifikimi me dy hapa (2FA)</CardTitle>
            <CardDescription>Rekomandohet fort për pronarin dhe kontabilistët.</CardDescription>
          </CardHeader>
          <CardContent>
            <TwoFactorCard enabled={Boolean(account?.totpEnabled)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ndrysho fjalëkalimin</CardTitle>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
