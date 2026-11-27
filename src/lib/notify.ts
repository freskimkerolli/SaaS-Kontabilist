import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/app-url";
import { PLAN_LABELS, type Plan } from "@/lib/plans";

// Të gjitha email-et automatike të aplikacionit. Asnjëri s'e bllokon veprimin që e shkakton —
// nëse dërgimi dështon, regjistrohet në log dhe veprimi vazhdon.

async function clientLoginEmails(clientId: string) {
  const users = await prisma.user.findMany({
    where: { clientId, role: "CLIENT", active: true },
    select: { email: true },
  });
  return users.map((u) => u.email);
}

export async function emailMissingDocumentsRequested(params: {
  clientId: string;
  firmName: string;
  titles: string[];
  dueDate?: Date | null;
}) {
  const to = await clientLoginEmails(params.clientId);
  await sendEmail({
    to,
    subject: `${params.firmName} të kërkon ${params.titles.length === 1 ? "një dokument" : `${params.titles.length} dokumente`}`,
    paragraphs: [
      "Kontabilisti yt ka nevojë për dokumentet e mëposhtme:",
      ...params.titles.map((t) => `• ${t}`),
      ...(params.dueDate ? [`Afati: ${params.dueDate.toLocaleDateString("sq-AL")}.`] : []),
      "Mund t'i ngarkosh direkt nga portali — mjafton një foto me telefon.",
    ],
    action: { label: "Hap portalin", url: `${getAppUrl()}/portal` },
  });
}

export async function emailClientWelcome(params: { email: string; clientName: string; firmName: string }) {
  await sendEmail({
    to: params.email,
    subject: `${params.firmName} të ka hapur portalin e dokumenteve`,
    paragraphs: [
      `Përshëndetje ${params.clientName},`,
      `${params.firmName} përdor Kontabilistin për të marrë faturat, shpenzimet dhe dokumentet e tua. Nga portali mund t'i ngarkosh (edhe me foto nga telefoni), të shohësh pagesat dhe t'i shkruash kontabilistit.`,
      `Email-i yt i kyçjes është ${params.email}. Fjalëkalimin ta jep kontabilisti — ose përdor "Ke harruar fjalëkalimin?" për të vendosur një të ri.`,
    ],
    action: { label: "Kyçu në portal", url: `${getAppUrl()}/login` },
  });
}

export async function emailFirmWelcome(params: {
  email: string;
  adminName: string;
  firmName: string;
  plan: Plan;
  trialEndsAt?: Date | null;
}) {
  await sendEmail({
    to: params.email,
    subject: `Mirë se erdhe në Kontabilisti, ${params.firmName}!`,
    paragraphs: [
      `Përshëndetje ${params.adminName},`,
      params.trialEndsAt
        ? `Llogaria e studios "${params.firmName}" është gati. Ke ${PLAN_LABELS[params.plan]} falas deri më ${params.trialEndsAt.toLocaleDateString("sq-AL")}.`
        : `Llogaria e studios "${params.firmName}" është gati (paketa ${PLAN_LABELS[params.plan]}).`,
      "Tre hapat e parë: 1) shto klientët, 2) kërkoju dokumentet që mungojnë, 3) shiko afatet tatimore te 'Afatet'.",
      "Për siguri, aktivizo verifikimin me dy hapa te 'Llogaria ime' (kliko emrin tënd lart djathtas).",
    ],
    action: { label: "Hap panelin", url: `${getAppUrl()}/login` },
  });
}

export async function emailFirmActivated(firmId: string) {
  const firm = await prisma.firm.findUnique({
    where: { id: firmId },
    select: { name: true, users: { where: { role: "ADMIN", active: true }, select: { email: true } } },
  });
  if (!firm) return;
  await sendEmail({
    to: firm.users.map((u) => u.email),
    subject: `Llogaria e "${firm.name}" u aktivizua`,
    paragraphs: ["Pagesa u konfirmua dhe llogaria jote është aktive. Mund të kyçesh tani."],
    action: { label: "Kyçu", url: `${getAppUrl()}/login` },
  });
}

export async function emailBankTransferInstructions(params: {
  email: string;
  firmName: string;
  firmId: string;
}) {
  await sendEmail({
    to: params.email,
    subject: `Udhëzimet e pagesës për "${params.firmName}"`,
    paragraphs: [
      "Faleminderit që zgjodhe Kontabilistin! Llogaria jote u krijua dhe aktivizohet sapo të konfirmojmë transfertën bankare.",
      `Përfshi referencën ${params.firmId} në përshkrimin e pagesës. Detajet e plota të bankës i gjen te linku më poshtë.`,
    ],
    action: {
      label: "Shiko detajet e pagesës",
      url: `${getAppUrl()}/signup/bank-transfer?firm=${params.firmId}`,
    },
  });
}

/** Email-et e owner-it — p.sh. kur dikush regjistrohet dhe pret konfirmim. */
export async function emailPlatformOwners(subject: string, paragraphs: string[]) {
  const owners = await prisma.owner.findMany({ select: { email: true } });
  await sendEmail({
    to: owners.map((o) => o.email),
    subject,
    paragraphs,
    action: { label: "Hap panelin e platformës", url: `${getAppUrl()}/owner` },
  });
}
