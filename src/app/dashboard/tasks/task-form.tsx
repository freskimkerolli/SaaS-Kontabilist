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
import { createTask } from "@/lib/actions/tasks";

export function TaskForm({ clients }: { clients: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createTask, { error: null });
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
      <p className="text-sm font-medium">Detyrë e re</p>
      <div className="space-y-1.5">
        <Label htmlFor="title">Titulli</Label>
        <Input id="title" name="title" placeholder="p.sh. Deklarata e TVSH-së" required />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="dueDate">Afati (opsionale)</Label>
          <Input id="dueDate" name="dueDate" type="date" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="clientId">Klienti (opsionale)</Label>
          <Select name="clientId">
            <SelectTrigger id="clientId" className="w-full">
              <SelectValue placeholder="E përgjithshme (pa klient)" />
            </SelectTrigger>
            <SelectContent>
              {clients.map((client) => (
                <SelectItem key={client.id} value={client.id}>
                  {client.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="description">Shënim (opsionale)</Label>
        <Textarea id="description" name="description" rows={2} />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Duke shtuar..." : "Shto detyrën"}
      </Button>
    </form>
  );
}
