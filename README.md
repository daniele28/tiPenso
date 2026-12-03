# tiPenso 💌

App mobile (Flutter, Android + iOS) che collega due telefoni: uno manda un messaggio carino,
l'altro riceve una notifica e risponde con una reazione (❤️ 😘 🥰 😂 🤗).
Se la reazione non arriva, la notifica viene **rimandata ogni `RESEND_MINUTES` minuti**
(default 5) fino a `MAX_RESENDS` volte (default 12). Quando l'altro reagisce, il mittente riceve
una notifica con la reazione.

## Come funziona

```
app A ──send_message()──▶ Supabase (tabella messages)
                              │ trigger on insert
                              ▼
                        Edge Function "push" ──FCM──▶ app B (notifica)
                              ▲
             pg_cron ogni minuto: messaggi senza reazione da > N minuti → rimanda

app B ──react()──▶ messages.reacted_at = now()  → stop reinvii, notifica ad A
```

- `app/` — app Flutter. Login anonimo Supabase, niente password.
  Primo avvio: nome → crea codice di 6 caratteri **oppure** inserisci il codice dell'altro → chat.
- `supabase/migrations/` — tabelle, RLS, funzioni (`create_couple`, `join_couple`,
  `send_message`, `react`, `leave_couple`), trigger e job `pg_cron`.
- `supabase/functions/push/` — invia le notifiche tramite Firebase Cloud Messaging (API HTTP v1).

Firebase serve **solo** per consegnare le notifiche push (FCM è gratuito, non serve il piano Blaze).

## Configurazione (una volta sola)

### 1. Supabase
1. Crea un progetto su supabase.com.
2. *Authentication → Sign In / Providers*: abilita **Allow anonymous sign-ins**.
3. *Database → Extensions*: verifica che `pg_net` e `pg_cron` siano disponibili (la migrazione li abilita).
4. Esegui la migrazione: incolla `supabase/migrations/20261203000000_init.sql` nel *SQL Editor*,
   oppure con la CLI: `npx supabase link --project-ref <ref>` e `npx supabase db push`.
5. Scegli una stringa segreta lunga a caso (es. `openssl rand -hex 32`) e salvala nel Vault
   insieme all'URL del progetto (SQL Editor):
   ```sql
   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
   select vault.create_secret('<la-tua-stringa-segreta>', 'push_secret');
   ```

### 2. Firebase (solo per le notifiche)
1. Crea un progetto su console.firebase.google.com.
2. Collega l'app Flutter (genera `google-services.json` / `GoogleService-Info.plist` e configura Gradle):
   ```
   dart pub global activate flutterfire_cli
   cd app
   flutterfire configure --platforms=android,ios
   ```
3. *Impostazioni progetto → Account di servizio → Genera nuova chiave privata*: scarica il JSON.
4. Per iOS: carica la chiave APNs (.p8) in *Impostazioni progetto → Cloud Messaging* e in Xcode
   attiva le capability **Push Notifications** e **Background Modes → Remote notifications**.

### 3. Edge Function
```
npx supabase secrets set PUSH_SECRET=<la-tua-stringa-segreta>
npx supabase secrets set FIREBASE_SERVICE_ACCOUNT="$(cat service-account.json | tr -d '\n')"
npx supabase secrets set RESEND_MINUTES=5 MAX_RESENDS=12
npx supabase functions deploy push --no-verify-jwt
```
`--no-verify-jwt` serve perché la funzione è chiamata dal database: è protetta da `x-push-secret`.

### 4. Avvia l'app
Prendi URL e *publishable key* (o la vecchia anon key) da *Project Settings → API*:
```
cd app
flutter run --dart-define=SUPABASE_URL=https://<ref>.supabase.co --dart-define=SUPABASE_PUBLISHABLE_KEY=<chiave>
```
Le notifiche push vanno provate su **telefoni veri** (o emulatore Android con Google Play).

## Personalizzare
- Messaggi rapidi e reazioni: `app/lib/screens/chat_screen.dart` (`quickMessages`, `reactions`).
- Testi delle notifiche: `notifyReceiver()` in `supabase/functions/push/index.ts`.
- Intervallo e numero di reinvii: segreti `RESEND_MINUTES` / `MAX_RESENDS` (il cron gira ogni minuto).
