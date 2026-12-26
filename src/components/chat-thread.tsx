"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { MessageCircle, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatChatTime } from "@/lib/format";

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
    <div className="flex h-[26rem] flex-col overflow-hidden rounded-xl border bg-muted/30">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {loaded && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MessageCircle className="size-5" />
            </span>
            <p className="text-sm font-medium">Ende s&apos;ka mesazhe</p>
            <p className="text-sm text-muted-foreground">Shkruaj i pari, përgjigja vjen këtu.</p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.mine ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-xs",
                m.mine
                  ? "rounded-br-md bg-primary text-primary-foreground"
                  : "rounded-bl-md bg-background ring-1 ring-border"
              )}
            >
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p
                className={cn(
                  "mt-1 text-right text-[10px]",
                  m.mine ? "text-primary-foreground/70" : "text-muted-foreground"
                )}
              >
                {formatChatTime(m.createdAt)}
              </p>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="flex items-end gap-2 border-t bg-background p-3">
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend(e);
            }
          }}
          rows={1}
          placeholder="Shkruaj një mesazh… (Enter për ta dërguar)"
          className="max-h-32 min-h-10 flex-1 resize-none"
        />
        <Button type="submit" size="lg" disabled={isPending} aria-label="Dërgo mesazhin">
          <SendHorizontal className="size-4" />
          <span className="hidden sm:inline">Dërgo</span>
        </Button>
      </form>
      {error && <p className="bg-background px-3 pb-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}
