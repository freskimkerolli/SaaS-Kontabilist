import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { PLAN_LIMITS, PLAN_STAFF_LIMIT, getPlanFromStripePriceId } from "@/lib/plans";

export async function POST(req: NextRequest) {
  if (!stripe) return new NextResponse("Stripe not configured", { status: 500 });

  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !webhookSecret) {
    return new NextResponse("Missing signature or webhook secret", { status: 400 });
  }

  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    return new NextResponse(`Webhook signature error: ${(err as Error).message}`, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription" || !session.subscription) break;

      const metadata = session.metadata;
      if (!metadata?.adminEmail || !metadata.firmName || !metadata.passwordHash) break;

      const existingUser = await prisma.user.findUnique({ where: { email: metadata.adminEmail } });
      if (existingUser) break; // already provisioned (webhook retry) — idempotent

      const subscriptionId =
        typeof session.subscription === "string" ? session.subscription : session.subscription.id;
      const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      const priceId = subscription.items.data[0]?.price?.id;
      const plan =
        (priceId ? getPlanFromStripePriceId(priceId)?.plan : null) ??
        (metadata.plan as keyof typeof PLAN_LIMITS) ??
        "STARTER";

      await prisma.firm.create({
        data: {
          name: metadata.firmName,
          contactEmail: metadata.adminEmail,
          plan,
          clientLimit: PLAN_LIMITS[plan],
          staffLimit: PLAN_STAFF_LIMIT[plan],
          active: true,
          stripeCustomerId: customerId,
          stripeSubscriptionId: subscriptionId,
          subscriptionStatus: subscription.status,
          users: {
            create: {
              name: metadata.adminName,
              email: metadata.adminEmail,
              passwordHash: metadata.passwordHash,
              role: "ADMIN",
            },
          },
        },
      });
      break;
    }

    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const firm = await prisma.firm.findUnique({
        where: { stripeSubscriptionId: subscription.id },
      });
      if (!firm) break;

      const priceId = subscription.items.data[0]?.price?.id;
      const resolved = priceId ? getPlanFromStripePriceId(priceId) : null;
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

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      await prisma.firm.updateMany({
        where: { stripeSubscriptionId: subscription.id },
        data: { active: false, subscriptionStatus: "canceled" },
      });
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
