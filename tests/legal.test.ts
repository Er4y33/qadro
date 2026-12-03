/**
 * Google Play hazırlığı: gizlilik ve hesap silme sayfaları giriş yapmadan açılabilmeli,
 * Android uygulamasının okuyacağı /.well-known dosyaları da giriş yönlendirmesine takılmamalı.
 */
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { config, middleware } from "@/middleware";

const visit = (path: string, withSession = false) => {
  const request = new NextRequest(new URL(path, "https://qadro.test"));
  if (withSession) request.cookies.set("qadro_session", "x");
  return middleware(request);
};

describe("Yasal sayfalar ve middleware", () => {
  it("/gizlilik, /hesap-sil, /kosullar ve /offline giriş yapmadan açılır", () => {
    for (const path of ["/gizlilik", "/hesap-sil", "/kosullar", "/offline"]) {
      expect(visit(path).headers.get("location")).toBeNull();
    }
  });

  it("korumalı sayfalar hâlâ tanıtım ekranına yönlendirir", () => {
    expect(visit("/ayarlar").headers.get("location")).toBe("https://qadro.test/hosgeldin");
  });

  it("/.well-known ve /sw.js middleware kapsamı dışında kalır", () => {
    const pattern = new RegExp(`^${config.matcher[0]}$`);
    expect(pattern.test("/.well-known/assetlinks.json")).toBe(false);
    expect(pattern.test("/sw.js")).toBe(false);
    expect(pattern.test("/ayarlar")).toBe(true);
  });
});

describe("Android uygulama bağlantısı (assetlinks.json)", () => {
  it("paket adı ve iki imza parmak izi (Play imzalama + yükleme anahtarı) doğru biçimde", async () => {
    const { readFileSync } = await import("node:fs");
    const [entry] = JSON.parse(readFileSync("public/.well-known/assetlinks.json", "utf8"));
    expect(entry.relation).toEqual(["delegate_permission/common.handle_all_urls"]);
    expect(entry.target.package_name).toBe("com.polaris.qadro");
    expect(entry.target.sha256_cert_fingerprints).toHaveLength(2);
    for (const fp of entry.target.sha256_cert_fingerprints) expect(fp).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  });
});
