// Genera una coppia di chiavi VAPID per Web Push. Lancia: npm run vapid
// - la PUBBLICA va nella web app (VITE_VAPID_PUBLIC_KEY) e nei secret di Supabase;
// - la PRIVATA va SOLO nei secret di Supabase (VAPID_PRIVATE_KEY): non committarla.
const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
const b64url = (b) => Buffer.from(b).toString("base64url");
console.log("VAPID_PUBLIC_KEY=" + b64url(raw));
console.log("VAPID_PRIVATE_KEY=" + jwk.d);
