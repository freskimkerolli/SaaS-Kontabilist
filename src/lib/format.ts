/** Formatim i njëtrajtshëm i datave në shqip, me orë 24-orëshe (p.sh. 7.12.2026, 14:42). */
export function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString("sq-AL", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string) {
  return new Date(date).toLocaleString("sq-AL", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

/** Ora vetëm (14:42) për mesazhet e sotme, ndryshe data e plotë. */
export function formatChatTime(date: Date | string, now = new Date()) {
  const d = new Date(date);
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString("sq-AL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    : formatDateTime(d);
}

export function formatEuro(amount: number | string | { toString(): string }) {
  return `${Number(amount).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}
