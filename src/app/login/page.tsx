import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ trial?: string }>;
}) {
  const { trial } = await searchParams;
  const user = await getCurrentUser();
  if (user) {
    if (user.role === "OWNER") redirect("/owner");
    redirect(user.role === "ADMIN" ? "/dashboard" : "/portal");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Kontabilisti</CardTitle>
          <CardDescription>
            {trial
              ? "Llogaria provuese u krijua! Kyçu me email-in dhe fjalëkalimin që zgjodhe."
              : "Kyçu në portalin tënd"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
        <div className="pb-6 text-center text-sm text-muted-foreground">
          Je kontabilist i ri?{" "}
          <Link href="/pricing" className="underline hover:text-foreground">
            Shiko paketat
          </Link>
        </div>
      </Card>
    </div>
  );
}
