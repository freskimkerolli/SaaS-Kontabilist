# Kontabilisti — Multi-tenant SaaS për studio kontabël

Sistem multi-tenant: çdo **studio kontabël (Firm)** ka tenant-in e vet, të izoluar plotësisht
në backend. Studio A nuk mund të shohë asnjë të dhënë të Studios B — as edhe duke hamendësuar
URL-të (kontrollohet në çdo query dhe Server Action, jo vetëm duke fshehur butonat).

Brenda çdo studioje, kontabilisti (rol `ADMIN`) menaxhon klientët e vet. Çdo klient ka portalin
e vet (rol `CLIENT`) ku ngarkon fatura, shpenzime dhe dokumente; kontabilisti i sheh të gjitha
në një panel të vetëm, me një pamje shëndeti të klientëve (🔴 mungojnë dokumente / 🟡 për
shqyrtim / 🟢 në rregull) dhe njoftime kur një klient ngarkon diçka.

## Stack

- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
- PostgreSQL + Prisma
- NextAuth v5 (Credentials) me tre role: `OWNER` (ti, pronari i platformës), `ADMIN`
  (kontabilisti i një studioje), `CLIENT` (klienti i tij)
- Skedarët ruhen si blob-e private në **Vercel Blob** dhe shërbehen përmes një route të
  mbrojtur me autentikim + kontroll tenant-i (`/api/documents/[id]/file`) — route-i i vetëm
  që lexon nga Blob me `BLOB_READ_WRITE_TOKEN`, kurrë s'shpërndahet URL publike

## Si funksionon rrjedha e biznesit

1. Një kontabilist i ri regjistrohet vetë te `/pricing`, me dy mënyra pagese:
   - **Kartë krediti** — Stripe Checkout (redirect server-side). Studioja + admin-i krijohen
     joaktive (`subscriptionStatus: "pending_checkout"`); te Stripe dërgohet vetëm `firmId`, kurrë
     fjalëkalimi. Webhook-u `/api/stripe/webhook` e aktivizon kur `checkout.session.completed`
     konfirmohet, dhe e fshin kur `checkout.session.expired` (pagesë e braktisur).
   - **Transfertë bankare** — llogaria krijohet menjëherë por `active: false`
     (`subscriptionStatus: "pending_bank_transfer"`); kontabilisti sheh detajet e transfertës te
     `/signup/bank-transfer`, por s'mund të kyçet deri sa **ti (Owner)** ta konfirmosh.
2. Alternativisht, ti (Owner) mund të krijosh studion manualisht te `/owner/new` (p.sh. pagesë
   e rregulluar jashtë sistemit) — plotëson emrin e studios, zgjedh paketën, dhe krijon
   kredencialet e para të kyçjes për kontabilistin.
3. **Ti (Owner)** kyçesh te `/owner` — shikon të gjitha studiot kontabël, sa klientë kanë
   kundrejt limitit të paketës, paketën e tyre, dhe statusin e faturimit (Stripe / transfertë
   bankare / manuale). Për regjistrimet me transfertë bankare pritëse, butoni "Konfirmo
   pagesën & aktivizo" e aktivizon llogarinë pasi të verifikosh transfertën.
4. **Kontabilisti** kyçet te `/dashboard` me kredencialet e tij dhe regjistron vetë klientët e
   tij — deri në limitin e paketës (i zbatuar në backend, jo vetëm UI).
5. Nëse dikush ndalon pagesën (ose Stripe njofton anulim abonimi), ti klikon "Çaktivizo" te
   `/owner` — kontabilisti dhe të gjithë klientët e tij nuk mund të kyçen më (kontrollohet në
   `authorize()`, jo thjesht i fshehur).

Tabela `Owner` është krejtësisht e ndarë nga `User`/`Firm` — pronari s'i përket asnjë studioje
dhe s'ka `firmId`, kështu që s'ka rrezik përzierjeje mes rolit tënd dhe atij të kontabilistëve.

## Modeli multi-tenant

- `Firm` — studio kontabël; ka `plan` (Starter/Professional/Enterprise) dhe
  `clientLimit` sipas paketës.
- Çdo `User` (ADMIN ose CLIENT) i përket një `Firm`-i të vetëm (`firmId`).
- Çdo `Client` i përket një `Firm`-i të vetëm (`firmId`).
- **Çdo query/action e administratorit filtron gjithmonë me `firmId = user.firmId`** —
  shih `src/lib/tenant.ts` (funksione `assert*InFirm`) dhe `src/lib/actions/*`. Nëse dikush
  provon të hyjë te një klient/dokument/pagesë e një studioje tjetër (edhe duke ndryshuar
  ID-në në URL), backend-i kthen 404/gabim — jo vetëm që butoni fshihet në UI.
- Krijimi i klientit të ri kontrollohet kundrejt `firm.clientLimit` (paketa e blerë).

## Konfigurimi lokal

1. Kopjo `.env.example` në `.env` dhe plotëso `DATABASE_URL` me lidhjen te PostgreSQL lokale,
   dhe `AUTH_SECRET` me një vlerë të rastësishme (`openssl rand -base64 32`).
   - Për regjistrim vetë-shërbimi me **kartë krediti** (Stripe): shto `STRIPE_SECRET_KEY` nga
     Stripe Dashboard → Developers → API keys (test mode mjafton për zhvillim), pastaj xhiro
     `npm run stripe:setup` për të krijuar produktet/çmimet dhe për të marrë `STRIPE_PRICE_*`.
     `STRIPE_WEBHOOK_SECRET` vjen nga një endpoint webhook te Stripe Dashboard → Developers →
     Webhooks që tregon te `/api/stripe/webhook` (kërkon URL publike — p.sh. `stripe listen`
     lokalisht, ose lidhet kur të kesh domain në prodhim), i regjistruar për eventet
     `checkout.session.completed`, `checkout.session.expired`,
     `customer.subscription.updated`, `customer.subscription.deleted`.
   - Për regjistrim me **transfertë bankare**: plotëso `BANK_TRANSFER_BANK_NAME`,
     `BANK_TRANSFER_HOLDER`, `BANK_TRANSFER_IBAN` (dhe opsionalisht `BANK_TRANSFER_SWIFT`).
2. Krijo databazën dhe ekzekuto migrimet:

   ```bash
   npx prisma migrate dev
   ```

3. (Opsionale) Mbush databazën me të dhëna demo — **2 studio kontabël të izoluara nga njëra-tjetra**:

   ```bash
   npx prisma db seed
   ```

   Kredencialet demo pas seed-it:

   | Roli | Email | Fjalëkalim |
   |---|---|---|
   | **Owner** (pronari, `/owner`) | `freskimkerolli9@gmail.com` | shiko output-in e `npx prisma db seed` |
   | Kontabilisti — Studio ABC (ABC, XYZ, Beta, Delta) | `kontabilisti@example.com` | `admin123` |
   | Klient shembull — ABC SH.P.K. | `abc@example.com` | `klient123` |
   | Kontabilisti — Firma Kontabël B (X1, X2, X3) | `kontabilisti-b@example.com` | `admin123` |
   | Klient shembull — X1 SH.P.K. | `x1@example.com` | `klient123` |

   Provo: kyçu si `kontabilisti@example.com`, hap një klient, kopjo URL-në e detajeve të tij,
   pastaj kyçu si `kontabilisti-b@example.com` dhe ngjit atë URL — do të marrësh 404.

4. Nis serverin e zhvillimit:

   ```bash
   npm run dev
   ```

   Hap [http://localhost:3000](http://localhost:3000).

## Struktura kryesore

- `src/app/dashboard/*` — paneli i kontabilistit, gjithmonë brenda tenant-it të vet (statistika,
  gjendja e klientëve, lista e klientëve, detajet e klientit me tabe dokumente / dokumente që
  mungojnë (kërkesë e shumëfishtë me një klik) / pagesa).
- `src/app/portal/*` — portali i klientit (ngarkim dokumentesh, gjendja e pagesave, kërkesat
  për dokumente që mungojnë).
- `src/lib/actions/*` — Server Actions për të gjitha mutacionet, secila e mbrojtur me kontroll
  roli **dhe** tenant-i.
- `src/lib/tenant.ts` — helpers `assertClientInFirm` / `assertDocumentInFirm` / etj. — pika e
  vetme ku kontrollohet pronësia e një resursi para çdo mutacioni.
- `src/components/notification-bell.tsx` — zilja e njoftimeve (kontabilisti njoftohet kur
  klienti ngarkon dokumente).
- `src/app/owner/*` — paneli yt si pronar platforme (listë studiosh, krijim studioje +
  kontabilisti të parë, ndryshim pakete, aktivizim/çaktivizim).
- `prisma/schema.prisma` — modeli i të dhënave (Owner, Firm, User, Client, Document,
  MissingDocumentRequest, Payment, Notification).
- `prisma/seed.ts` — të dhëna demo: 1 owner + 2 studio.

## Veçoritë e platformës

**Për pronarin e platformës (`/owner`)**
- Statistika: të ardhura mujore të vlerësuara, studio që paguajnë / në provë / joaktive, studio të
  reja sipas muajit (12 muaj), aktiviteti i javës, studiot afër limitit të klientëve.
- Faqe detajesh për çdo studio (`/owner/firms/[id]`): përdoruesit, kyçja e fundit, 2FA, hapësira e
  përdorur, aktiviteti i fundit; aktivizo/çaktivizo, zgjat provën, rivendos fjalëkalimin, fshi.
- **Hyr si kontabilist** (impersonation) me token njëpërdorimësh 60-sekondësh; regjistrohet në audit
  log-un e studios dhe shiriti i verdhë lejon kthimin pa fjalëkalim.

**Për kontabilistët dhe klientët**
- Provë falas 14-ditore pa kartë (`/trial`); bllokohet automatikisht kur skadon.
- Kalendari i afateve tatimore të ATK-së (`/dashboard/deadlines`, `src/lib/tax-deadlines.ts`).
- Leximi i faturave me AI (Claude): furnitori, NUI, numri, data, shumat me/pa TVSH, kategoria
  (`src/lib/ai-extract.ts`). Professional/Enterprise.
- Eksport mujor i faturave për Excel (`/api/reports/documents.csv?month=YYYY-MM`).
- PWA: instalohet në telefon; klientët fotografojnë faturën direkt nga portali.

**Siguria**
- Verifikim me dy hapa (TOTP) për çdo rol, te "Llogaria ime" (`/account`).
- "Ke harruar fjalëkalimin?" me link email-i njëpërdorimësh 1-orësh.
- Kufizim i provave të kyçjes: 5 të pasakta në 15 minuta bllokojnë email-in.
- Çaktivizimi i studios/përdoruesit/klientit vepron menjëherë (kontrollohet në çdo kërkesë).

**Email automatik** (`src/lib/email.ts`, `src/lib/notify.ts`, përmes Resend)
- Mirëseardhje, rivendosje fjalëkalimi, kërkesa për dokumente, udhëzime transferte, aktivizim.
- Punët ditore `/api/cron/daily` (Vercel Cron, `vercel.json`): kujtesa për pagesa të vonuara (çdo 7
  ditë), afate tatimore (7 dhe 1 ditë para), skadimi i provës, pastrimi i token-ave.

### Roadmap
- SMS/Viber, personalizim (logo/ngjyra të studios), API publike.
- Portali i faturimit të Stripe për kontabilistin (pas konfigurimit të Stripe).

## Prodhimi (Vercel)

Projekti është i deployuar në Vercel me:

- **Databaza**: Neon Postgres (Vercel Marketplace) — `DATABASE_URL` provizionohet automatikisht;
  `prisma migrate deploy` xhirohet si pjesë e `npm run build`.
- **Skedarët**: Vercel Blob (store privat) — `BLOB_READ_WRITE_TOKEN` provizionohet automatikisht;
  shih `src/lib/storage.ts`.

Env vars të tjera (`AUTH_SECRET`, `APP_URL`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`,
`ANTHROPIC_API_KEY`, `STRIPE_*`, `BANK_TRANSFER_*`) konfigurohen te
Vercel Dashboard → Settings → Environment Variables (ose `vercel env add`).
