"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { startTrial } from "@/lib/actions/billing";
import { PLAN_LABELS, PLAN_OPTIONS, type Plan } from "@/lib/plans";

export function TrialForm({ defaultPlan }: { defaultPlan: Plan }) {
  const [state, formAction, pending] = useActionState(startTrial, { error: null });
  const [plan, setPlan] = useState<Plan>(defaultPlan);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="plan" value={plan} />
      <div className="space-y-2">
        <Label htmlFor="firmName">Emri i studios kontabël</Label>
        <Input id="firmName" name="firmName" placeholder="p.sh. Studio ABC" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="adminName">Emri yt</Label>
        <Input id="adminName" name="adminName" required autoComplete="name" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="adminEmail">Email për kyçje</Label>
        <Input id="adminEmail" name="adminEmail" type="email" required autoComplete="email" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="adminPassword">Fjalëkalimi</Label>
        <Input
          id="adminPassword"
          name="adminPassword"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
        />
      </div>
      <div className="space-y-2">
        <Label>Paketa që do provosh</Label>
        <Select value={plan} onValueChange={(v) => v && setPlan(v as Plan)}>
          <SelectTrigger className="w-full">
            <SelectValue>{(value: Plan) => PLAN_LABELS[value]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PLAN_OPTIONS.map((p) => (
              <SelectItem key={p} value={p}>
                {PLAN_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Duke krijuar llogarinë..." : "Fillo provën falas"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Pa kartë krediti. Pas 14 ditëve zgjedh nëse vazhdon — asgjë s&apos;paguhet automatikisht.
      </p>
    </form>
  );
}
