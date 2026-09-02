"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { inviteStaffMember } from "@/lib/actions/staff";

export function NewStaffForm({ allowRestrictedRole }: { allowRestrictedRole: boolean }) {
  const [state, formAction, pending] = useActionState(inviteStaffMember, { error: null });

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Emri</Label>
        <Input id="name" name="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email për kyçje</Label>
        <Input id="email" name="email" type="email" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Fjalëkalimi fillestar</Label>
        <Input id="password" name="password" type="text" required minLength={6} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="staffRole">Roli</Label>
        {allowRestrictedRole ? (
          <Select name="staffRole" defaultValue="MEMBER">
            <SelectTrigger id="staffRole" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MEMBER">Anëtar i kufizuar (pa qasje te stafi/audit log)</SelectItem>
              <SelectItem value="OWNER">Pronar (qasje e plotë, si ti)</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <>
            <input type="hidden" name="staffRole" value="OWNER" />
            <p className="text-xs text-muted-foreground">
              Paketa Starter mbështet vetëm role bazë — çdo anëtar ka qasje të plotë si ti.
              Rolet e kufizuara kërkojnë paketën Professional ose Enterprise.
            </p>
          </>
        )}
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Duke krijuar..." : "Shto anëtarin"}
      </Button>
    </form>
  );
}
