import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CalendarX } from "lucide-react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/EmptyState";

const render = (props: Partial<Parameters<typeof EmptyState>[0]> = {}) =>
  renderToStaticMarkup(createElement(EmptyState, { icon: CalendarX, title: "Henüz maç yok", ...props }));

describe("Boş durum kutusu (EmptyState)", () => {
  it("href verilince düğme o sayfaya giden bir bağlantıdır", () => {
    const html = render({ action: { label: "Maç Oluştur", href: "/mac/olustur" } });
    expect(html).toMatch(/<a [^>]*href="\/mac\/olustur"[^>]*>Maç Oluştur<\/a>/);
    expect(html).not.toContain("<button");
  });

  it("onClick verilince sayfadan ayrılmayan gerçek bir düğmedir", () => {
    const html = render({ action: { label: "Filtreleri Temizle", onClick: () => {} } });
    expect(html).toMatch(/<button type="button"[^>]*>Filtreleri Temizle<\/button>/);
    expect(html).not.toContain("<a ");
  });

  it("açıklama ve düğme verilmezse yalnızca başlık görünür", () => {
    const html = render();
    expect(html).toContain("Henüz maç yok");
    expect(html.match(/<p /g)).toHaveLength(1);
    expect(html).not.toMatch(/<a |<button/);
  });
});
