"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction, type LoginState } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {
    error: null,
  });
  // Fjalëkalimi mbahet në formë (i fshehur) kur kërkohet kodi 2FA, që përdoruesi të mos e rishkruajë.
  const [password, setPassword] = useState("");

  if (state.needsCode) {
    return (
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="email" value={state.email ?? ""} />
        <input type="hidden" name="password" value={password} />
        <div className="space-y-2">
          <Label htmlFor="code">Kodi i verifikimit</Label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            placeholder="123456"
            autoComplete="one-time-code"
            autoFocus
            required
          />
          <p className="text-xs text-muted-foreground">
            Hap aplikacionin authenticator (Google Authenticator, Microsoft Authenticator…) dhe
            shkruaj kodin 6-shifror.
          </p>
        </div>
        {state.error && <p className="text-sm text-destructive">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Duke verifikuar..." : "Verifiko"}
        </Button>
      </form>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="emri@kompania.al"
          defaultValue={state.email}
          required
          autoComplete="email"
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Fjalëkalimi</Label>
          <Link href="/forgot-password" className="text-xs text-muted-foreground hover:text-foreground">
            Ke harruar fjalëkalimin?
          </Link>
        </div>
        <Input
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Duke u kyçur..." : "Kyçu"}
      </Button>
    </form>
  );
}
