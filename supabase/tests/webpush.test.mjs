// Verifica la Web Push di supabase/functions/push/webpush.ts contro un'implementazione
// indipendente (http_ece di Mozilla) e controlla la firma VAPID. Lancia: npm test
import assert from "node:assert/strict";
import { createECDH, createPublicKey, verify, randomBytes } from "node:crypto";
import { test } from "node:test";
import ece from "http_ece";
import {
  b64urlDecode,
  b64urlEncode,
  encryptPayload,
  vapidAuthorization,
} from "../functions/push/webpush.ts";

function fakeBrowserSubscription() {
  const ua = createECDH("prime256v1");
  ua.generateKeys();
  const auth = randomBytes(16);
  return {
    ua,
    auth,
    sub: {
      endpoint: "https://web.push.apple.com/QGuQyavXutnMJ6lcwtgf",
      p256dh: b64urlEncode(ua.getPublicKey()),
      auth: b64urlEncode(auth),
    },
  };
}

test("il payload cifrato si decifra con http_ece (aes128gcm)", async () => {
  const { ua, auth, sub } = fakeBrowserSubscription();
  const payload = JSON.stringify({ title: "Daniele ti pensa 💌", body: "Buonanotte 🌙" });
  const body = await encryptPayload(sub, new TextEncoder().encode(payload));
  const plain = ece.decrypt(Buffer.from(body), { version: "aes128gcm", privateKey: ua, authSecret: auth });
  assert.equal(plain.toString("utf8"), payload);
});

test("intestazione aes128gcm: salt 16, record size 4096, chiave del mittente 65 byte", async () => {
  const { sub } = fakeBrowserSubscription();
  const body = await encryptPayload(sub, new TextEncoder().encode("ciao"));
  assert.equal(new DataView(body.buffer).getUint32(16), 4096);
  assert.equal(body[20], 65);
  assert.equal(body[21], 0x04);
});

test("chiavi dell'iscrizione sbagliate: errore chiaro", async () => {
  await assert.rejects(
    encryptPayload({ endpoint: "https://x", p256dh: "AAAA", auth: "AAAA" }, new Uint8Array([1])),
    /chiavi dell'iscrizione non valide/,
  );
});

test("VAPID: JWT ES256 valido per l'origine dell'endpoint", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const publicRaw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const vapid = { publicKey: b64urlEncode(publicRaw), privateKey: jwk.d, subject: "https://example.github.io/tiPenso/" };

  const now = Date.UTC(2026, 11, 3);
  const header = await vapidAuthorization("https://fcm.googleapis.com/fcm/send/abc", vapid, now);
  const match = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header);
  assert.ok(match, header);
  const [, h, c, s, k] = match;
  assert.equal(k, vapid.publicKey);

  const claims = JSON.parse(Buffer.from(b64urlDecode(c)).toString());
  assert.equal(claims.aud, "https://fcm.googleapis.com");
  assert.equal(claims.sub, vapid.subject);
  assert.equal(claims.exp, now / 1000 + 12 * 3600);
  assert.deepEqual(JSON.parse(Buffer.from(b64urlDecode(h)).toString()), { typ: "JWT", alg: "ES256" });

  const key = createPublicKey({ key: { ...jwk, d: undefined, key_ops: undefined }, format: "jwk" });
  const ok = verify("sha256", Buffer.from(`${h}.${c}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(b64urlDecode(s)));
  assert.ok(ok, "firma VAPID non valida");
});
