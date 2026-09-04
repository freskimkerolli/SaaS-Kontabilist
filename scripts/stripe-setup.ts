import "dotenv/config";
import Stripe from "stripe";
import { PLAN_LABELS, PLAN_OPTIONS, PLAN_PRICE_CENTS, PLAN_PRICE_CENTS_YEARLY } from "../src/lib/plans";

const secretKey = process.env.STRIPE_SECRET_KEY;
if (!secretKey) {
  console.error("STRIPE_SECRET_KEY mungon në .env");
  process.exit(1);
}

const stripe = new Stripe(secretKey);

async function main() {
  console.log("Duke krijuar produktet dhe çmimet në Stripe...\n");

  for (const plan of PLAN_OPTIONS) {
    const product = await stripe.products.create({
      name: `Kontabilisti — ${PLAN_LABELS[plan]}`,
      tax_code: "txcd_10000000", // SaaS / software as a service
    });

    const monthlyPrice = await stripe.prices.create({
      product: product.id,
      currency: "eur",
      unit_amount: PLAN_PRICE_CENTS[plan],
      recurring: { interval: "month" },
    });

    const yearlyPrice = await stripe.prices.create({
      product: product.id,
      currency: "eur",
      unit_amount: PLAN_PRICE_CENTS_YEARLY[plan],
      recurring: { interval: "year" },
    });

    console.log(`${plan}: product=${product.id}`);
    console.log(`  -> shto te .env: STRIPE_PRICE_${plan}_MONTH=${monthlyPrice.id}`);
    console.log(`  -> shto te .env: STRIPE_PRICE_${plan}_YEAR=${yearlyPrice.id}\n`);
  }

  console.log("U krye. Kopjo çelësat STRIPE_PRICE_* më sipër te .env.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
