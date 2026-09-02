"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPayment } from "@/lib/actions/payments";

export function PaymentForm({
  clientId,
  allowRecurring,
}: {
  clientId: string;
  allowRecurring: boolean;
}) {
  const [state, formAction, pending] = useActionState(createPayment, { error: null });

  return (
    <form action={formAction} className="space-y-3 rounded-lg border p-4">
      <input type="hidden" name="clientId" value={clientId} />
      <p className="text-sm font-medium">Shto një pagesë</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="description">Përshkrimi</Label>
          <Input id="description" name="description" placeholder="p.sh. Shërbimi mujor" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="amount">Shuma (€)</Label>
          <Input id="amount" name="amount" type="number" step="0.01" min="0" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dueDate">Afati i pagesës</Label>
          <Input id="dueDate" name="dueDate" type="date" required />
        </div>
      </div>
      {allowRecurring ? (
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" name="recurring" className="size-4" />
          Përsëritëse (mujore) — mund të krijosh pagesën e muajit tjetër me një klik
        </label>
      ) : (
        <p className="text-xs text-muted-foreground">
          Faturimi i avancuar (pagesa përsëritëse + fatura të printueshme) kërkon paketën
          Professional ose Enterprise.
        </p>
      )}
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Duke shtuar..." : "Shto pagesën"}
      </Button>
    </form>
  );
}
