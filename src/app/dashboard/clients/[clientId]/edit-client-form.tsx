"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateClient, type ActionState } from "@/lib/actions/clients";

type EditableClient = {
  id: string;
  name: string;
  companyNumber: string | null;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
};

export function EditClientForm({ client }: { client: EditableClient }) {
  const boundAction = updateClient.bind(null, client.id) as (
    state: ActionState,
    formData: FormData
  ) => Promise<ActionState>;
  const [state, formAction, pending] = useActionState(boundAction, { error: null });

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Emri i klientit / kompanisë</Label>
          <Input id="name" name="name" defaultValue={client.name} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="companyNumber">NIPT / Numri i biznesit</Label>
          <Input id="companyNumber" name="companyNumber" defaultValue={client.companyNumber ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contactPerson">Personi i kontaktit</Label>
          <Input id="contactPerson" name="contactPerson" defaultValue={client.contactPerson ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Telefoni</Label>
          <Input id="phone" name="phone" defaultValue={client.phone ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email i kontaktit</Label>
          <Input id="email" name="email" type="email" defaultValue={client.email ?? ""} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Shënime</Label>
        <Textarea id="notes" name="notes" rows={3} defaultValue={client.notes ?? ""} />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Duke ruajtur..." : "Ruaj ndryshimet"}
      </Button>
    </form>
  );
}
