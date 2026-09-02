"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createMissingRequest } from "@/lib/actions/missing-requests";

export function MissingRequestForm({ clientId }: { clientId: string }) {
  const [state, formAction, pending] = useActionState(createMissingRequest, {
    error: null,
  });
  const formRef = useRef<HTMLFormElement>(null);
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !pending && !state.error) {
      formRef.current?.reset();
    }
    wasPending.current = pending;
  }, [pending, state.error]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3 rounded-lg border p-4">
      <input type="hidden" name="clientId" value={clientId} />
      <p className="text-sm font-medium">Kërko dokumente që mungojnë</p>
      <div className="space-y-1.5">
        <Label htmlFor="titles">Dokumentet (një rresht për secilin)</Label>
        <Textarea
          id="titles"
          name="titles"
          rows={4}
          placeholder={"Fatura e energjisë\nFatura e qirasë\nDokumenti i pagës\nBank statement"}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="dueDate">Afati (opsionale, vlen për të gjitha)</Label>
        <Input id="dueDate" name="dueDate" type="date" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="description">Shënim shtesë (opsionale)</Label>
        <Textarea id="description" name="description" rows={2} />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Duke dërguar..." : "Kërko dokumentet"}
      </Button>
    </form>
  );
}
