import { base64UrlToBytes, pushSupport, type PushSupport } from "./logic";
import { config, db } from "./supabase";

export type PushState =
  | PushSupport
  | "no-key" // manca VITE_VAPID_PUBLIC_KEY nella build
  | "denied" // l'utente ha bloccato le notifiche
  | "off" // si possono attivare
  | "on"; // attive su questo dispositivo

let registration: ServiceWorkerRegistration | null = null;

export async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    registration = await navigator.serviceWorker.register("./sw.js");
  } catch (e) {
    console.error("Service Worker non registrato", e);
  }
}

function standalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export async function pushState(): Promise<PushState> {
  const support = pushSupport({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: standalone(),
    hasServiceWorker: "serviceWorker" in navigator,
    hasPushManager: "PushManager" in window,
    hasNotification: "Notification" in window,
  });
  if (support !== "ok") return support;
  if (!config.vapidPublicKey) return "no-key";
  if (Notification.permission === "denied") return "denied";
  const reg = registration ?? (await navigator.serviceWorker.ready);
  const sub = await reg.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}

/** Da chiamare dentro un tocco dell'utente: su iPhone il permesso si chiede solo così. */
export async function enablePush(): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  const reg = registration ?? (await navigator.serviceWorker.ready);
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(config.vapidPublicKey!),
    }));
  await saveSubscription(sub);
  return "on";
}

export async function disablePush(): Promise<void> {
  const reg = registration ?? (await navigator.serviceWorker.ready);
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  await db.rpc("delete_push_subscription", { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}

/** All'avvio: se le notifiche sono attive, ri-salva l'iscrizione (può cambiare o essere di un altro utente). */
export async function refreshSubscription(): Promise<void> {
  if ((await pushState()) !== "on") return;
  const reg = registration ?? (await navigator.serviceWorker.ready);
  const sub = await reg.pushManager.getSubscription();
  if (sub) await saveSubscription(sub);
}

async function saveSubscription(sub: PushSubscription) {
  const json = sub.toJSON();
  const { error } = await db.rpc("save_push_subscription", {
    p_endpoint: sub.endpoint,
    p_p256dh: json.keys?.p256dh,
    p_auth: json.keys?.auth,
  });
  if (error) throw error;
}
