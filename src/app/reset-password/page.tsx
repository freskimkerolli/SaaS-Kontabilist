import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "./reset-password-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <AuthShell
      title="Vendos fjalëkalim të ri"
      description={token ? "Zgjidh një fjalëkalim që nuk e përdor diku tjetër." : undefined}
    >
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Linku është i pavlefshëm.{" "}
          <Link href="/forgot-password" className="font-medium text-primary hover:underline">
            Kërko një link të ri
          </Link>
        </p>
      )}
    </AuthShell>
  );
}
