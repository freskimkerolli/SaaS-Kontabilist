"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadDocument } from "@/lib/actions/documents";

export function ResolveRequestForm({ requestId }: { requestId: string }) {
  const [state, formAction, pending] = useActionState(uploadDocument, { error: null });

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="type" value="DOCUMENT" />
      <input type="hidden" name="missingRequestId" value={requestId} />
      <Input
        name="file"
        type="file"
        accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx"
        required
        className="h-9 max-w-[220px]"
      />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Duke ngarkuar..." : "Ngarko"}
      </Button>
      {state.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
