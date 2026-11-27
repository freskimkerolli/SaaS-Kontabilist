import { getAppUrl } from "@/lib/app-url";

// Dërgimi i email-eve përmes Resend (https://resend.com). Pa RESEND_API_KEY, email-i shkruhet
// vetëm në log (dev / para se të konfigurohet), që asnjë veprim i përdoruesit të mos dështojë
// për shkak të email-it.

type SendEmailInput = {
  to: string | string[];
  subject: string;
  /** Paragrafë teksti; secili bëhet <p>. */
  paragraphs: string[];
  /** Buton opsional në fund të email-it. */
  action?: { label: string; url: string };
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHtml({ subject, paragraphs, action }: SendEmailInput) {
  const body = paragraphs
    .map((p) => `<p style="margin:0 0 14px;line-height:1.55">${escapeHtml(p)}</p>`)
    .join("");
  const button = action
    ? `<p style="margin:22px 0"><a href="${escapeHtml(action.url)}" style="background:#111827;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">${escapeHtml(action.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111827">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<div style="background:#fff;border-radius:12px;padding:28px">
<h1 style="font-size:18px;margin:0 0 18px">${escapeHtml(subject)}</h1>
${body}${button}
</div>
<p style="font-size:12px;color:#6b7280;margin:16px 4px">Kontabilisti · <a href="${getAppUrl()}" style="color:#6b7280">${getAppUrl().replace(/^https?:\/\//, "")}</a></p>
</div></body></html>`;
}

function renderText({ paragraphs, action }: SendEmailInput) {
  return [...paragraphs, ...(action ? [`${action.label}: ${action.url}`] : [])].join("\n\n");
}

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(input: SendEmailInput): Promise<boolean> {
  const recipients = (Array.isArray(input.to) ? input.to : [input.to]).filter(Boolean);
  if (recipients.length === 0) return false;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(`[email:dev] → ${recipients.join(", ")} | ${input.subject}\n${renderText(input)}`);
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "Kontabilisti <onboarding@resend.dev>",
        to: recipients,
        subject: input.subject,
        html: renderHtml(input),
        text: renderText(input),
      }),
    });
    if (!res.ok) {
      console.error(`[email] Resend ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] dështoi dërgimi", err);
    return false;
  }
}
