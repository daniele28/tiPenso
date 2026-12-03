# tiPenso 💌

Web app installabile (PWA) che collega due telefoni: uno manda un messaggio carino,
l'altro riceve una notifica e risponde con una reazione (❤️ 😘 🥰 😂 🤗).
Se la reazione non arriva, la notifica viene **rimandata ogni `RESEND_MINUTES` minuti**
(default 5) fino a `MAX_RESENDS` volte (default 12). Quando l'altro reagisce, il mittente riceve
una notifica con la reazione.

## Perché una web app

Niente App Store, niente chiavi di firma, niente Mac: si apre un link.

- **iPhone (iOS 16.4 o più recente):** apri il link in **Safari** → tasto Condividi →
  **Aggiungi alla schermata Home**. Apri tiPenso dall'icona e consenti le notifiche.
  Senza questo passaggio iOS non consegna le notifiche.
- **Android:** apri il link in Chrome → **Installa app** (o menu ⋮ → Aggiungi a schermata Home).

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

- `web/` — la PWA (da creare): Vite + TypeScript, supabase-js, Service Worker.
  Login anonimo Supabase, niente password. Primo avvio: nome → crea un codice di 6 caratteri
  **oppure** inserisci il codice dell'altro → chat. Pubblicata gratis su GitHub Pages.
- `supabase/migrations/` — tabelle, RLS, funzioni (`create_couple`, `join_couple`,
  `send_message`, `react`, `leave_couple`), trigger e job `pg_cron`.
- `supabase/functions/push/` — invia le notifiche. Oggi usa Firebase (FCM) e va convertita a
  Web Push con chiavi VAPID.

## Stato

Il backend Supabase è scritto ma non ancora configurato. La web app e la conversione della
funzione `push` a Web Push sono il prossimo passo: le istruzioni di configurazione complete
arriveranno con loro.
