import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SuccessStatus } from "@/app/signup/success/success-status";

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Faleminderit!</CardTitle>
        </CardHeader>
        <CardContent>
          {email ? (
            <SuccessStatus email={email} />
          ) : (
            <p className="text-sm text-muted-foreground">Sesion pagese i pavlefshëm.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
