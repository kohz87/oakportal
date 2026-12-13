import { beforeEach, describe, expect, it, vi } from "vitest";

const created = vi.hoisted(() => ({ options: null as null | Record<string, unknown>, mail: null as null | Record<string, unknown> }));
vi.mock("nodemailer", () => ({
  createTransport: (options: Record<string, unknown>) => {
    created.options = options;
    return { sendMail: async (mail: Record<string, unknown>) => ((created.mail = mail), {}), close: () => undefined };
  },
}));

import { sendViaSmtp } from "./send-via-smtp";

beforeEach(() => {
  created.options = null;
});

describe("sendViaSmtp", () => {
  it("sets connection, greeting and socket timeouts so a silent relay cannot hang a send", async () => {
    await sendViaSmtp(
      { host: "smtp.kopilane.example", port: 587, secure: false, user: "", pass: "", fromAddress: "hello@kopilane.example", fromName: "Kopi Lane Holdings" } as never,
      { to: ["mei.ling@harbourline.example"], subject: "Hello", text: "Hi" } as never,
    );
    const options = created.options ?? {};
    for (const key of ["connectionTimeout", "greetingTimeout", "socketTimeout"]) {
      const value = options[key];
      expect(typeof value).toBe("number");
      expect(value as number).toBeGreaterThan(0);
      expect(value as number).toBeLessThanOrEqual(120_000);
    }
  });

  it("hands the files to nodemailer by name, bytes and type", async () => {
    await sendViaSmtp(
      { host: "smtp.kopilane.example", port: 587, secure: false, user: "", pass: "", fromAddress: "hello@kopilane.example" } as never,
      { to: ["mei.ling@harbourline.example"], subject: "Hello", text: "Hi" } as never,
      [{ name: "A (signed).pdf", contentType: "application/pdf", bytes: new Uint8Array([1, 2, 3]) }],
    );
    expect(created.mail?.attachments).toEqual([{ filename: "A (signed).pdf", content: Buffer.from([1, 2, 3]), contentType: "application/pdf" }]);
  });
});
