"use client";

import { useActionState, useState, useTransition } from "react";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  confirmTwoFactorSetup,
  disableTwoFactor,
  startTwoFactorSetup,
  type StartTwoFactorResult,
} from "@/lib/actions/two-factor";

export function TwoFactorCard({ enabled }: { enabled: boolean }) {
  const [setup, setSetup] = useState<StartTwoFactorResult | null>(null);
  const [starting, startTransition] = useTransition();
  const [confirmState, confirmAction, confirming] = useActionState(confirmTwoFactorSetup, { error: null });
  const [disableState, disableAction, disabling] = useActionState(disableTwoFactor, { error: null });

  const isEnabled = (enabled && !disableState.done) || confirmState.done;

  if (isEnabled) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm">
          <ShieldCheck className="size-5 text-emerald-600" />
          <span>Verifikimi me dy hapa është</span>
          <Badge variant="secondary">Aktiv</Badge>
        </div>
        <form action={disableAction} className="space-y-2">
          <Label htmlFor="disable-password">Për ta çaktivizuar, shkruaj fjalëkalimin</Label>
          <div className="flex gap-2">
            <Input id="disable-password" name="password" type="password" required autoComplete="current-password" />
            <Button type="submit" variant="outline" disabled={disabling}>
              Çaktivizo
            </Button>
          </div>
          {disableState.error && <p className="text-sm text-destructive">{disableState.error}</p>}
        </form>
      </div>
    );
  }

  if (setup?.qrDataUrl) {
    return (
      <div className="space-y-4">
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Hap Google Authenticator, Microsoft Authenticator ose 1Password në telefon.</li>
          <li>Skano kodin QR (ose shkruaj kodin sekret më poshtë).</li>
          <li>Shkruaj kodin 6-shifror që shfaqet.</li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL i gjeneruar në server */}
        <img src={setup.qrDataUrl} alt="Kodi QR për aplikacionin authenticator" className="size-44 rounded-lg border" />
        <p className="break-all font-mono text-xs text-muted-foreground select-all">{setup.secret}</p>
        <form action={confirmAction} className="space-y-2">
          <Label htmlFor="totp-code">Kodi nga aplikacioni</Label>
          <div className="flex gap-2">
            <Input
              id="totp-code"
              name="code"
              inputMode="numeric"
              maxLength={7}
              placeholder="123456"
              autoComplete="one-time-code"
              required
            />
            <Button type="submit" disabled={confirming}>
              Aktivizo
            </Button>
          </div>
          {confirmState.error && <p className="text-sm text-destructive">{confirmState.error}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Përveç fjalëkalimit, në çdo kyçje kërkohet një kod nga telefoni yt. Edhe nëse dikush e mëson
        fjalëkalimin, nuk mund të hyjë pa telefonin.
      </p>
      {setup?.error && <p className="text-sm text-destructive">{setup.error}</p>}
      <Button
        disabled={starting}
        onClick={() => startTransition(async () => setSetup(await startTwoFactorSetup()))}
      >
        <ShieldCheck className="size-4" />
        {starting ? "Duke përgatitur..." : "Aktivizo verifikimin me dy hapa"}
      </Button>
    </div>
  );
}
