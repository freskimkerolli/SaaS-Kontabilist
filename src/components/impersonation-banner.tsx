import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";
import { stopImpersonation } from "@/lib/actions/impersonation";

/** Shfaqet sipër çdo faqeje kur pronari i platformës ka hyrë "si" një kontabilist. */
export async function ImpersonationBanner() {
  const user = await getCurrentUser();
  if (!user?.impersonatorId) return null;

  return (
    <div className="bg-amber-400 text-amber-950 print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 text-sm">
        <span className="flex items-center gap-2">
          <Eye className="size-4" />
          Po e sheh platformën si <strong>{user.name ?? user.email}</strong>. Çdo veprim regjistrohet
          në emër të tij.
        </span>
        <form action={stopImpersonation}>
          <Button type="submit" size="sm" variant="outline" className="border-amber-950/30 bg-amber-50">
            Kthehu te paneli im
          </Button>
        </form>
      </div>
    </div>
  );
}
