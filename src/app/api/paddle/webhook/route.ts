import { NextRequest, NextResponse } from "next/server";
import { EventName } from "@paddle/paddle-node-sdk";
import { paddle } from "@/lib/paddle";
import { prisma } from "@/lib/prisma";
import { PLAN_LIMITS, PLAN_STAFF_LIMIT, getPlanFromPaddlePriceId } from "@/lib/plans";

export async function POST(req: NextRequest) {
  if (!paddle) return new NextResponse("Paddle not configured", { status: 500 });

  const signature = req.headers.get("paddle-signature");
  const webhookSecret = process.env.PADDLE_NOTIFICATION_WEBHOOK_SECRET;
  if (!signature || !webhookSecret) {
    return new NextResponse("Missing signature or webhook secret", { status: 400 });
  }

  const rawBody = await req.text();

  let event;
  try {
    event = await paddle.webhooks.unmarshal(rawBody, webhookSecret, signature);
  } catch (err) {
    return new NextResponse(`Webhook signature error: ${(err as Error).message}`, { status: 400 });
  }
  if (!event) return new NextResponse("Invalid event", { status: 400 });

  switch (event.eventType) {
    case EventName.SubscriptionCreated: {
      const subscription = event.data;
      const customData = subscription.customData as Record<string, string> | null;
      if (!customData?.adminEmail || !customData.firmName || !customData.passwordHash) break;

      const existingUser = await prisma.user.findUnique({ where: { email: customData.adminEmail } });
      if (existingUser) break; // already provisioned (webhook retry) — idempotent

      const priceId = subscription.items[0]?.price?.id;
      const plan =
        (priceId ? getPlanFromPaddlePriceId(priceId)?.plan : null) ??
        (customData.plan as keyof typeof PLAN_LIMITS) ??
        "STARTER";

      await prisma.firm.create({
        data: {
          name: customData.firmName,
          contactEmail: customData.adminEmail,
          plan,
          clientLimit: PLAN_LIMITS[plan],
          staffLimit: PLAN_STAFF_LIMIT[plan],
          active: true,
          paddleCustomerId: subscription.customerId,
          paddleSubscriptionId: subscription.id,
          subscriptionStatus: subscription.status,
          users: {
            create: {
              name: customData.adminName,
              email: customData.adminEmail,
              passwordHash: customData.passwordHash,
              role: "ADMIN",
            },
          },
        },
      });
      break;
    }

    case EventName.SubscriptionUpdated: {
      const subscription = event.data;
      const firm = await prisma.firm.findUnique({
        where: { paddleSubscriptionId: subscription.id },
      });
      if (!firm) break;

      const priceId = subscription.items[0]?.price?.id;
      const resolved = priceId ? getPlanFromPaddlePriceId(priceId) : null;
      const plan = resolved?.plan ?? null;
      const goodStanding = ["active", "trialing"].includes(subscription.status);

      await prisma.firm.update({
        where: { id: firm.id },
        data: {
          subscriptionStatus: subscription.status,
          active: goodStanding,
          ...(plan ? { plan, clientLimit: PLAN_LIMITS[plan], staffLimit: PLAN_STAFF_LIMIT[plan] } : {}),
        },
      });
      break;
    }

    case EventName.SubscriptionCanceled: {
      const subscription = event.data;
      await prisma.firm.updateMany({
        where: { paddleSubscriptionId: subscription.id },
        data: { active: false, subscriptionStatus: "canceled" },
      });
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
