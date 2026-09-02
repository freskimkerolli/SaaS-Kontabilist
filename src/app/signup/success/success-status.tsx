"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkSignupStatus } from "@/lib/actions/signup-status";

export function SuccessStatus({ email }: { email: string }) {
  const [status, setStatus] = useState<"checking" | "ready" | "timeout">("checking");

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    async function poll() {
      const result = await checkSignupStatus(email);
      if (cancelled) return;
      if (result.ready) {
        setStatus("ready");
        return;
      }
      attempts += 1;
      if (attempts >= 10) {
        setStatus("timeout");
        return;
      }
      setTimeout(poll, 2000);
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [email]);

  if (status === "checking") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
        <p className="text-muted-foreground">Duke aktivizuar llogarinë tënde...</p>
      </div>
    );
  }

  if (status === "ready") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle2 className="size-10 text-emerald-600" />
        <p className="font-medium">Llogaria u aktivizua!</p>
        <p className="text-sm text-muted-foreground">
          Kyçu me email-in dhe fjalëkalimin që zgjodhe{email ? ` (${email})` : ""}.
        </p>
        <Button render={<Link href="/login" />} nativeButton={false}>
          Kyçu tani
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <p className="text-muted-foreground">
        Pagesa u konfirmua, por aktivizimi po vonon pak më shumë se zakonisht.
      </p>
      <Button variant="outline" render={<Link href="/login" />} nativeButton={false}>
        Provo të kyçesh
      </Button>
    </div>
  );
}
