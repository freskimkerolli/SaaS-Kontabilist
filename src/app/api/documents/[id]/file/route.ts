import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { readStoredFile } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const document = await prisma.document.findUnique({
    where: { id },
    include: { client: true },
  });
  if (!document) return new NextResponse("Not found", { status: 404 });

  const allowed =
    (user.role === "CLIENT" && document.clientId === user.clientId) ||
    (user.role === "ADMIN" && document.client.firmId === user.firmId);

  if (!allowed) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const buffer = await readStoredFile(document.fileUrl);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": document.mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(document.fileName)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
