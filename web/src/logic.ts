// Logica pura, senza DOM né rete: testata in logic.test.ts.

export const reactions = ["❤️", "😘", "🥰", "😂", "🤗"];

export const quickMessages = [
  "Ti penso 💭",
  "Mi manchi 🥺",
  "Buongiorno amore ☀️",
  "Buonanotte 🌙",
  "Sei speciale ✨",
  "Un abbraccio forte 🤗",
];

export type Message = {
  id: string;
  sender_id: string;
  receiver_id: string;
  body: string;
  reaction: string | null;
  reacted_at: string | null;
  notify_count: number;
  created_at: string;
};

/** Codice di collegamento: maiuscolo, senza spazi. */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code);
}

/** Testo sotto un messaggio inviato e ancora senza reazione. */
export function pendingText(notifyCount: number): string {
  if (notifyCount <= 0) return "invio…";
  return `in attesa di reazione · notificato ${notifyCount} ${notifyCount === 1 ? "volta" : "volte"}`;
}

export function formatTime(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return time;
  return `${d.toLocaleDateString("it-IT", { day: "numeric", month: "short" })} ${time}`;
}

export type PushEnv = {
  userAgent: string;
  maxTouchPoints: number;
  standalone: boolean; // display-mode: standalone oppure navigator.standalone (iOS)
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
};

export type PushSupport =
  | "ok" // si possono chiedere le notifiche
  | "ios-install" // iPhone/iPad in Safari: prima va aggiunta alla schermata Home
  | "unsupported"; // browser senza Web Push

export function isIos(userAgent: string, maxTouchPoints: number): boolean {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  // iPadOS si presenta come Mac: lo riconosciamo dal touch.
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1;
}

export function pushSupport(env: PushEnv): PushSupport {
  if (isIos(env.userAgent, env.maxTouchPoints) && !env.standalone) return "ios-install";
  if (env.hasServiceWorker && env.hasPushManager && env.hasNotification) return "ok";
  return "unsupported";
}

/** Chiave VAPID base64url -> byte, come la vuole pushManager.subscribe(). */
export function base64UrlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
