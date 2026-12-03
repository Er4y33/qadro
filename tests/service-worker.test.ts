/**
 * Service worker (public/sw.js) kuralları: sahte bir tarayıcı ortamında dosya çalıştırılır ve fetch olayı denenir.
 * - API ve sayfa verisi asla önbellekten verilmez (eski maç/puan bilgisi gösterilmesin)
 * - İnternet yokken sayfa açılışı /offline ekranına düşer
 */
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

type Handler = (event: { request: unknown; respondWith: (r: Promise<Response>) => void; waitUntil?: unknown }) => void;

function loadWorker(network: (req: Request) => Promise<Response>) {
  const handlers: Record<string, Handler> = {};
  const offline = new Response("çevrimdışı");
  const self = {
    location: { origin: "https://qadro.test" },
    addEventListener: (type: string, fn: Handler) => (handlers[type] = fn),
  };
  const caches = { match: async (key: string) => (key === "/offline" ? offline : undefined), open: async () => ({ put: () => {} }) };
  runInNewContext(readFileSync("public/sw.js", "utf8"), { self, caches, fetch: network, URL, Response, Promise, Set });
  return handlers.fetch;
}

const fire = (handler: Handler, url: string, mode = "cors") => {
  let response: Promise<Response> | undefined;
  // Request.mode salt okunur; service worker yalnızca method, url ve mode alanlarını okur
  handler({ request: { method: "GET", url, mode }, respondWith: (r) => (response = r) });
  return response;
};

describe("Service worker", () => {
  it("API isteklerine karışmaz: doğrudan ağa gider", () => {
    const handler = loadWorker(async () => new Response("ağ"));
    expect(fire(handler, "https://qadro.test/api/matches")).toBeUndefined();
  });

  it("internet yokken sayfa açılışı /offline ekranını gösterir", async () => {
    const handler = loadWorker(async () => {
      throw new TypeError("Failed to fetch");
    });
    const res = await fire(handler, "https://qadro.test/mac/cuma", "navigate");
    expect(await res!.text()).toBe("çevrimdışı");
  });

  it("internet varken sayfa her zaman ağdan gelir", async () => {
    const handler = loadWorker(async () => new Response("güncel sayfa"));
    const res = await fire(handler, "https://qadro.test/", "navigate");
    expect(await res!.text()).toBe("güncel sayfa");
  });
});
