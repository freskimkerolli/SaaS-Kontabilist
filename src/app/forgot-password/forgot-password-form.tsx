"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/lib/actions/password-reset";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, { error: null });

  if (state.sent) {
    return (
      <p className="text-sm text-muted-foreground">
        Nëse ky email ka llogari, sapo të kemi dërguar linkun për rivendosje. Kontrollo inbox-in (dhe
        dosjen spam). Linku vlen 1 orë.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Duke dërguar..." : "Dërgo linkun"}
      </Button>
    </form>
  );
}
