"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Camera, FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const wasPending = useRef(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);

  useEffect(() => {
    if (wasPending.current && !pending && !state.error) {
      formRef.current?.reset();
      setFileName(null);
      setUploaded(true);
    }
    wasPending.current = pending;
  }, [pending, state.error]);

  // Foto nga kamera kalon te input-i kryesor "file", që forma të dërgojë gjithmonë një skedar të vetëm.
  function applyCameraPhoto(files: FileList | null) {
    const photo = files?.[0];
    if (!photo || !fileRef.current) return;
    const transfer = new DataTransfer();
    transfer.items.add(photo);
    fileRef.current.files = transfer.files;
    setFileName(photo.name);
    setUploaded(false);
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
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
        <Label>Skedari</Label>
        <input
          ref={fileRef}
          id="file"
          name="file"
          type="file"
          accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx"
          required
          className="sr-only"
          onChange={(e) => {
            setFileName(e.target.files?.[0]?.name ?? null);
            setUploaded(false);
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          tabIndex={-1}
          onChange={(e) => applyCameraPhoto(e.target.files)}
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-input bg-background px-3 py-4 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
          >
            <Camera className="size-5 text-primary" />
            Fotografo faturën
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-input bg-background px-3 py-4 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
          >
            <FileUp className="size-5 text-primary" />
            Zgjidh skedar
          </button>
        </div>
        <p
          className={
            fileName
              ? "truncate rounded-lg bg-primary/8 px-3 py-2 text-sm font-medium text-primary"
              : "text-xs text-muted-foreground"
          }
        >
          {fileName ? `Zgjedhur: ${fileName}` : "PDF, foto, Word ose Excel, deri në 20MB."}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Shënim (opsionale)</Label>
        <Textarea id="note" name="note" rows={2} />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {uploaded && !state.error && (
        <p className="text-sm text-emerald-600">Dokumenti u dërgua te kontabilisti.</p>
      )}
      <Button type="submit" size="lg" disabled={pending || !fileName} className="w-full">
        {pending ? "Duke ngarkuar..." : "Dërgo"}
      </Button>
    </form>
  );
}
