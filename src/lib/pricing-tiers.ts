import type { Plan } from "@/lib/plans";

export interface Tier {
  name: "Starter" | "Pro" | "Advanced";
  plan: Plan;
  description: string;
  features: string[];
}

// Lehtë për t'u ndryshuar — shto/hiq features, ndrysho përshkrimin, pa prekur logjikën e checkout-it.
export const TIERS: Tier[] = [
  {
    name: "Starter",
    plan: "STARTER",
    description: "Për kontabilistë të pavarur ose studio të vogla.",
    features: ["Deri në 25 klientë", "2 përdorues stafi", "Portal klienti + dokumente", "Asistencë me email"],
  },
  {
    name: "Pro",
    plan: "PROFESSIONAL",
    description: "Për studio në rritje me disa kontabilistë.",
    features: [
      "Deri në 100 klientë",
      "5 përdorues stafi",
      "Audit log & role të avancuara",
      "Raporte të avancuara",
      "Asistencë prioritare",
    ],
  },
  {
    name: "Advanced",
    plan: "ENTERPRISE",
    description: "Për studio të mëdha me nevoja komplekse.",
    features: [
      "Deri në 300 klientë",
      "15 përdorues stafi",
      "Gjithçka nga Pro",
      "Personalizim & integrime (së shpejti)",
      "Asistencë prioritare",
    ],
  },
];
