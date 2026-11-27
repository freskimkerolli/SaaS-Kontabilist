import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { readStoredFile } from "@/lib/storage";

// Lexon automatikisht faturat dhe shpenzimet e ngarkuara: furnitori, NUI/NIPT, numri i faturës,
// data, shumat (pa TVSH, TVSH, totali) dhe kategoria kontabël. Kontabilisti i sheh si sugjerime
// te dokumenti dhe i eksporton në CSV/Excel. Pa ANTHROPIC_API_KEY kjo pjesë thjesht anashkalohet.

export const EXPENSE_CATEGORIES = [
  "Mallra për rishitje",
  "Lëndë e parë",
  "Qira",
  "Shërbime komunale (rrymë, ujë, ngrohje)",
  "Telekomunikim dhe internet",
  "Karburant dhe transport",
  "Mirëmbajtje dhe riparime",
  "Shërbime profesionale",
  "Pajisje dhe asete",
  "Material zyre",
  "Ushqim dhe pije / përfaqësim",
  "Sigurime",
  "Taksa dhe tarifa",
  "Shitje (faturë dalëse)",
  "Tjetër",
] as const;

const ExtractionSchema = z.object({
  is_invoice: z.boolean().describe("A është dokumenti faturë, kupon fiskal ose dëftesë pagese?"),
  vendor_name: z.string().nullable().describe("Emri i lëshuesit të faturës (furnitorit)"),
  vendor_number: z.string().nullable().describe("NUI / NIPT / numri fiskal i lëshuesit"),
  invoice_number: z.string().nullable(),
  invoice_date: z.string().nullable().describe("Data e faturës në formatin YYYY-MM-DD"),
  net_amount: z.number().nullable().describe("Shuma pa TVSH"),
  vat_amount: z.number().nullable().describe("Shuma e TVSH-së"),
  total_amount: z.number().nullable().describe("Totali për pagesë me TVSH"),
  currency: z.string().nullable().describe("Kodi ISO i monedhës, p.sh. EUR"),
  category: z.enum(EXPENSE_CATEGORIES),
  summary: z.string().describe("Përshkrim i shkurtër në shqip, maksimumi 15 fjalë"),
});

const SYSTEM_PROMPT = `Je asistent kontabiliteti për studio kontabël në Kosovë. Nxjerr të dhënat nga fatura, kuponi fiskal ose dokumenti i dhënë.
- Përdor vetëm atë që shkruhet në dokument; kur një fushë mungon ose s'lexohet, kthe null — mos hamendëso.
- Shumat si numra (pa simbol monedhe, me pikë dhjetore). Data në formatin YYYY-MM-DD.
- Në Kosovë TVSH-ja standarde është 18% dhe e reduktuara 8%; nëse dokumenti tregon vetëm totalin dhe normën, mund ta llogarisësh TVSH-në.
- Zgjidh kategorinë që i përshtatet më mirë shpenzimit; për fatura shitjeje të vetë klientit përdor "Shitje (faturë dalëse)".`;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

export function isAiExtractionEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function canExtract(mimeType: string) {
  return mimeType === "application/pdf" || (IMAGE_TYPES as readonly string[]).includes(mimeType);
}

function toDecimal(value: number | null) {
  return value === null || !Number.isFinite(value) ? null : Math.round(value * 100) / 100;
}

function toDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Lexon dokumentin dhe ruan rezultatin te Document.ai*. Nuk hedh gabime — i regjistron në aiStatus. */
export async function extractDocumentData(documentId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: { client: { select: { firm: { select: { plan: true } } } } },
  });
  if (!document) return;

  // Leximi me AI është pjesë e paketave Professional dhe Enterprise.
  if (!isAiExtractionEnabled() || !canExtract(document.mimeType) || document.client.firm.plan === "STARTER") {
    await prisma.document.update({ where: { id: documentId }, data: { aiStatus: "skipped" } });
    return;
  }

  try {
    const data = (await readStoredFile(document.fileUrl)).toString("base64");
    const fileBlock: Anthropic.Beta.BetaContentBlockParam =
      document.mimeType === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
        : { type: "image", source: { type: "base64", media_type: document.mimeType as ImageType, data } };

    const client = new Anthropic();
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      // Nëse modeli e refuzon kërkesën, API-ja e rikalon automatikisht te modeli rezervë.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(ExtractionSchema) },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [fileBlock, { type: "text", text: "Nxirr të dhënat e kësaj fature." }],
        },
      ],
    });

    const result = response.parsed_output;
    if (response.stop_reason === "refusal" || !result) {
      await prisma.document.update({ where: { id: documentId }, data: { aiStatus: "failed" } });
      return;
    }

    if (!result.is_invoice) {
      await prisma.document.update({
        where: { id: documentId },
        data: { aiStatus: "done", aiSummary: result.summary, aiCategory: null },
      });
      return;
    }

    await prisma.document.update({
      where: { id: documentId },
      data: {
        aiStatus: "done",
        aiVendor: result.vendor_name,
        aiVendorNumber: result.vendor_number,
        aiInvoiceNumber: result.invoice_number,
        aiDate: toDate(result.invoice_date),
        aiNetAmount: toDecimal(result.net_amount),
        aiVatAmount: toDecimal(result.vat_amount),
        aiTotalAmount: toDecimal(result.total_amount),
        aiCurrency: result.currency,
        aiCategory: result.category,
        aiSummary: result.summary,
      },
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      console.warn(`[ai-extract] rate limit për dokumentin ${documentId}`);
    } else if (err instanceof Anthropic.APIError) {
      console.error(`[ai-extract] API ${err.status} për dokumentin ${documentId}:`, err.message);
    } else {
      console.error(`[ai-extract] dështoi për dokumentin ${documentId}`, err);
    }
    await prisma.document.update({ where: { id: documentId }, data: { aiStatus: "failed" } });
  }
}
