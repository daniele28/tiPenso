# tiPenso — riepilogo per Claude

Web app installabile (PWA) che collega due telefoni: uno manda un messaggio carino, l'altro riceve una notifica e risponde con una reazione. Senza reazione la notifica viene rimandata ogni `RESEND_MINUTES` minuti (default 5) fino a `MAX_RESENDS` volte (default 12). Documentazione e conversazione in **italiano**.

Perché una PWA: l'utente non ha un iPhone né un Mac per firmare un'app iOS. La controparte usa un iPhone: apre il link in Safari, la aggiunge alla schermata Home e riceve le notifiche (Web Push, iOS 16.4+). Funziona allo stesso modo su Android.

Fonti: [README.md](README.md) (architettura e configurazione).

## Struttura

| Cartella | Cosa |
| --- | --- |
| `web/` | PWA: Vite + TypeScript, supabase-js (`src/main.ts` schermate, `src/push.ts` iscrizione, `src/logic.ts` logica testata), `public/sw.js`, manifest e icone. Pubblicata su GitHub Pages da `.github/workflows/pages.yml` (sole action ufficiali GitHub) |
| `supabase/migrations/` | Tabelle `couples`, `profiles`, `messages`; RLS; RPC `create_couple`, `join_couple`, `send_message`, `react`, `leave_couple`, `save_push_subscription`, `delete_push_subscription`; tabella `push_subscriptions`; trigger e job `pg_cron` che chiamano la funzione `push` |
| `supabase/functions/push/` | Edge Function Deno: primo invio, reinvii, avviso di reazione. Protetta da `x-push-secret`. `webpush.ts`: cifratura aes128gcm + VAPID con solo WebCrypto |
| `supabase/tests/` | `npm test` (node --test): Web Push verificata contro `http_ece` |
| `.claude/agents/` | Team di agenti (vedi sotto) |

## Concetti chiave

- Login anonimo Supabase: niente account né password. Una coppia = due profili con lo stesso `couple_id`, collegati da un codice di 6 caratteri.
- L'app scrive solo tramite RPC `security definer`; la RLS mostra solo sé stessi, il partner e i messaggi della coppia.
- Notifiche Web Push standard: niente Firebase. La chiave VAPID pubblica sta nella web app, quella privata solo nei secret di Supabase.
- iPhone: notifiche solo con l'app aggiunta alla Home da Safari, permesso chiesto dopo un tocco.
- Segreti mai nel repo: chiave VAPID privata, `PUSH_SECRET`, `.env`.

## Comandi

```bash
cd web && npm install && npm run dev
cd web && npm run build && npm test
cd supabase/tests && npm install && npm test
npx supabase db push                                # migrazioni
npx supabase functions deploy push --no-verify-jwt  # funzione push
```

## Team di agenti

Definiti in `.claude/agents/`: `web-dev` (web/ e pubblicazione), `backend-dev` (supabase/), `reviewer` (sola lettura: sicurezza, RLS, notifiche), `tester` (lancia build e test, modifica solo i test). Flusso tipico: sviluppatore → tester → reviewer.

## Stato attuale (aggiornare a fine lavoro)

- Dicembre 2026: abbandonata l'app Flutter (resta nella storia git, commit `6e8feb0`). PWA scritta in `web/`, funzione `push` convertita a Web Push, workflow GitHub Pages pronto. Build e test passano.
- **Non ancora configurati:** progetto Supabase, chiavi VAPID, secret e variabili, GitHub Pages. La migrazione iniziale non è mai stata applicata, quindi si può ancora correggere.
- Repo `daniele28/tiPenso` **privato**: con account GitHub gratuito Pages richiede il repo pubblico (decisione dell'utente).
- **Mai provata su telefoni veri** né contro un Supabase reale. Reazione direttamente dalla notifica non implementata (iOS non supporta i pulsanti nelle notifiche web).
- Installati sul PC: Node 24, Supabase CLI via `npx`, GitHub CLI (`gh`, non autenticata). Deno non installato.
