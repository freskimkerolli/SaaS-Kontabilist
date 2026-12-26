import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { completeTask, deleteTask, reopenTask } from "@/lib/actions/tasks";
import { TaskForm } from "./task-form";

export default async function TasksPage() {
  const admin = await requireAdmin();
  const now = new Date();

  const [clients, tasks] = await Promise.all([
    prisma.client.findMany({
      where: { firmId: admin.firmId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.task.findMany({
      where: { firmId: admin.firmId },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
      include: { client: { select: { name: true } } },
    }),
  ]);

  const pending = tasks.filter((t) => t.status === "PENDING");
  const done = tasks.filter((t) => t.status === "DONE");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">Afate & detyra ({pending.length})</h1>
        <p className="text-sm text-muted-foreground">
          Detyra të përgjithshme të studios ose të lidhura me një klient specifik.
        </p>
      </div>

      <TaskForm clients={clients} />

      <Card>
        <CardContent className="p-0">
          {tasks.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">Ende s&apos;ka detyra.</p>
          ) : (
            <ul className="divide-y">
              {[...pending, ...done].map((task) => {
                const overdue =
                  task.status === "PENDING" && task.dueDate && task.dueDate < now;
                return (
                  <li key={task.id} className="flex items-center justify-between gap-4 p-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <p
                          className={
                            task.status === "DONE"
                              ? "text-sm text-muted-foreground line-through"
                              : "text-sm font-medium"
                          }
                        >
                          {task.title}
                        </p>
                        {task.client && <Badge variant="outline">{task.client.name}</Badge>}
                        {overdue && <Badge variant="destructive">Vonuar</Badge>}
                      </div>
                      {task.description && (
                        <p className="text-xs text-muted-foreground">{task.description}</p>
                      )}
                      {task.dueDate && (
                        <p className="text-xs text-muted-foreground">
                          Afati: {task.dueDate.toLocaleDateString("sq-AL")}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {task.status === "PENDING" ? (
                        <form
                          action={async () => {
                            "use server";
                            await completeTask(task.id);
                          }}
                        >
                          <Button type="submit" size="sm" variant="outline">
                            Përfundo
                          </Button>
                        </form>
                      ) : (
                        <form
                          action={async () => {
                            "use server";
                            await reopenTask(task.id);
                          }}
                        >
                          <Button type="submit" size="sm" variant="outline">
                            Rihap
                          </Button>
                        </form>
                      )}
                      <form
                        action={async () => {
                          "use server";
                          await deleteTask(task.id);
                        }}
                      >
                        <Button type="submit" size="sm" variant="ghost">
                          Fshi
                        </Button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
