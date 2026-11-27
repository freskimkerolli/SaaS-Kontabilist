// Service worker minimal për instalimin si PWA. Nuk ruan në cache të dhëna private (dokumente,
// pagesa) — çdo kërkesë shkon në rrjet. Kur s'ka internet, shfaq një faqe të thjeshtë offline.
const OFFLINE_HTML = `<!doctype html><html lang="sq"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pa internet</title><body style="font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;background:#f4f4f5;color:#111827"><div style="text-align:center;padding:24px"><h1 style="font-size:20px">Nuk ka lidhje me internetin</h1><p style="color:#6b7280">Kontrollo lidhjen dhe provo përsëri.</p><button onclick="location.reload()" style="margin-top:12px;padding:10px 18px;border-radius:8px;border:0;background:#4f46e5;color:#fff">Provo përsëri</button></div></body></html>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () => new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } })
    )
  );
});
