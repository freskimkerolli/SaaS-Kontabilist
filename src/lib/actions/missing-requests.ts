"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { assertClientInFirm, assertMissingRequestInFirm } from "@/lib/tenant";
import { logAudit } from "@/lib/audit";
import { emailMissingDocumentsRequested } from "@/lib/notify";

export type ActionState = { error: string | null };

const createSchema = z.object({
  clientId: z.string().min(1),
  titles: z.string().min(2, "Shto të paktën një dokument"),
  description: z.string().optional(),
  dueDate: z.string().optional(),
});

export async function createMissingRequest(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const admin = await requireAdmin();

  const parsed = createSchema.safeParse({
    clientId: formData.get("clientId"),
    titles: formData.get("titles"),
    description: formData.get("description") || undefined,
    dueDate: formData.get("dueDate") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" };
  }

  const client = await assertClientInFirm(parsed.data.clientId, admin.firmId);

  const titles = parsed.data.titles
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);

  if (titles.length === 0) {
    return { error: "Shto të paktën një dokument (një rresht për secilin)." };
  }

  await prisma.missingDocumentRequest.createMany({
    data: titles.map((title) => ({
      clientId: parsed.data.clientId,
      title,
      description: parsed.data.description || null,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
      requestedById: admin.id,
    })),
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "MISSING_REQUEST_CREATED",
    entityType: "MissingDocumentRequest",
    summary: `U kërkuan ${titles.length} dokument(e) nga ${client.name}: ${titles.join(", ")}.`,
  });

  const firm = await prisma.firm.findUniqueOrThrow({
    where: { id: admin.firmId },
    select: { name: true, plan: true },
  });
  if (firm.plan !== "STARTER") {
    await emailMissingDocumentsRequested({
      clientId: client.id,
      firmName: firm.name,
      titles,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${parsed.data.clientId}`);
  revalidatePath("/portal");
  return { error: null };
}

export async function resolveMissingRequest(requestId: string) {
  const admin = await requireAdmin();
  await assertMissingRequestInFirm(requestId, admin.firmId);

  const request = await prisma.missingDocumentRequest.update({
    where: { id: requestId },
    data: { resolvedAt: new Date() },
  });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "MISSING_REQUEST_RESOLVED",
    entityType: "MissingDocumentRequest",
    entityId: requestId,
    summary: `Kërkesa "${request.title}" u shënua e zgjidhur.`,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${request.clientId}`);
  revalidatePath("/portal");
}

export async function deleteMissingRequest(requestId: string) {
  const admin = await requireAdmin();
  await assertMissingRequestInFirm(requestId, admin.firmId);

  const request = await prisma.missingDocumentRequest.delete({ where: { id: requestId } });

  await logAudit({
    firmId: admin.firmId,
    actor: admin,
    action: "MISSING_REQUEST_DELETED",
    entityType: "MissingDocumentRequest",
    entityId: requestId,
    summary: `Kërkesa "${request.title}" u fshi.`,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${request.clientId}`);
  revalidatePath("/portal");
}
