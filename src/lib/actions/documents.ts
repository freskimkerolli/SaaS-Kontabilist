"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { extractDocumentData, isAiExtractionEnabled, canExtract } from "@/lib/ai-extract";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/session";
import { saveUploadedFile, deleteStoredFile } from "@/lib/storage";
import { assertClientInFirm, assertDocumentInFirm } from "@/lib/tenant";
import { DOCUMENT_TYPE_LABELS } from "@/lib/labels";
import { logAudit } from "@/lib/audit";

export type ActionState = { error: string | null };

const uploadSchema = z.object({
  type: z.enum(["INVOICE", "EXPENSE", "DOCUMENT"]),
  clientId: z.string().min(1),
  note: z.string().optional(),
  missingRequestId: z.string().optional(),
});

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export async function uploadDocument(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Zgjidh një skedar për ngarkim." };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { error: "Skedari është shumë i madh (maksimumi 20MB)." };
  }

  const requestedClientId =
    user.role === "CLIENT" ? user.clientId : (formData.get("clientId") as string | null);

  const parsed = uploadSchema.safeParse({
    type: formData.get("type"),
    clientId: requestedClientId,
    note: formData.get("note") || undefined,
    missingRequestId: formData.get("missingRequestId") || undefined,
  });

  if (!parsed.success) {
    return { error: "Të dhëna të pavlefshme për ngarkim." };
  }

  if (user.role === "CLIENT" && parsed.data.clientId !== user.clientId) {
    return { error: "Nuk ke akses për këtë klient." };
  }

  const client =
    user.role === "ADMIN"
      ? await assertClientInFirm(parsed.data.clientId, user.firmId!).catch(() => null)
      : await prisma.client.findUnique({ where: { id: parsed.data.clientId } });

  if (!client) {
    return { error: "Klienti nuk u gjet." };
  }

  const saved = await saveUploadedFile(parsed.data.clientId, file);

  const document = await prisma.document.create({
    data: {
      clientId: parsed.data.clientId,
      type: parsed.data.type,
      fileName: saved.fileName,
      fileUrl: saved.key,
      fileSize: saved.fileSize,
      mimeType: saved.mimeType,
      note: parsed.data.note || null,
      uploadedById: user.id,
    },
  });

  // Fatura dhe shpenzimet lexohen me AI pasi përgjigjja i është kthyer përdoruesit.
  if (parsed.data.type !== "DOCUMENT" && isAiExtractionEnabled() && canExtract(saved.mimeType)) {
    after(() => extractDocumentData(document.id));
  }

  if (parsed.data.missingRequestId) {
    const request = await prisma.missingDocumentRequest.findUnique({
      where: { id: parsed.data.missingRequestId },
    });
    if (request && request.clientId === parsed.data.clientId) {
      await prisma.missingDocumentRequest.update({
        where: { id: parsed.data.missingRequestId },
        data: { resolvedAt: new Date(), resolvedDocumentId: document.id },
      });
    }
  }

  if (user.role === "CLIENT") {
    await prisma.notification.create({
      data: {
        firmId: client.firmId,
        clientId: client.id,
        message: `${client.name} ngarkoi një ${DOCUMENT_TYPE_LABELS[parsed.data.type].toLowerCase()} të re.`,
      },
    });
  }

  revalidatePath("/portal");
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${parsed.data.clientId}`);
  return { error: null };
}

export async function reviewDocument(documentId: string, status: "NEW" | "REVIEWED") {
  const admin = await requireAdmin();
  await assertDocumentInFirm(documentId, admin.firmId);

  const document = await prisma.document.update({
    where: { id: documentId },
    data: { status, reviewedAt: status === "REVIEWED" ? new Date() : null },
  });

  if (status === "REVIEWED") {
    await logAudit({
      firmId: admin.firmId,
      actor: admin,
      action: "DOCUMENT_REVIEWED",
      entityType: "Document",
      entityId: documentId,
      summary: `Dokumenti "${document.fileName}" u shqyrtua.`,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${document.clientId}`);
}

export async function deleteDocument(documentId: string) {
  const user = await requireUser();

  const document =
    user.role === "ADMIN"
      ? await assertDocumentInFirm(documentId, user.firmId!).catch(() => null)
      : await prisma.document.findUnique({ where: { id: documentId } });

  if (!document) return;
  if (user.role === "CLIENT" && document.clientId !== user.clientId) return;

  await prisma.document.delete({ where: { id: documentId } });
  await deleteStoredFile(document.fileUrl);

  if (user.role === "ADMIN") {
    await logAudit({
      firmId: user.firmId!,
      actor: user,
      action: "DOCUMENT_DELETED",
      entityType: "Document",
      entityId: documentId,
      summary: `Dokumenti "${document.fileName}" u fshi.`,
    });
  }

  revalidatePath("/portal");
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/clients/${document.clientId}`);
}

/** Kontabilisti e lexon (ose e rilexon) një dokument me AI. */
export async function rerunDocumentExtraction(documentId: string) {
  const admin = await requireAdmin();
  const document = await assertDocumentInFirm(documentId, admin.firmId);
  await extractDocumentData(documentId);
  revalidatePath(`/dashboard/clients/${document.clientId}`);
}
