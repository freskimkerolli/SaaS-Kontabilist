"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type ChatMessage = {
  id: string;
  body: string;
  senderRole: "ADMIN" | "CLIENT";
  mine: boolean;
  createdAt: string;
};

const POLL_INTERVAL_MS = 4000;

export function ChatThread({ clientId }: { clientId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchMessages() {
      try {
        const res = await fetch(`/api/messages/${clientId}`, { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) {
          setMessages(data.messages);
          setLoaded(true);
        }
      } catch {
        // heshtazi anashkalo dështimet e polling-ut
      }
    }

    fetchMessages();
    const interval = setInterval(fetchMessages, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [clientId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setError(null);
    setDraft("");

    startTransition(async () => {
      const res = await fetch(`/api/messages/${clientId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) {
        setError("Mesazhi nuk u dërgua. Provo përsëri.");
        setDraft(body);
        return;
      }
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
    });
  }

  return (
    <div className="flex h-[28rem] flex-col rounded-lg border">
      <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto p-3">
        {loaded && messages.length === 0 && (
          <p className="text-sm text-muted-foreground">Ende s&apos;ka mesazhe. Shkruaj i pari.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.mine ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[75%] rounded-lg px-3 py-2 text-sm",
                m.mine ? "bg-primary text-primary-foreground" : "bg-muted"
              )}
            >
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p
                className={cn(
                  "mt-1 text-[10px]",
                  m.mine ? "text-primary-foreground/70" : "text-muted-foreground"
                )}
              >
                {new Date(m.createdAt).toLocaleString("sq-AL", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </p>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="flex items-end gap-2 border-t p-3">
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend(e);
            }
          }}
          placeholder="Shkruaj një mesazh…"
          className="min-h-10 flex-1 resize-none"
        />
        <Button type="submit" disabled={isPending || !draft.trim()}>
          Dërgo
        </Button>
      </form>
      {error && <p className="px-3 pb-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}
