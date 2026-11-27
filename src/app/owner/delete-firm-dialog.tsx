"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteFirm } from "@/lib/actions/owner";

export function DeleteFirmDialog({
  firmId,
  firmName,
  clientCount,
  hasStripeSubscription,
}: {
  firmId: string;
  firmName: string;
  clientCount: number;
  hasStripeSubscription: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  const matches = confirmName.trim() === firmName;

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="text-destructive hover:text-destructive"
        aria-label={`Fshi ${firmName}`}
        onClick={() => {
          setConfirmName("");
          setError(null);
          setOpen(true);
        }}
      >
        <Trash2 className="size-4" />
      </Button>

      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fshi studion “{firmName}”?</DialogTitle>
            <DialogDescription>
              Kjo fshin përgjithmonë studion, të gjithë përdoruesit e saj, {clientCount} klientë,
              dokumentet, pagesat, detyrat dhe mesazhet.
              {hasStripeSubscription && " Abonimi në Stripe do të anulohet menjëherë."} Veprimi nuk
              kthehet mbrapsht. Nëse vetëm s’ka paguar, mund ta çaktivizosh në vend që ta fshish.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor={`confirm-${firmId}`}>
              Shkruaj <span className="font-semibold">{firmName}</span> për ta konfirmuar
            </Label>
            <Input
              id={`confirm-${firmId}`}
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              autoComplete="off"
              disabled={pending}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Anulo
            </Button>
            <Button
              variant="destructive"
              disabled={!matches || pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await deleteFirm(firmId, confirmName);
                  if (result.error) setError(result.error);
                  else {
                    setOpen(false);
                    if (pathname !== "/owner") router.push("/owner");
                  }
                })
              }
            >
              {pending ? "Duke fshirë…" : "Fshi përgjithmonë"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
