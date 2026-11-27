import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { PLAN_LIMITS, PLAN_STAFF_LIMIT, getPlanFromStripePriceId } from "@/lib/plans";
import { emailFirmWelcome } from "@/lib/notify";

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

      const firmId = session.metadata?.firmId ?? session.client_reference_id;
      if (!firmId) break;

      const firm = await prisma.firm.findUnique({ where: { id: firmId } });
      if (!firm) break;

      const subscriptionId =
        typeof session.subscription === "string" ? session.subscription : session.subscription.id;
      if (firm.stripeSubscriptionId === subscriptionId) break; // webhook i përsëritur — idempotent

      const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      const priceId = subscription.items.data[0]?.price?.id;
      const plan = (priceId ? getPlanFromStripePriceId(priceId)?.plan : null) ?? firm.plan;

      await prisma.firm.update({
        where: { id: firm.id },
        data: {
          plan,
          clientLimit: PLAN_LIMITS[plan],
          staffLimit: PLAN_STAFF_LIMIT[plan],
          active: ["active", "trialing"].includes(subscription.status),
          stripeCustomerId: customerId ?? null,
          stripeSubscriptionId: subscriptionId,
          subscriptionStatus: subscription.status,
        },
      });

      const admin = await prisma.user.findFirst({ where: { firmId: firm.id, role: "ADMIN" } });
      if (admin) {
        await emailFirmWelcome({ email: admin.email, adminName: admin.name, firmName: firm.name, plan });
      }
      break;
    }

    case "checkout.session.expired": {
      // Pagesa u braktis — fshi studion pritëse që email-i të mund të regjistrohet përsëri.
      const session = event.data.object as Stripe.Checkout.Session;
      const firmId = session.metadata?.firmId ?? session.client_reference_id;
      if (!firmId) break;
      await prisma.firm.deleteMany({
        where: { id: firmId, subscriptionStatus: "pending_checkout", stripeSubscriptionId: null },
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
