import { describe, expect, it } from "vitest";
import { contentDisposition } from "./content-disposition";

describe("contentDisposition", () => {
  it("keeps a plain name", () => {
    expect(contentDisposition("inline", "a.pdf")).toBe("inline; filename=\"a.pdf\"; filename*=UTF-8''a.pdf");
  });
  it.each(["Mei Ling\u{2019}s NDA.pdf", "Kopi Lane \u{2013} Lease.pdf", "\u{9ad8}\u{7ea7}\u{5408}\u{540c}.pdf"])("is Latin-1 safe for %s", (name) => {
    const header = contentDisposition("attachment", name);
    expect(() => new Headers({ "Content-Disposition": header })).not.toThrow();
    expect(header).toMatch(/^attachment; filename="[\x20-\x7e]+"; filename\*=UTF-8''[A-Za-z0-9%._-]+$/);
    expect(decodeURIComponent(header.split("UTF-8''")[1] ?? "")).toBe(name);
  });
  it("keeps a plain name with its UTF-8 form and encodes quotes in the full name", () => {
    expect(contentDisposition("inline", "Receipt.png")).toBe("inline; filename=\"Receipt.png\"; filename*=UTF-8''Receipt.png");
    const header = contentDisposition("attachment", 'Kopi "Lane" \u{5496}\u{5561}.docx');
    expect(header.startsWith('attachment; filename="Kopi _Lane_ __.docx"')).toBe(true);
    expect(header).toContain("filename*=UTF-8''Kopi%20%22Lane%22%20%E5%92%96%E5%95%A1.docx");
  });
  it("strips quotes and line breaks", () => {
    const header = contentDisposition("inline", 'a"b\r\nc.pdf');
    expect(header).not.toMatch(/[\r\n]/);
    expect(header.split(";")[1]).toBe(' filename="a_b__c.pdf"');
  });
});
