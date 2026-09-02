import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLAN_OPTIONS, type Plan } from "@/lib/plans";
import { SignupForm } from "./signup-form";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; canceled?: string }>;
}) {
  const { plan, canceled } = await searchParams;
  const defaultPlan = PLAN_OPTIONS.includes(plan as Plan) ? (plan as string) : PLAN_OPTIONS[0];

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Regjistro studion tënde</CardTitle>
          <CardDescription>
            Paguaj me kartë krediti ose me transfertë bankare — zgjidh më poshtë.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {canceled && (
            <p className="mb-4 text-sm text-amber-600">
              Pagesa u anulua. Provo përsëri kur të jesh gati.
            </p>
          )}
          <SignupForm defaultPlan={defaultPlan} />
        </CardContent>
      </Card>
    </div>
  );
}
