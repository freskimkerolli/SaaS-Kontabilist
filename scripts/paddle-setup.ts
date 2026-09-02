import "dotenv/config";
import { Environment, Paddle } from "@paddle/paddle-node-sdk";
import { PLAN_LABELS, PLAN_OPTIONS, PLAN_PRICE_CENTS } from "../src/lib/plans";

const apiKey = process.env.PADDLE_API_KEY;
if (!apiKey) {
  console.error("PADDLE_API_KEY mungon në .env");
  process.exit(1);
}

const paddle = new Paddle(apiKey, {
  environment: process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? Environment.production : Environment.sandbox,
});

async function main() {
  console.log("Duke krijuar produktet dhe çmimet në Paddle...\n");

  for (const plan of PLAN_OPTIONS) {
    const product = await paddle.products.create({
      name: `Kontabilisti — ${PLAN_LABELS[plan]}`,
      taxCategory: "saas",
    });

    const price = await paddle.prices.create({
      productId: product.id,
      description: `Kontabilisti ${PLAN_LABELS[plan]} — mujore`,
      unitPrice: { amount: String(PLAN_PRICE_CENTS[plan]), currencyCode: "EUR" },
      billingCycle: { interval: "month", frequency: 1 },
    });

    console.log(`${plan}: product=${product.id} price=${price.id}`);
    console.log(`  -> shto te .env: NEXT_PUBLIC_PADDLE_PRICE_${plan}=${price.id}\n`);
  }

  console.log("U krye. Kopjo çelësat NEXT_PUBLIC_PADDLE_PRICE_* më sipër te .env.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
