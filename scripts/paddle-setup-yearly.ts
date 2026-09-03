import "dotenv/config";
import { Environment, Paddle } from "@paddle/paddle-node-sdk";
import { PLAN_LABELS, PLAN_OPTIONS, PLAN_PRICE_CENTS_YEARLY, getPaddlePriceId } from "../src/lib/plans";

const apiKey = process.env.PADDLE_API_KEY;
if (!apiKey) {
  console.error("PADDLE_API_KEY mungon.");
  process.exit(1);
}

const paddle = new Paddle(apiKey, {
  environment: process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? Environment.production : Environment.sandbox,
});

async function main() {
  console.log("Duke krijuar çmimet vjetore në Paddle (nën produktet ekzistuese)...\n");

  for (const plan of PLAN_OPTIONS) {
    const monthlyPriceId = getPaddlePriceId(plan, "month");
    if (!monthlyPriceId) {
      console.error(`${plan}: s'ka price ID mujor në env, po e kaloj.`);
      continue;
    }

    const monthlyPrice = await paddle.prices.get(monthlyPriceId);
    const productId = monthlyPrice.productId;

    const yearlyPrice = await paddle.prices.create({
      productId,
      description: `Kontabilisti ${PLAN_LABELS[plan]} — vjetore`,
      unitPrice: { amount: String(PLAN_PRICE_CENTS_YEARLY[plan]), currencyCode: "EUR" },
      billingCycle: { interval: "year", frequency: 1 },
    });

    console.log(`${plan}: price=${yearlyPrice.id}`);
    console.log(`  -> shto te env: NEXT_PUBLIC_PADDLE_PRICE_${plan}_YEARLY=${yearlyPrice.id}\n`);
  }

  console.log("U krye.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
