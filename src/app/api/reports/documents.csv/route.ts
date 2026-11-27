import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { csvResponse } from "@/lib/csv";
import { DOCUMENT_TYPE_LABELS } from "@/lib/labels";

// Libri i blerjeve/shitjeve për një muaj: faturat dhe shpenzimet e të gjithë klientëve, me të dhënat
// që i ka lexuar AI. Gati për t'u importuar në Excel ose në programin e kontabilitetit.
// ?month=YYYY-MM (parazgjedhje: muaji i kaluar), ?clientId=... (opsionale).

function monthRange(month: string | null) {
  const now = new Date();
  const fallback = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const match = month?.match(/^(\d{4})-(\d{2})$/);
  const start = match ? new Date(Number(match[1]), Number(match[2]) - 1, 1) : fallback;
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  const label = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`;
  return { start, end, label };
}

const amount = (v: unknown) => (v == null ? "" : Number(v).toFixed(2));
const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();

  const firm = await prisma.firm.findUniqueOrThrow({ where: { id: admin.firmId }, select: { plan: true } });
  if (firm.plan === "STARTER") {
    return new NextResponse("Eksporti kërkon paketën Professional ose Enterprise.", { status: 403 });
  }

  const { start, end, label } = monthRange(req.nextUrl.searchParams.get("month"));
  const clientId = req.nextUrl.searchParams.get("clientId");

  // Dokumenti i takon muajit sipas datës së faturës (kur AI e ka lexuar), përndryshe sipas ngarkimit.
  const documents = await prisma.document.findMany({
    where: {
      type: { in: ["INVOICE", "EXPENSE"] },
      client: { firmId: admin.firmId, ...(clientId ? { id: clientId } : {}) },
      OR: [
        { aiDate: { gte: start, lt: end } },
        { aiDate: null, uploadedAt: { gte: start, lt: end } },
      ],
    },
    orderBy: [{ client: { name: "asc" } }, { aiDate: "asc" }, { uploadedAt: "asc" }],
    include: { client: { select: { name: true, companyNumber: true } } },
  });

  const header = [
    "Klienti",
    "NUI i klientit",
    "Lloji",
    "Data e faturës",
    "Nr. i faturës",
    "Furnitori",
    "NUI i furnitorit",
    "Kategoria",
    "Pa TVSH",
    "TVSH",
    "Totali",
    "Monedha",
    "Statusi",
    "Skedari",
    "Ngarkuar më",
  ];

  const rows = documents.map((d) => [
    d.client.name,
    d.client.companyNumber ?? "",
    DOCUMENT_TYPE_LABELS[d.type],
    isoDate(d.aiDate),
    d.aiInvoiceNumber ?? "",
    d.aiVendor ?? "",
    d.aiVendorNumber ?? "",
    d.aiCategory ?? "",
    amount(d.aiNetAmount),
    amount(d.aiVatAmount),
    amount(d.aiTotalAmount),
    d.aiCurrency ?? "",
    d.status === "REVIEWED" ? "E shqyrtuar" : "E re",
    d.fileName,
    isoDate(d.uploadedAt),
  ]);

  return csvResponse([header, ...rows], `faturat-${label}.csv`);
}
