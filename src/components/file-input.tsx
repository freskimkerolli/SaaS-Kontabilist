"use client";

import { useRef, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Zgjedhës skedari në shqip, në vend të butonit "Choose File / No file chosen" të browser-it.
 * Input-i i vërtetë mbetet në formë (name/required), kështu që punon me Server Actions.
 */
export function FileInput({
  name = "file",
  accept,
  required,
  placeholder = "Zgjidh skedarin",
  className,
  onChange,
}: {
  name?: string;
  accept?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
  onChange?: (file: File | null) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <div className={cn("relative min-w-0", className)}>
      <input
        ref={ref}
        name={name}
        type="file"
        accept={accept}
        required={required}
        className="peer sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          setFileName(file?.name ?? null);
          onChange?.(file);
        }}
      />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className={cn(
          "flex h-9 w-full min-w-0 items-center gap-2 rounded-lg border border-dashed px-3 text-sm shadow-xs transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
          fileName
            ? "border-primary/40 bg-primary/5 text-foreground"
            : "border-input bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
        )}
      >
        <Paperclip className="size-4 shrink-0" />
        <span className="truncate">{fileName ?? placeholder}</span>
      </button>
      {fileName && (
        <button
          type="button"
          aria-label="Hiq skedarin"
          onClick={() => {
            if (ref.current) ref.current.value = "";
            setFileName(null);
            onChange?.(null);
          }}
          className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
