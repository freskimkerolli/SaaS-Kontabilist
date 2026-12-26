import Link from "next/link";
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
import { AUDIT_ACTION_LABELS } from "@/lib/labels";

export default async function AuditLogPage() {
  const admin = await requireAdmin();

  if (!isFirmOwner(admin)) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold sm:text-[28px]">Audit log</h1>
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Vetëm kontabilisti pronar i studios ka qasje te audit log-u.
          </CardContent>
        </Card>
      </div>
    );
  }

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } });
  if (firm.plan === "STARTER") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold sm:text-[28px]">Audit log</h1>
        <Card>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Audit log-u (regjistri i veprimeve të stafit) kërkon paketën Professional ose
              Enterprise.
            </p>
            <Button size="sm" render={<Link href="/pricing" />} nativeButton={false}>
              Shiko paketat
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const entries = await prisma.auditLog.findMany({
    where: { firmId: admin.firmId },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">Audit log</h1>
        <p className="text-sm text-muted-foreground">
          200 veprimet e fundit të stafit në studio.
        </p>
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kur</TableHead>
                <TableHead>Kush</TableHead>
                <TableHead>Veprimi</TableHead>
                <TableHead>Detajet</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-sm text-muted-foreground">
                    Ende s&apos;ka veprime të regjistruara.
                  </TableCell>
                </TableRow>
              )}
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {entry.createdAt.toLocaleString("sq-AL", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </TableCell>
                  <TableCell className="text-sm">{entry.actorName}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="whitespace-nowrap">
                      {AUDIT_ACTION_LABELS[entry.action] ?? entry.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{entry.summary}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
