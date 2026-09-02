import { prisma } from "@/lib/prisma";

export class TenantAccessError extends Error {}

export async function assertClientInFirm(clientId: string, firmId: string) {
  const client = await prisma.client.findFirst({ where: { id: clientId, firmId } });
  if (!client) throw new TenantAccessError("Klienti nuk u gjet.");
  return client;
}

export async function assertDocumentInFirm(documentId: string, firmId: string) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, client: { firmId } },
  });
  if (!document) throw new TenantAccessError("Dokumenti nuk u gjet.");
  return document;
}

export async function assertMissingRequestInFirm(requestId: string, firmId: string) {
  const request = await prisma.missingDocumentRequest.findFirst({
    where: { id: requestId, client: { firmId } },
  });
  if (!request) throw new TenantAccessError("Kërkesa nuk u gjet.");
  return request;
}

export async function assertPaymentInFirm(paymentId: string, firmId: string) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, client: { firmId } },
  });
  if (!payment) throw new TenantAccessError("Pagesa nuk u gjet.");
  return payment;
}

export async function assertTaskInFirm(taskId: string, firmId: string) {
  const task = await prisma.task.findFirst({ where: { id: taskId, firmId } });
  if (!task) throw new TenantAccessError("Detyra nuk u gjet.");
  return task;
}
