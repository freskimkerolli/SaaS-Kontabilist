import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isFirmOwner } from "@/lib/session";
import { toggleStaffActive } from "@/lib/actions/staff";

export default async function StaffPage() {
  const admin = await requireAdmin();
  const owner = isFirmOwner(admin);

  if (!owner) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold sm:text-[28px]">Stafi</h1>
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Vetëm kontabilisti pronar i studios ka qasje te menaxhimi i stafit.
          </CardContent>
        </Card>
      </div>
    );
  }

  const [firm, members] = await Promise.all([
    prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId } }),
    prisma.user.findMany({
      where: { firmId: admin.firmId, role: "ADMIN" },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const activeCount = members.filter((m) => m.active).length;
  const atLimit = activeCount >= firm.staffLimit;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-[28px]">Stafi ({activeCount})</h1>
          <p className="text-sm text-muted-foreground">
            {activeCount} / {firm.staffLimit} sipas paketës {firm.plan}
          </p>
        </div>
        {atLimit ? (
          <Badge variant="destructive">Limiti i stafit u arrit</Badge>
        ) : (
          <Button render={<Link href="/dashboard/staff/new" />} nativeButton={false}>
            <Plus className="size-4" />
            Anëtar i ri
          </Button>
        )}
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Emri</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roli</TableHead>
                <TableHead>Statusi</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => {
                const isLastActiveAdmin = member.active && activeCount <= 1;
                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      {member.name}
                      {member.id === admin.id && (
                        <span className="ml-2 text-xs text-muted-foreground">(ti)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{member.email}</TableCell>
                    <TableCell>
                      {member.staffRole === "OWNER" ? (
                        <Badge variant="secondary">Pronar</Badge>
                      ) : (
                        <Badge variant="outline">Anëtar i kufizuar</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {member.active ? (
                        <Badge variant="secondary">Aktiv</Badge>
                      ) : (
                        <Badge variant="outline">Joaktiv</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <form
                        action={async () => {
                          "use server";
                          await toggleStaffActive(member.id, !member.active);
                        }}
                      >
                        <Button
                          type="submit"
                          size="sm"
                          variant="outline"
                          disabled={isLastActiveAdmin}
                          title={
                            isLastActiveAdmin
                              ? "S'mund të çaktivizosh kontabilistin e fundit aktiv"
                              : undefined
                          }
                        >
                          {member.active ? "Çaktivizo" : "Aktivizo"}
                        </Button>
                      </form>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
