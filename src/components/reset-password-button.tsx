"use client";

import { useState, useTransition } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ResetPasswordResult } from "@/lib/actions/account";

export function ResetPasswordButton({
  action,
  subject,
  iconOnly = false,
}: {
  action: () => Promise<ResetPasswordResult>;
  subject: string;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ResetPasswordResult | null>(null);
  const [pending, startTransition] = useTransition();
  const newPassword = result?.password;

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={iconOnly ? "ghost" : "outline"}
        aria-label={`Rivendos fjalëkalimin për ${subject}`}
        title="Rivendos fjalëkalimin"
        onClick={() => {
          setResult(null);
          setOpen(true);
        }}
      >
        <KeyRound className="size-4" />
        {!iconOnly && "Rivendos fjalëkalimin"}
      </Button>

      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rivendos fjalëkalimin</DialogTitle>
            <DialogDescription>
              {newPassword
                ? "Ky fjalëkalim shfaqet vetëm një herë. Kopjoje dhe dërgoja personit."
                : `Krijohet një fjalëkalim i ri i rastësishëm për ${subject}. I vjetri nuk funksionon më.`}
            </DialogDescription>
          </DialogHeader>

          {newPassword && (
            <dl className="space-y-2 rounded-lg border p-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium">{result?.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Fjalëkalimi</dt>
                <dd className="font-mono font-medium select-all">{newPassword}</dd>
              </div>
            </dl>
          )}
          {result?.error && <p className="text-sm text-destructive">{result.error}</p>}

          <DialogFooter>
            {newPassword ? (
              <Button onClick={() => navigator.clipboard?.writeText(newPassword)}>Kopjo</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
                  Anulo
                </Button>
                <Button
                  disabled={pending}
                  onClick={() => startTransition(async () => setResult(await action()))}
                >
                  {pending ? "Duke krijuar…" : "Krijo fjalëkalim të ri"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
