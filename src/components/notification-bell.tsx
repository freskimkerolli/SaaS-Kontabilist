import { Bell } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { markAllNotificationsRead } from "@/lib/actions/notifications";
import { formatDateTime } from "@/lib/format";

export async function NotificationBell({ firmId }: { firmId: string }) {
  const [unreadCount, notifications] = await Promise.all([
    prisma.notification.count({ where: { firmId, readAt: null } }),
    prisma.notification.findMany({
      where: { firmId },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { client: true },
    }),
  ]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative")}
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white ring-2 ring-background">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-1.5 py-1">
          <span className="text-xs font-medium text-muted-foreground">Njoftimet</span>
          {unreadCount > 0 && (
            <form action={markAllNotificationsRead}>
              <button type="submit" className="text-xs text-muted-foreground hover:text-foreground">
                Shëno të gjitha si të lexuara
              </button>
            </form>
          )}
        </div>
        <DropdownMenuSeparator />
        {notifications.length === 0 && (
          <p className="px-1.5 py-2 text-sm text-muted-foreground">Nuk ka njoftime ende.</p>
        )}
        {notifications.map((n) => (
          <DropdownMenuItem
            key={n.id}
            render={
              <Link href={n.clientId ? `/dashboard/clients/${n.clientId}` : "/dashboard"} />
            }
            className="flex-col items-start gap-0.5 whitespace-normal"
          >
            <span className={n.readAt ? "text-muted-foreground" : "font-medium"}>
              {n.message}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatDateTime(n.createdAt)}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
