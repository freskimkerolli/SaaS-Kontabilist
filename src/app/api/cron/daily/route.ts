import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/app-url";
import { daysUntil, getTaxDeadlines } from "@/lib/tax-deadlines";
import { emailPlatformOwners } from "@/lib/notify";

// Ekzekutohet një herë në ditë nga Vercel Cron (shih vercel.json). Vercel dërgon
// `Authorization: Bearer $CRON_SECRET`; pa të, endpoint-i refuzon thirrjen.

const DAY_MS = 86_400_000;
const PAYMENT_REMINDER_EVERY_DAYS = 7;
const DEADLINE_REMINDER_DAYS = [7, 1];

/** Kthen true vetëm herën e parë për këtë (firmë, çelës) — kështu s'dërgohet kujtesa dy herë. */
async function claimReminder(firmId: string, key: string) {
  try {
    await prisma.reminderLog.create({ data: { firmId, key } });
    return true;
  } catch {
    return false; // shkelje e unique — është dërguar tashmë
  }
}

async function remindOverduePayments(now: Date) {
  const payments = await prisma.payment.findMany({
    where: {
      paidAt: null,
      dueDate: { lt: now },
      OR: [
        { reminderSentAt: null },
        { reminderSentAt: { lt: new Date(now.getTime() - PAYMENT_REMINDER_EVERY_DAYS * DAY_MS) } },
      ],
      // Email-et automatike për klientët janë pjesë e paketave Professional dhe Enterprise.
      client: { active: true, firm: { active: true, plan: { not: "STARTER" } } },
    },
    include: {
      client: {
        select: {
          name: true,
          firm: { select: { name: true } },
          users: { where: { role: "CLIENT", active: true }, select: { email: true } },
        },
      },
    },
    take: 500,
  });

  let sent = 0;
  for (const p of payments) {
    const to = p.client.users.map((u) => u.email);
    if (to.length === 0) continue;
    await sendEmail({
      to,
      subject: `Kujtesë pagese: ${p.description}`,
      paragraphs: [
        `Përshëndetje ${p.client.name},`,
        `Pagesa "${p.description}" prej ${Number(p.amount).toFixed(2)} € për ${p.client.firm.name} ka pasur afat më ${p.dueDate.toLocaleDateString("sq-AL")} dhe ende nuk figuron e paguar.`,
        "Nëse e ke paguar tashmë, injoroje këtë mesazh.",
      ],
      action: { label: "Shiko pagesat", url: `${getAppUrl()}/portal` },
    });
    await prisma.payment.update({ where: { id: p.id }, data: { reminderSentAt: now } });
    sent++;
  }
  return sent;
}

async function remindTaxDeadlines(now: Date) {
  const horizon = new Date(now.getTime() + 8 * DAY_MS);
  const due = getTaxDeadlines(now, horizon).filter((d) =>
    DEADLINE_REMINDER_DAYS.includes(daysUntil(d.dueDate, now))
  );
  if (due.length === 0) return 0;

  const firms = await prisma.firm.findMany({
    where: { active: true, plan: { not: "STARTER" } },
    select: {
      id: true,
      users: { where: { role: "ADMIN", active: true }, select: { email: true } },
    },
  });

  let sent = 0;
  for (const deadline of due) {
    const days = daysUntil(deadline.dueDate, now);
    for (const firm of firms) {
      if (firm.users.length === 0) continue;
      if (!(await claimReminder(firm.id, `${deadline.key}:${days}d`))) continue;
      await sendEmail({
        to: firm.users.map((u) => u.email),
        subject: `${days === 1 ? "Nesër" : `Pas ${days} ditësh`}: ${deadline.title}`,
        paragraphs: [
          `${deadline.description}`,
          `Afati: ${deadline.dueDate.toLocaleDateString("sq-AL", { weekday: "long", day: "numeric", month: "long" })}.`,
          "Kontrollo që të kesh marrë të gjitha faturat e klientëve — mund t'u kërkosh dokumentet që mungojnë me një klik.",
        ],
        action: { label: "Hap panelin", url: `${getAppUrl()}/dashboard/deadlines` },
      });
      sent++;
    }
  }
  return sent;
}

async function handleTrials(now: Date) {
  const trials = await prisma.firm.findMany({
    where: { subscriptionStatus: "trialing", trialEndsAt: { not: null } },
    select: {
      id: true,
      name: true,
      trialEndsAt: true,
      users: { where: { role: "ADMIN", active: true }, select: { email: true } },
    },
  });

  let expired = 0;
  for (const firm of trials) {
    const to = firm.users.map((u) => u.email);
    const ends = firm.trialEndsAt!;

    if (ends < now) {
      await prisma.firm.update({
        where: { id: firm.id },
        data: { active: false, subscriptionStatus: "trial_expired" },
      });
      expired++;
      if (await claimReminder(firm.id, "trial:expired")) {
        await sendEmail({
          to,
          subject: "Periudha provuese ka përfunduar",
          paragraphs: [
            `Prova falas e "${firm.name}" përfundoi. Të dhënat e tua janë të ruajtura — zgjidh një paketë për të vazhduar aty ku e le.`,
          ],
          action: { label: "Zgjidh paketën", url: `${getAppUrl()}/pricing` },
        });
        await emailPlatformOwners(`Prova përfundoi: ${firm.name}`, [
          `Studioja "${firm.name}" e përfundoi provën falas. Mund ta kontaktosh për ta kthyer në klient.`,
        ]);
      }
    } else if (daysUntil(ends, now) <= 3 && (await claimReminder(firm.id, "trial:3d"))) {
      await sendEmail({
        to,
        subject: `Prova falas përfundon pas ${daysUntil(ends, now)} ditësh`,
        paragraphs: [
          `Prova e "${firm.name}" përfundon më ${ends.toLocaleDateString("sq-AL")}. Zgjidh një paketë që klientët e tu të mos e humbin aksesin në portal.`,
        ],
        action: { label: "Zgjidh paketën", url: `${getAppUrl()}/pricing` },
      });
    }
  }
  return expired;
}

async function cleanup(now: Date) {
  await Promise.all([
    prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - DAY_MS) } } }),
    prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.impersonationToken.deleteMany({ where: { expiresAt: { lt: now } } }),
  ]);
}

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const now = new Date();
  const [paymentReminders, deadlineReminders, trialsExpired] = await Promise.all([
    remindOverduePayments(now),
    remindTaxDeadlines(now),
    handleTrials(now),
  ]);
  await cleanup(now);

  return NextResponse.json({ ok: true, paymentReminders, deadlineReminders, trialsExpired });
}
