"use client";

import { useActionState } from "react";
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
import { createFirm } from "@/lib/actions/owner";
import { PLAN_LABELS, PLAN_OPTIONS, PLAN_PRICE_EUR } from "@/lib/plans";

export function NewFirmForm() {
  const [state, formAction, pending] = useActionState(createFirm, { error: null });

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="firmName">Emri i studios kontabël</Label>
          <Input id="firmName" name="firmName" placeholder="p.sh. Studio ABC" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contactEmail">Email kontakti i studios (opsionale)</Label>
          <Input id="contactEmail" name="contactEmail" type="email" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="plan">Paketa e paguar</Label>
          <Select name="plan" defaultValue="STARTER">
            <SelectTrigger id="plan" className="w-full">
              <SelectValue>
                {(value: keyof typeof PLAN_LABELS) =>
                  `${PLAN_LABELS[value]} — ${PLAN_PRICE_EUR[value]}`
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {PLAN_OPTIONS.map((p) => (
                <SelectItem key={p} value={p}>
                  {PLAN_LABELS[p]} — {PLAN_PRICE_EUR[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4 rounded-lg border p-4">
        <p className="text-sm font-medium">Kontabilisti (kredencialet e para të kyçjes)</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="adminName">Emri</Label>
            <Input id="adminName" name="adminName" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adminEmail">Email për kyçje</Label>
            <Input id="adminEmail" name="adminEmail" type="email" required />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="adminPassword">Fjalëkalimi fillestar</Label>
            <Input id="adminPassword" name="adminPassword" type="text" required minLength={6} />
          </div>
        </div>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Duke krijuar..." : "Krijo studion"}
      </Button>
    </form>
  );
}
