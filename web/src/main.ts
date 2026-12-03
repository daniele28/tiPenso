import "./style.css";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { h, toast } from "./dom";
import {
  formatTime,
  isValidCode,
  normalizeCode,
  pendingText,
  quickMessages,
  reactions,
  type Message,
} from "./logic";
import { disablePush, enablePush, pushState, refreshSubscription, registerServiceWorker, type PushState } from "./push";
import { configured, db } from "./supabase";

type Profile = { id: string; name: string; couple_id: string | null };

const app = document.getElementById("app")!;

const state = {
  me: "",
  profile: null as Profile | null,
  partner: null as Profile | null,
  code: "",
  messages: [] as Message[],
  push: "unsupported" as PushState,
};

let screen = ""; // schermata mostrata: si ridisegna tutto solo quando cambia
let channel: RealtimeChannel | null = null;
let chatList: HTMLElement | null = null;
let pushBanner: HTMLElement | null = null;
let title: HTMLElement | null = null;

// ---------------------------------------------------------------------------
// Dati
// ---------------------------------------------------------------------------

function errorText(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
}

async function rpc(fn: string, params?: Record<string, unknown>) {
  const { error } = await db.rpc(fn, params);
  if (error) {
    toast(error.message);
    throw error;
  }
}

async function load() {
  const { data: profile } = await db.from("profiles").select("id, name, couple_id").eq("id", state.me).maybeSingle();
  state.profile = profile;
  state.partner = null;
  state.messages = [];
  state.code = "";

  const coupleId = profile?.couple_id;
  if (coupleId) {
    const [members, messages, couple] = await Promise.all([
      db.from("profiles").select("id, name, couple_id").eq("couple_id", coupleId),
      db.from("messages").select("*").eq("couple_id", coupleId).order("created_at", { ascending: false }).limit(200),
      db.from("couples").select("code").eq("id", coupleId).maybeSingle(),
    ]);
    state.partner = (members.data ?? []).find((p) => p.id !== state.me) ?? null;
    state.messages = messages.data ?? [];
    state.code = couple.data?.code ?? "";
  }
  subscribeRealtime(coupleId ?? null);
}

let subscribedTo: string | null | undefined;

function subscribeRealtime(coupleId: string | null) {
  if (subscribedTo === coupleId) return;
  subscribedTo = coupleId;
  if (channel) db.removeChannel(channel);
  channel = db.channel(`tipenso-${state.me}`);
  channel.on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, refresh);
  if (coupleId) {
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "messages", filter: `couple_id=eq.${coupleId}` },
      refresh,
    );
  }
  channel.subscribe();
}

let refreshing: Promise<void> | null = null;
async function refresh() {
  // Più eventi ravvicinati: un solo ricaricamento alla volta.
  refreshing ??= load()
    .then(render)
    .catch((e) => console.error(e))
    .finally(() => (refreshing = null));
  return refreshing;
}

// ---------------------------------------------------------------------------
// Schermate
// ---------------------------------------------------------------------------

function render() {
  const next = !state.profile
    ? "name"
    : !state.profile.couple_id
      ? "pair"
      : !state.partner
        ? `waiting:${state.code}`
        : "chat";

  if (next !== screen) {
    screen = next;
    chatList = pushBanner = title = null;
    app.replaceChildren(
      next === "name" ? nameScreen() : next === "pair" ? pairScreen() : next === "chat" ? chatScreen() : waitingScreen(),
    );
  }
  if (screen === "chat") updateChat();
}

function nameScreen() {
  const input = h("input", { attrs: { placeholder: "Il tuo nome", maxlength: "30", autocomplete: "given-name" } });
  const save = async () => {
    const name = input.value.trim();
    if (!name) return input.focus();
    const { error } = await db.from("profiles").insert({ id: state.me, name });
    if (error) return toast(error.message);
    await refresh();
  };
  input.addEventListener("keydown", (e) => e.key === "Enter" && save());
  setTimeout(() => input.focus());
  return h(
    "main",
    { class: "center" },
    h("div", { class: "big-emoji" }, "💌"),
    h("h1", {}, "Come ti chiami?"),
    h("p", { class: "muted" }, "Lo vedrà l'altra persona nelle notifiche."),
    input,
    h("button", { class: "primary", onClick: save }, "Continua"),
  );
}

function pairScreen() {
  const input = h("input", {
    class: "code-input",
    attrs: { placeholder: "CODICE", maxlength: "6", autocapitalize: "characters", autocomplete: "off" },
  });
  input.addEventListener("input", () => (input.value = normalizeCode(input.value)));
  const join = async () => {
    const code = normalizeCode(input.value);
    if (!isValidCode(code)) return toast("Il codice ha 6 caratteri");
    await rpc("join_couple", { p_code: code });
    await refresh();
  };
  input.addEventListener("keydown", (e) => e.key === "Enter" && join());
  return h(
    "main",
    { class: "center" },
    h("h1", {}, `Ciao ${state.profile!.name}!`),
    h("p", {}, "Collega il telefono dell'altra persona."),
    h("p", { class: "muted" }, "Sei il primo? Crea un codice e passalo all'altro telefono."),
    h("button", { class: "primary", onClick: async () => (await rpc("create_couple"), refresh()) }, "❤️ Crea codice"),
    h("div", { class: "divider" }, "oppure"),
    h("p", { class: "muted" }, "Hai ricevuto un codice? Inseriscilo qui."),
    input,
    h("button", { class: "secondary", onClick: join }, "Collegati"),
  );
}

function waitingScreen() {
  return h(
    "main",
    { class: "center" },
    h("p", {}, "Inserisci questo codice sull'altro telefono"),
    h("div", { class: "code" }, state.code || "······"),
    h(
      "button",
      {
        class: "secondary",
        onClick: async () => {
          const link = location.href.split("#")[0];
          const text = `Installa tiPenso: ${link}\nPoi inserisci il codice ${state.code}`;
          if (navigator.share) await navigator.share({ text }).catch(() => {});
          else await navigator.clipboard.writeText(text).then(() => toast("Copiato!"));
        },
      },
      "Condividi link e codice",
    ),
    h("div", { class: "spinner" }),
    h("p", { class: "muted" }, "In attesa che si colleghi…"),
    h("button", { class: "link", onClick: leave }, "Annulla"),
  );
}

async function leave() {
  if (!confirm("Scollegarsi? Non riceverai più messaggi da questa persona.")) return;
  await rpc("leave_couple");
  await refresh();
}

async function send(text: string, input?: HTMLTextAreaElement) {
  const body = text.trim();
  if (!body) return;
  await rpc("send_message", { p_body: body });
  if (input) input.value = "";
  await refresh();
}

function chatScreen() {
  title = h("h1", {});
  pushBanner = h("div", { class: "banner-slot" });
  chatList = h("div", { class: "messages" });

  const input = h("textarea", { attrs: { placeholder: "Scrivi qualcosa di carino…", maxlength: "500", rows: "1" } });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input.value, input);
    }
  });

  return h(
    "div",
    { class: "chat" },
    h(
      "header",
      {},
      title,
      h("button", { class: "link", onClick: leave }, "Scollega"),
    ),
    pushBanner,
    chatList,
    h(
      "div",
      { class: "chips" },
      ...quickMessages.map((q) => h("button", { class: "chip", onClick: () => send(q) }, q)),
    ),
    h(
      "form",
      { class: "composer" },
      input,
      h("button", { class: "send", onClick: (e) => (e.preventDefault(), send(input.value, input)) }, "➤"),
    ),
  );
}

function updateChat() {
  title!.textContent = `${state.partner!.name} 💕`;
  renderPushBanner();

  if (state.messages.length === 0) {
    chatList!.replaceChildren(h("p", { class: "empty" }, "Manda il primo pensiero 💌"));
    return;
  }
  chatList!.replaceChildren(...state.messages.map(bubble));
}

function bubble(m: Message) {
  const mine = m.sender_id === state.me;
  let footer: HTMLElement;
  if (m.reaction) {
    footer = h("div", { class: "reaction" }, m.reaction);
  } else if (mine) {
    footer = h("div", { class: "pending" }, pendingText(m.notify_count));
  } else {
    footer = h(
      "div",
      { class: "react-row" },
      ...reactions.map((r) =>
        h("button", { onClick: async () => (await rpc("react", { p_message_id: m.id, p_reaction: r }), refresh()) }, r),
      ),
    );
  }
  return h(
    "div",
    { class: `bubble ${mine ? "mine" : "theirs"}${!mine && !m.reaction ? " unread" : ""}` },
    h("div", { class: "body" }, m.body),
    footer,
    h("div", { class: "time" }, formatTime(m.created_at)),
  );
}

function renderPushBanner() {
  const slot = pushBanner!;
  const banner = (cls: string, ...children: (Node | string)[]) => slot.replaceChildren(h("div", { class: `banner ${cls}` }, ...children));

  switch (state.push) {
    case "on":
      slot.replaceChildren();
      return;
    case "ios-install":
      banner(
        "info",
        h("strong", {}, "Per ricevere le notifiche su iPhone:"),
        h(
          "ol",
          {},
          h("li", {}, "tocca il tasto Condividi di Safari (il quadrato con la freccia)"),
          h("li", {}, "scegli «Aggiungi alla schermata Home»"),
          h("li", {}, "apri tiPenso dall'icona e attiva le notifiche"),
        ),
      );
      return;
    case "off":
      banner(
        "action",
        h("span", {}, "Attiva le notifiche per sapere quando ti pensa 💌"),
        h(
          "button",
          {
            class: "primary small",
            onClick: async () => {
              try {
                state.push = await enablePush();
              } catch (e) {
                toast(`Notifiche non attivate: ${errorText(e)}`);
              }
              renderPushBanner();
            },
          },
          "Attiva",
        ),
      );
      return;
    case "denied":
      banner("warn", "Le notifiche sono bloccate: riattivale dalle impostazioni del telefono per tiPenso.");
      return;
    case "no-key":
      banner("warn", "Notifiche non configurate in questa versione (manca la chiave VAPID).");
      return;
    case "unsupported":
      banner("warn", "Questo browser non supporta le notifiche. Su iPhone usa Safari, su Android Chrome.");
      return;
  }
}

// Comodo per le prove: da console, `tipensoDisablePush()` toglie l'iscrizione di questo dispositivo.
(window as unknown as Record<string, unknown>).tipensoDisablePush = async () => {
  await disablePush();
  state.push = await pushState();
  render();
};

// ---------------------------------------------------------------------------
// Avvio
// ---------------------------------------------------------------------------

async function start() {
  if (!configured) {
    app.replaceChildren(
      h("main", { class: "center" }, h("h1", {}, "tiPenso"), h("p", {}, "Configurazione mancante: vedi README (VITE_SUPABASE_URL).")),
    );
    return;
  }
  app.replaceChildren(h("main", { class: "center" }, h("div", { class: "spinner" })));
  await registerServiceWorker();

  let { data } = await db.auth.getSession();
  if (!data.session) {
    const res = await db.auth.signInAnonymously();
    if (res.error) {
      app.replaceChildren(h("main", { class: "center" }, h("p", {}, `Accesso non riuscito: ${res.error.message}`)));
      return;
    }
    data = { session: res.data.session };
  }
  state.me = data.session!.user.id;

  state.push = await pushState().catch(() => "unsupported" as const);
  await load();
  render();
  if (state.profile) refreshSubscription().catch((e) => console.error(e));

  // iOS sospende la connessione realtime in background: al ritorno ricarichiamo.
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible") return;
    state.push = await pushState().catch(() => state.push);
    refresh();
  });
}

start().catch((e) => {
  console.error(e);
  app.replaceChildren(h("main", { class: "center" }, h("p", {}, `Errore: ${errorText(e)}`)));
});
