// Edge Function "push": invia le notifiche Web Push.
// Chiamata solo dal database (trigger e pg_cron), protetta da x-push-secret.
//
// body: { type: "message",  message_id }  -> primo invio al destinatario
//       { type: "reaction", message_id }  -> avvisa il mittente della reazione
//       { type: "resend" }                -> rimanda i messaggi senza reazione
//
// Segreti richiesti (npx supabase secrets set ...):
//   PUSH_SECRET        stesso valore salvato nel Vault come push_secret
//   VAPID_PUBLIC_KEY   chiave pubblica VAPID (la stessa della web app)
//   VAPID_PRIVATE_KEY  chiave privata VAPID (mai nel repo)
//   VAPID_SUBJECT      mailto:... oppure l'indirizzo https della web app
//   APP_URL            indirizzo della web app, aperto al tocco della notifica
//   RESEND_MINUTES     ogni quanti minuti rimandare (default 5)
//   MAX_RESENDS        quante volte al massimo rimandare (default 12)
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY sono già disponibili.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { sendWebPush, type Subscription, type Vapid } from "./webpush.ts";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const RESEND_MINUTES = Number(Deno.env.get("RESEND_MINUTES") ?? "5");
const MAX_RESENDS = Number(Deno.env.get("MAX_RESENDS") ?? "12");
const APP_URL = Deno.env.get("APP_URL") ?? "/";
const vapid: Vapid = {
  publicKey: Deno.env.get("VAPID_PUBLIC_KEY") ?? "",
  privateKey: Deno.env.get("VAPID_PRIVATE_KEY") ?? "",
  subject: Deno.env.get("VAPID_SUBJECT") ?? APP_URL,
};

type Message = {
  id: string;
  body: string;
  reaction: string | null;
  notify_count: number;
  sender_id: string;
  receiver_id: string;
  sender: { name: string };
  receiver: { name: string };
};

const SELECT =
  "id, body, reaction, notify_count, sender_id, receiver_id, sender:profiles!messages_sender_id_fkey(name), receiver:profiles!messages_receiver_id_fkey(name)";

Deno.serve(async (req) => {
  if (req.headers.get("x-push-secret") !== Deno.env.get("PUSH_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const { type, message_id } = await req.json();

  if (type === "message" || type === "reaction") {
    const { data: msg, error } = await supabase.from("messages").select(SELECT).eq("id", message_id).single();
    if (error || !msg) return new Response("not found", { status: 404 });
    const m = msg as unknown as Message;
    if (type === "message") {
      await notifyReceiver(m, false);
    } else {
      await notifyUser(m.sender_id, {
        title: `${m.receiver.name} ha reagito ${m.reaction}`,
        body: `"${m.body}"`,
        tag: `reaction-${m.id}`,
        url: APP_URL,
      });
    }
    return new Response("ok");
  }

  if (type === "resend") {
    const cutoff = new Date(Date.now() - RESEND_MINUTES * 60_000).toISOString();
    const { data, error } = await supabase
      .from("messages")
      .select(SELECT)
      .is("reacted_at", null)
      .lt("last_notified_at", cutoff)
      .lt("notify_count", MAX_RESENDS + 1)
      .limit(100);
    if (error) return new Response(error.message, { status: 500 });
    for (const m of data as unknown as Message[]) await notifyReceiver(m, true);
    return new Response(`resent ${data.length}`);
  }

  return new Response("bad request", { status: 400 });
});

async function notifyReceiver(m: Message, isReminder: boolean) {
  await notifyUser(m.receiver_id, {
    title: isReminder ? `${m.sender.name} ti sta ancora pensando 💭` : `${m.sender.name} ti pensa 💌`,
    body: m.body,
    tag: `message-${m.id}`, // i promemoria sostituiscono la notifica precedente dello stesso messaggio
    url: APP_URL,
  });
  // Aggiorniamo anche senza iscrizioni, così il cron non riprova a vuoto ogni minuto.
  await supabase
    .from("messages")
    .update({ notify_count: m.notify_count + 1, last_notified_at: new Date().toISOString() })
    .eq("id", m.id);
}

async function notifyUser(userId: string, data: Record<string, string>) {
  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("user_id", userId);
  for (const sub of (subs ?? []) as Subscription[]) {
    try {
      const status = await sendWebPush(sub, data, vapid);
      if (status === 404 || status === 410) {
        await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      }
    } catch (e) {
      console.error("invio fallito", sub.endpoint, e);
    }
  }
}
