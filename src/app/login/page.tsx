import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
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
    <AuthShell
      title={trial ? "Llogaria provuese u krijua" : "Mirë se u ktheve"}
      description={
        trial
          ? "Kyçu me email-in dhe fjalëkalimin që zgjodhe."
          : "Kyçu për të vazhduar te studioja ose portali yt."
      }
      footer={
        <>
          Je kontabilist dhe s&apos;ke llogari?{" "}
          <Link href="/trial" className="font-medium text-primary hover:underline">
            Provo falas 14 ditë
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
