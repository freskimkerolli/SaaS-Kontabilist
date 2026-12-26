"use client";

import { useActionState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileInput } from "@/components/file-input";
import { uploadDocument } from "@/lib/actions/documents";

export function ResolveRequestForm({ requestId }: { requestId: string }) {
  const [state, formAction, pending] = useActionState(uploadDocument, { error: null });

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="type" value="DOCUMENT" />
      <input type="hidden" name="missingRequestId" value={requestId} />
      <FileInput
        accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx"
        required
        className="w-full flex-1 sm:w-auto sm:max-w-72"
      />
      <Button type="submit" disabled={pending}>
        <Upload className="size-4" />
        {pending ? "Duke ngarkuar..." : "Ngarko"}
      </Button>
      {state.error && <p className="w-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
