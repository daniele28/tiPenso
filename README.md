# tiPenso 💌

Web app installabile (PWA) che collega due telefoni: uno manda un messaggio carino,
l'altro riceve una notifica e risponde con una reazione (❤️ 😘 🥰 😂 🤗).
Se la reazione non arriva, la notifica viene **rimandata ogni `RESEND_MINUTES` minuti**
(default 5) fino a `MAX_RESENDS` volte (default 12). Quando l'altro reagisce, il mittente riceve
una notifica con la reazione.

## Installarla sul telefono

Niente App Store, niente chiavi di firma: si apre un link.

- **iPhone (iOS 16.4 o più recente):** apri il link in **Safari** → tasto Condividi →
  **Aggiungi alla schermata Home**. Apri tiPenso dall'icona e tocca **Attiva** sulle notifiche.
  Senza questo passaggio iOS non consegna le notifiche (l'app lo spiega da sola).
- **Android:** apri il link in Chrome → **Installa app** (o menu ⋮ → Aggiungi a schermata Home)
  e attiva le notifiche.

Poi: nome → un telefono crea il codice di 6 caratteri, l'altro lo inserisce → chat.

## Come funziona

```
web app A ──send_message()──▶ Supabase (tabella messages)
                                  │ trigger on insert
                                  ▼
                            Edge Function "push" ──Web Push──▶ telefono B (notifica)
                                  ▲
             pg_cron ogni minuto: messaggi senza reazione da > N minuti → rimanda

web app B ──react()──▶ messages.reacted_at = now()  → stop reinvii, notifica ad A
```

| Cartella | Cosa |
| --- | --- |
| `web/` | La PWA: Vite + TypeScript, supabase-js, Service Worker (`public/sw.js`), manifest e icone. Login anonimo, niente password |
| `supabase/migrations/` | Tabelle, RLS, funzioni (`create_couple`, `join_couple`, `send_message`, `react`, `leave_couple`, `save_push_subscription`, `delete_push_subscription`), trigger e job `pg_cron` |
| `supabase/functions/push/` | Invia le notifiche Web Push con chiavi VAPID (`webpush.ts`, solo WebCrypto, nessuna libreria) |
| `supabase/tests/` | Test della cifratura Web Push contro l'implementazione di riferimento `http_ece` |
| `.github/workflows/pages.yml` | Pubblica `web/` su GitHub Pages a ogni push su `main` |

Non serve Firebase: le notifiche usano lo standard Web Push, gestito da Apple su iPhone e da Google su Android.

## Configurazione (una volta sola)

### 1. Chiavi VAPID
```powershell
cd web
npm install
npm run vapid
```
Stampa `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY`. La pubblica va nella web app e su Supabase;
la **privata solo su Supabase** (passo 3): non scriverla in nessun file del repo.

### 2. Supabase
1. Crea un progetto su supabase.com (regione consigliata: Central EU).
2. *Authentication → Sign In / Providers*: abilita **Allow anonymous sign-ins**.
3. Accedi dalla CLI e collega la cartella (la password del database la scrivi tu):
   ```powershell
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```
   (In alternativa incolla `supabase/migrations/20261203000000_init.sql` nel *SQL Editor*.)
4. Scegli una stringa segreta lunga a caso per `PUSH_SECRET` e salvala nel Vault con l'URL del
   progetto (*SQL Editor*):
   ```sql
   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
   select vault.create_secret('<stringa-segreta>', 'push_secret');
   ```

### 3. Funzione push
```powershell
npx supabase secrets set PUSH_SECRET=<stringa-segreta> VAPID_PUBLIC_KEY=<pubblica> VAPID_PRIVATE_KEY=<privata>
npx supabase secrets set APP_URL=https://daniele28.github.io/tiPenso/ VAPID_SUBJECT=https://daniele28.github.io/tiPenso/
npx supabase secrets set RESEND_MINUTES=5 MAX_RESENDS=12
npx supabase functions deploy push --no-verify-jwt
```
`--no-verify-jwt` serve perché la funzione è chiamata dal database: è protetta da `x-push-secret`.

### 4. GitHub Pages
1. Il repo deve poter usare Pages: con un account GitHub gratuito il repo va reso **pubblico**
   (non contiene segreti); con GitHub Pro può restare privato.
2. *Settings → Pages → Build and deployment → Source*: **GitHub Actions**.
3. *Settings → Secrets and variables → Actions → Variables*: crea `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_PUBLISHABLE_KEY` (da *Project Settings → API* di Supabase) e
   `VITE_VAPID_PUBLIC_KEY`. Sono valori pubblici: finiscono comunque nel codice dell'app.
4. *Actions → Pubblica web app → Run workflow* (poi parte da solo a ogni push su `main` che tocca `web/`).

L'app sarà su `https://daniele28.github.io/tiPenso/`: è il link da mandare all'altra persona.

## Sviluppo

```powershell
cd web
copy .env.example .env.local   # e compila i valori
npm run dev                    # http://localhost:5173
npm run build
npm test
```
```powershell
cd supabase/tests
npm install
npm test
```
Le notifiche vanno provate dall'indirizzo pubblicato (HTTPS) su telefoni veri.

## Personalizzare
- Messaggi rapidi e reazioni: `web/src/logic.ts` (`quickMessages`, `reactions`).
- Testi delle notifiche: `notifyReceiver()` in `supabase/functions/push/index.ts`.
- Intervallo e numero di reinvii: segreti `RESEND_MINUTES` / `MAX_RESENDS` (il cron gira ogni minuto).
- Icone: `web/scripts/make-icons.mjs`, poi `npm run icons`.
