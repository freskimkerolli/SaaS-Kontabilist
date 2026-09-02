"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/actions/clients";

export function NewClientForm() {
  const [state, formAction, pending] = useActionState(createClient, { error: null });

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Emri i klientit / kompanisë</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="companyNumber">NIPT / Numri i biznesit</Label>
          <Input id="companyNumber" name="companyNumber" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contactPerson">Personi i kontaktit</Label>
          <Input id="contactPerson" name="contactPerson" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Telefoni</Label>
          <Input id="phone" name="phone" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email i kontaktit</Label>
          <Input id="email" name="email" type="email" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Shënime</Label>
        <Textarea id="notes" name="notes" rows={3} />
      </div>

      <div className="space-y-4 rounded-lg border p-4">
        <p className="text-sm font-medium">Kredencialet e portalit të klientit</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="loginEmail">Email për kyçje</Label>
            <Input id="loginEmail" name="loginEmail" type="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Fjalëkalimi fillestar</Label>
            <Input id="password" name="password" type="text" required minLength={6} />
          </div>
        </div>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Duke krijuar..." : "Krijo klientin"}
      </Button>
    </form>
  );
}
