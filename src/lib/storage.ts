import { put, del, get } from "@vercel/blob";
import { randomUUID } from "crypto";

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-120);
}

export async function saveUploadedFile(clientId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `${clientId}/${randomUUID()}-${sanitizeFileName(file.name || "dokument")}`;

  await put(key, buffer, {
    access: "private",
    contentType: file.type || "application/octet-stream",
  });

  return {
    key,
    fileName: file.name || "dokument",
    fileSize: buffer.length,
    mimeType: file.type || "application/octet-stream",
  };
}

export async function readStoredFile(key: string) {
  const result = await get(key, { access: "private" });
  if (!result || result.statusCode !== 200) {
    throw new Error(`Blob not found: ${key}`);
  }
  return Buffer.from(await new Response(result.stream).arrayBuffer());
}

export async function deleteStoredFile(key: string) {
  await del(key).catch(() => undefined);
}
