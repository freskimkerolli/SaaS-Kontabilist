import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Ke harruar fjalëkalimin?"
      description="Shkruaj email-in e llogarisë dhe do të të dërgojmë një link për të vendosur fjalëkalim të ri."
      footer={
        <Link href="/login" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
          <ArrowLeft className="size-3.5" />
          Kthehu te kyçja
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
