import { describe, expect, it } from "vitest";
import {
  base64UrlToBytes,
  isIos,
  isValidCode,
  normalizeCode,
  pendingText,
  pushSupport,
  type PushEnv,
} from "./logic";

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1";
const ipad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15";
const android = "Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 Chrome/158.0 Mobile Safari/537.36";

const full: Omit<PushEnv, "userAgent" | "maxTouchPoints" | "standalone"> = {
  hasServiceWorker: true,
  hasPushManager: true,
  hasNotification: true,
};

describe("codice di collegamento", () => {
  it("normalizza maiuscole e spazi", () => {
    expect(normalizeCode(" ab3 k9z ")).toBe("AB3K9Z");
    expect(isValidCode(normalizeCode("ab3k9z"))).toBe(true);
    expect(isValidCode("AB3K9")).toBe(false);
  });
});

describe("testo di attesa", () => {
  it("singolare e plurale", () => {
    expect(pendingText(0)).toBe("invio…");
    expect(pendingText(1)).toContain("1 volta");
    expect(pendingText(3)).toContain("3 volte");
  });
});

describe("supporto notifiche", () => {
  it("iPhone in Safari: va prima aggiunta alla schermata Home", () => {
    expect(pushSupport({ ...full, userAgent: iphone, maxTouchPoints: 5, standalone: false })).toBe("ios-install");
  });
  it("iPhone dalla schermata Home: ok", () => {
    expect(pushSupport({ ...full, userAgent: iphone, maxTouchPoints: 5, standalone: true })).toBe("ok");
  });
  it("iPad che si presenta come Mac", () => {
    expect(isIos(ipad, 5)).toBe(true);
    expect(isIos(ipad, 0)).toBe(false);
  });
  it("Android nel browser: ok anche senza installare", () => {
    expect(pushSupport({ ...full, userAgent: android, maxTouchPoints: 5, standalone: false })).toBe("ok");
  });
  it("browser senza PushManager", () => {
    expect(pushSupport({ ...full, hasPushManager: false, userAgent: android, maxTouchPoints: 0, standalone: false })).toBe("unsupported");
  });
});

describe("chiave VAPID", () => {
  it("decodifica base64url", () => {
    expect(Array.from(base64UrlToBytes("AQID_-8"))).toEqual([1, 2, 3, 255, 239]);
  });
});
