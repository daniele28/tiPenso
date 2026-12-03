// Edge Function "push": invia le notifiche FCM.
// Chiamata solo dal database (trigger e pg_cron), protetta da x-push-secret.
//
// body: { type: "message",  message_id }  -> primo invio al destinatario
//       { type: "reaction", message_id }  -> avvisa il mittente della reazione
//       { type: "resend" }                -> rimanda i messaggi senza reazione
//
// Segreti richiesti (supabase secrets set ...):
//   PUSH_SECRET               stesso valore salvato nel Vault come push_secret
//   FIREBASE_SERVICE_ACCOUNT  JSON del service account Firebase (su una riga)
//   RESEND_MINUTES            ogni quanti minuti rimandare (default 5)
//   MAX_RESENDS               quante volte al massimo rimandare (default 12)
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY sono già disponibili.

import { createClient } from "jsr:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const RESEND_MINUTES = Number(Deno.env.get("RESEND_MINUTES") ?? "5");
const MAX_RESENDS = Number(Deno.env.get("MAX_RESENDS") ?? "12");
const serviceAccount = JSON.parse(Deno.env.get("FIREBASE_SERVICE_ACCOUNT") ?? "{}");

type Message = {
  id: string;
  body: string;
  reaction: string | null;
  notify_count: number;
  sender: { name: string; fcm_token: string | null };
  receiver: { name: string; fcm_token: string | null };
};

const SELECT =
  "id, body, reaction, notify_count, sender:profiles!messages_sender_id_fkey(name, fcm_token), receiver:profiles!messages_receiver_id_fkey(name, fcm_token)";

Deno.serve(async (req) => {
  if (req.headers.get("x-push-secret") !== Deno.env.get("PUSH_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const { type, message_id } = await req.json();

  if (type === "message" || type === "reaction") {
    const { data: msg, error } = await supabase.from("messages").select(SELECT).eq("id", message_id).single();
    if (error || !msg) return new Response("not found", { status: 404 });
    const m = msg as unknown as Message;
    if (type === "message") await notifyReceiver(m, false);
    else await send(m.sender.fcm_token, `${m.receiver.name} ha reagito ${m.reaction}`, `"${m.body}"`, m.id, "reaction");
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
  const title = isReminder ? `${m.sender.name} ti sta ancora pensando 💭` : `${m.sender.name} ti pensa 💌`;
  await send(m.receiver.fcm_token, title, m.body, m.id, "message");
  // Aggiorniamo anche se il token manca, così il cron non riprova a vuoto ogni minuto.
  await supabase
    .from("messages")
    .update({ notify_count: m.notify_count + 1, last_notified_at: new Date().toISOString() })
    .eq("id", m.id);
}

async function send(token: string | null, title: string, body: string, messageId: string, kind: string) {
  if (!token) return;
  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          token,
          notification: { title, body },
          data: { message_id: messageId, kind },
          android: { priority: "high" },
          apns: { payload: { aps: { sound: "default" } } },
        },
      }),
    },
  );
  if (!res.ok) console.error("FCM error", res.status, await res.text());
}

// --- OAuth2 per FCM HTTP v1: JWT firmato con la chiave del service account ---

let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.token;

  const b64url = (data: Uint8Array | string) =>
    btoa(typeof data === "string" ? data : String.fromCharCode(...data))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));

  const pem = (serviceAccount.private_key as string)
    .replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${claims}`)),
  );

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${b64url(signature)}`,
    }),
  });
  const json = await res.json();
  cached = { token: json.access_token, exp: now + json.expires_in };
  return cached.token;
}
