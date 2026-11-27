import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { csvResponse } from "@/lib/csv";

export async function GET() {
  const admin = await requireAdmin();

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } });
  if (firm.plan === "STARTER") {
    return new NextResponse("Raportet e avancuara kërkojnë paketën Professional ose Enterprise.", {
      status: 403,
    });
  }

  const payments = await prisma.payment.findMany({
    where: { client: { firmId: admin.firmId } },
    orderBy: { dueDate: "desc" },
    include: { client: { select: { name: true } } },
  });

  const header = ["Klienti", "Përshkrimi", "Shuma (EUR)", "Afati", "Statusi", "Paguar më"];
  const rows = payments.map((p) => [
    p.client.name,
    p.description,
    Number(p.amount).toFixed(2),
    p.dueDate.toISOString().slice(0, 10),
    p.status,
    p.paidAt ? p.paidAt.toISOString().slice(0, 10) : "",
  ]);

  return csvResponse([header, ...rows], "pagesat.csv");
}
