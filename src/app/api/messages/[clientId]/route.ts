import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

async function resolveClient(clientId: string, user: { role: string; firmId: string | null; clientId: string | null }) {
  if (user.role === "CLIENT") {
    if (user.clientId !== clientId) return null;
    return prisma.client.findUnique({ where: { id: clientId } });
  }
  if (user.role === "ADMIN") {
    return prisma.client.findFirst({ where: { id: clientId, firmId: user.firmId ?? undefined } });
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { clientId } = await params;
  const client = await resolveClient(clientId, user);
  if (!client) return new NextResponse("Not found", { status: 404 });

  const messages = await prisma.message.findMany({
    where: { clientId },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  const otherRole = user.role === "ADMIN" ? "CLIENT" : "ADMIN";
  await prisma.message.updateMany({
    where: { clientId, senderRole: otherRole, readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      id: m.id,
      body: m.body,
      senderRole: m.senderRole,
      mine: m.senderRole === user.role,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { clientId } = await params;
  const client = await resolveClient(clientId, user);
  if (!client) return new NextResponse("Not found", { status: 404 });

  const data = await req.json().catch(() => null);
  const body = typeof data?.body === "string" ? data.body.trim() : "";
  if (!body || body.length > 4000) {
    return new NextResponse("Mesazh i pavlefshëm", { status: 400 });
  }

  const message = await prisma.message.create({
    data: {
      firmId: client.firmId,
      clientId,
      senderId: user.id,
      senderRole: user.role as "ADMIN" | "CLIENT",
      body,
    },
  });

  if (user.role === "CLIENT") {
    await prisma.notification.create({
      data: {
        firmId: client.firmId,
        clientId,
        message: `${client.name} dërgoi një mesazh.`,
      },
    });
  }

  return NextResponse.json({
    message: {
      id: message.id,
      body: message.body,
      senderRole: message.senderRole,
      mine: true,
      createdAt: message.createdAt.toISOString(),
    },
  });
}
