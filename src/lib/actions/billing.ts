"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getBankTransferDetails } from "@/lib/bank-transfer";
import { getPaddlePriceId, PLAN_LIMITS, PLAN_OPTIONS, PLAN_STAFF_LIMIT, type Plan } from "@/lib/plans";

export type ActionState = { error: string | null };

const signupFieldsSchema = z.object({
  firmName: z.string().min(2, "Emri i studios është i detyrueshëm"),
  plan: z.enum(PLAN_OPTIONS as unknown as [string, ...string[]]),
  adminName: z.string().min(2, "Emri është i detyrueshëm"),
  adminEmail: z.string().email("Email i pavlefshëm"),
  adminPassword: z.string().min(6, "Fjalëkalimi duhet të ketë të paktën 6 shkronja"),
});

async function validateSignupFields(formData: FormData) {
  const parsed = signupFieldsSchema.safeParse({
    firmName: formData.get("firmName"),
    plan: formData.get("plan"),
    adminName: formData.get("adminName"),
    adminEmail: formData.get("adminEmail"),
    adminPassword: formData.get("adminPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Të dhëna të pavlefshme" } as const;
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.adminEmail } });
  if (existing) {
    return {
      error: "Ky email përdoret tashmë. Provo të kyçesh, ose përdor një email tjetër.",
    } as const;
  }

  return { error: null, data: parsed.data } as const;
}

export async function startSignup(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = await validateSignupFields(formData);
  if (validated.error !== null) return { error: validated.error };
  const { data } = validated;

  if (!getBankTransferDetails()) {
    return { error: "Transferta bankare nuk është konfiguruar ende. Na kontakto direkt." };
  }

  const plan = data.plan as Plan;
  const passwordHash = await bcrypt.hash(data.adminPassword, 10);

  const firm = await prisma.firm.create({
    data: {
      name: data.firmName,
      contactEmail: data.adminEmail,
      plan,
      clientLimit: PLAN_LIMITS[plan],
      staffLimit: PLAN_STAFF_LIMIT[plan],
      active: false,
      subscriptionStatus: "pending_bank_transfer",
      users: {
        create: {
          name: data.adminName,
          email: data.adminEmail,
          passwordHash,
          role: "ADMIN",
        },
      },
    },
  });

  redirect(`/signup/bank-transfer?firm=${firm.id}`);
}

export type CardCheckoutState = {
  error: string | null;
  checkout: {
    priceId: string;
    customData: {
      firmName: string;
      adminName: string;
      adminEmail: string;
      passwordHash: string;
      plan: string;
    };
  } | null;
};

export async function prepareCardCheckout(formData: FormData): Promise<CardCheckoutState> {
  const validated = await validateSignupFields(formData);
  if (validated.error !== null) return { error: validated.error, checkout: null };
  const { data } = validated;

  const plan = data.plan as Plan;
  const priceId = getPaddlePriceId(plan);
  if (!priceId) {
    return {
      error: "Kjo paketë nuk mbështet regjistrim vetë-shërbimi ende. Na kontakto direkt.",
      checkout: null,
    };
  }

  const passwordHash = await bcrypt.hash(data.adminPassword, 10);

  return {
    error: null,
    checkout: {
      priceId,
      customData: {
        firmName: data.firmName,
        adminName: data.adminName,
        adminEmail: data.adminEmail,
        passwordHash,
        plan,
      },
    },
  };
}
