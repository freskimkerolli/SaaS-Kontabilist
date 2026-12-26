import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isFirmOwner } from "@/lib/session";
import { NewStaffForm } from "./staff-form";

export default async function NewStaffPage() {
  const admin = await requireAdmin();

  if (!isFirmOwner(admin)) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-bold sm:text-[28px]">Anëtar i ri stafi</h1>
        <Card>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Vetëm kontabilisti pronar i studios mund të shtojë anëtarë të rinj stafi.</p>
            <Button size="sm" render={<Link href="/dashboard/staff" />} nativeButton={false}>
              Kthehu te Stafi
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } });
  const allowRestrictedRole = firm.plan !== "STARTER";

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-bold sm:text-[28px]">Anëtar i ri stafi</h1>
      <Card>
        <CardHeader>
          <CardTitle>Kredencialet e kyçjes</CardTitle>
        </CardHeader>
        <CardContent>
          <NewStaffForm allowRestrictedRole={allowRestrictedRole} />
        </CardContent>
      </Card>
    </div>
  );
}
