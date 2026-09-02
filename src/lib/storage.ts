import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const STORAGE_ROOT = path.join(process.cwd(), "storage", "uploads");

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-120);
}

export async function saveUploadedFile(clientId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const dir = path.join(STORAGE_ROOT, clientId);
  await mkdir(dir, { recursive: true });

  const key = `${randomUUID()}-${sanitizeFileName(file.name || "dokument")}`;
  await writeFile(path.join(dir, key), buffer);

  return {
    key: `${clientId}/${key}`,
    fileName: file.name || "dokument",
    fileSize: buffer.length,
    mimeType: file.type || "application/octet-stream",
  };
}

export async function readStoredFile(key: string) {
  return readFile(path.join(STORAGE_ROOT, key));
}

export async function deleteStoredFile(key: string) {
  await unlink(path.join(STORAGE_ROOT, key)).catch(() => undefined);
}
