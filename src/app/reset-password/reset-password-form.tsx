"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordWithToken } from "@/lib/actions/password-reset";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordWithToken, { error: null });

  if (state.done) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Fjalëkalimi u ndryshua. Tani mund të kyçesh.</p>
        <Button className="w-full" render={<Link href="/login" />} nativeButton={false}>
          Kyçu
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div className="space-y-2">
        <Label htmlFor="password">Fjalëkalimi i ri</Label>
        <Input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm">Përsërit fjalëkalimin</Label>
        <Input id="confirm" name="confirm" type="password" minLength={8} required autoComplete="new-password" />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Duke ruajtur..." : "Ruaj fjalëkalimin"}
      </Button>
    </form>
  );
}
