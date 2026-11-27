import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Ke harruar fjalëkalimin?</CardTitle>
          <CardDescription>
            Shkruaj email-in e llogarisë dhe do të të dërgojmë një link për të vendosur fjalëkalim të ri.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ForgotPasswordForm />
        </CardContent>
        <div className="pb-6 text-center text-sm text-muted-foreground">
          <Link href="/login" className="underline hover:text-foreground">
            Kthehu te kyçja
          </Link>
        </div>
      </Card>
    </div>
  );
}
