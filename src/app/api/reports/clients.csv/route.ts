import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function GET() {
  const admin = await requireAdmin();

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } });
  if (firm.plan === "STARTER") {
    return new NextResponse("Raportet e avancuara kërkojnë paketën Professional ose Enterprise.", {
      status: 403,
    });
  }

  const clients = await prisma.client.findMany({
    where: { firmId: admin.firmId },
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: {
          documents: { where: { status: "NEW" } },
          missingRequests: { where: { resolvedAt: null } },
        },
      },
    },
  });

  const header = [
    "Emri",
    "NIPT",
    "Personi i kontaktit",
    "Email",
    "Telefoni",
    "Statusi",
    "Dokumente të reja",
    "Dokumente që mungojnë",
  ];
  const rows = clients.map((c) => [
    c.name,
    c.companyNumber ?? "",
    c.contactPerson ?? "",
    c.email ?? "",
    c.phone ?? "",
    c.active ? "Aktiv" : "Joaktiv",
    String(c._count.documents),
    String(c._count.missingRequests),
  ]);

  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="klientet.csv"`,
    },
  });
}
