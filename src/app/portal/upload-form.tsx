"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { uploadDocument } from "@/lib/actions/documents";
import { DOCUMENT_TYPE_LABELS } from "@/lib/labels";

export function UploadForm() {
  const [state, formAction, pending] = useActionState(uploadDocument, { error: null });
  const formRef = useRef<HTMLFormElement>(null);
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !pending && !state.error) {
      formRef.current?.reset();
    }
    wasPending.current = pending;
  }, [pending, state.error]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="type">Lloji i dokumentit</Label>
          <Select name="type" defaultValue="INVOICE">
            <SelectTrigger id="type" className="w-full">
              <SelectValue>
                {(value: keyof typeof DOCUMENT_TYPE_LABELS) => DOCUMENT_TYPE_LABELS[value]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INVOICE">Faturë</SelectItem>
              <SelectItem value="EXPENSE">Shpenzim</SelectItem>
              <SelectItem value="DOCUMENT">Dokument tjetër</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="file">Skedari</Label>
          <Input id="file" name="file" type="file" required />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="note">Shënim (opsionale)</Label>
        <Textarea id="note" name="note" rows={2} />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Duke ngarkuar..." : "Ngarko"}
      </Button>
    </form>
  );
}
