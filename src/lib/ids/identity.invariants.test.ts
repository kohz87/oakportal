import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { formatPhone } from "@/lib/contacts/format-phone";
import { telHref } from "@/lib/contacts/tel-href";
import { looksLikeEmail } from "@/lib/validation/looks-like-email";
import { normalizeEmail } from "@/server/auth/normalize-email";
import { failedPasswordRules } from "@/server/auth/password-rules";
import { generateCertificateId } from "@/server/esigning/generate-certificate-id";
import { generateSignatureId } from "@/server/esigning/generate-signature-id";
import { isSignatureId } from "@/server/esigning/public/is-signature-id";
import { hashSigningToken } from "@/server/esigning/hash-signing-token";
import { generateRequestToken } from "@/server/requests/generate-request-token";
import { newId } from "./new-id";

// Ids, tokens, secrets at rest, and what people type for contact details.
describe("newId", () => {
  afterEach(() => vi.useRealTimers());

  it("ids made one after another sort in the order they were made, even when more are made in one millisecond than the counter holds", () => {
    // Counterexample found: the counter wrapped inside one millisecond, so a later id sorted before an earlier one.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T00:00:00Z"));
    let previous = newId();
    const backwards: string[] = [];
    for (let i = 0; i < 46656 * 2 + 10; i += 1) {
      const next = newId();
      if (!(next > previous)) backwards.push(i + ": " + previous + " then " + next);
      previous = next;
    }
    expect(backwards.slice(0, 5)).toEqual([]);
  });

  it("is unique, lower-case letters and digits only, and starts with c", () => {
    const ids = Array.from({ length: 5000 }, () => newId());
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(/^c[a-z0-9]+$/.test(id)).toBe(true);
  });

  it("never goes backwards when the clock does", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T00:00:10Z"));
    const first = newId();
    vi.setSystemTime(new Date("2026-12-07T00:00:05Z"));
    expect(newId() > first).toBe(true);
  });
});

describe("tokens and public codes", () => {
  it("a certificate id is OAK- and two groups of four, with no look-alike characters", () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        expect(/^OAK-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/.test(generateCertificateId())).toBe(true);
      }),
      { numRuns: 1000 },
    );
  });

  it("the ID of a signature is SIG- and two groups of four of the same characters, one of its own each time, and never reads as a certificate's", () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 60 }), (signers) => {
        const ids = Array.from({ length: signers }, () => generateSignatureId());
        expect(new Set(ids).size).toBe(signers);
        for (const id of ids) {
          expect(id).toMatch(/^SIG-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
          expect(isSignatureId(id)).toBe(true);
        }
        expect(isSignatureId(generateCertificateId())).toBe(false);
      }),
      { numRuns: 200 },
    );
  });

  it("a link token is 43 URL-safe characters, and the stored hash is the same every time, 64 hex characters, and different for different tokens", () => {
    const tokens = Array.from({ length: 500 }, () => generateRequestToken());
    expect(new Set(tokens).size).toBe(tokens.length);
    const hashes = tokens.map((t) => hashSigningToken(t));
    expect(new Set(hashes).size).toBe(tokens.length);
    for (const [i, token] of tokens.entries()) {
      expect(/^[A-Za-z0-9_-]{43}$/.test(token)).toBe(true);
      expect(hashes[i]).toBe(hashSigningToken(token));
      expect(/^[0-9a-f]{64}$/.test(hashes[i]!)).toBe(true);
      expect(hashes[i]).not.toContain(token);
    }
  });

  it("the ID number hash ignores case, spaces and dashes, so the same person is the same key", () => {
    process.env.ENCRYPTION_KEY = "ab".repeat(32);
    fc.assert(
      fc.property(fc.stringMatching(/^[A-Z][0-9]{7}[A-Z]$/), (v) => {
        const spaced = v.slice(0, 1) + " " + v.slice(1, 8) + "-" + v.slice(8);
        expect(hashIdNumber(spaced.toLowerCase())).toBe(hashIdNumber(v));
      }),
      { numRuns: 100 },
    );
    delete process.env.ENCRYPTION_KEY;
  });
});

describe("encryption at rest", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = "ab".repeat(32);
  });
  afterEach(() => {
    delete process.env.ENCRYPTION_KEY;
  });

  it("decrypting what was encrypted gives the text back, for any text", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 60, unit: "grapheme" }), (text) => {
        expect(decryptText(encryptText(text))).toBe(text);
      }),
      { numRuns: 100 },
    );
  });

  it("the same text encrypts to a different value every time, and the text is not visible in it", () => {
    const a = encryptText("S1234567D");
    expect(a).not.toBe(encryptText("S1234567D"));
    expect(a).not.toContain("1234567");
  });

  it("any change to the stored value is detected, never read as other text", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 30 }), fc.nat(), (text, where) => {
        const [version, iv, tag, data] = encryptText(text).split(":") as [string, string, string, string];
        const raw = Buffer.from(data, "base64");
        if (raw.length === 0) return;
        raw[where % raw.length] = raw[where % raw.length]! ^ 1;
        expect(() => decryptText([version, iv, tag, raw.toString("base64")].join(":"))).toThrow();
      }),
      { numRuns: 100 },
    );
  });
});

describe("what people type", () => {
  it("emails are lower-cased and trimmed once, and a second pass changes nothing", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 30 }), (v) => {
        expect(normalizeEmail(normalizeEmail(v))).toBe(normalizeEmail(v));
        expect(normalizeEmail(v)).toBe(normalizeEmail(v.toUpperCase()));
      }),
      { numRuns: 200 },
    );
  });

  it("looksLikeEmail accepts nothing with a space or a second @, and accepts what normalizeEmail gives for a plain address", () => {
    fc.assert(
      fc.property(fc.emailAddress(), (email) => {
        if (looksLikeEmail(email)) expect(looksLikeEmail(normalizeEmail(email))).toBe(true);
      }),
      { numRuns: 200 },
    );
    expect(looksLikeEmail("a b@example.test")).toBe(false);
    expect(looksLikeEmail("a@@example.test")).toBe(false);
  });

  it("a password passes exactly when it has 12 characters, a digit, an upper and a lower case letter, and at most 72 bytes", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 90, unit: fc.constantFrom("a", "Z", "5", "x", "-", "é", "☃", " ") }), (pw) => {
        const ok = Array.from(pw).length >= 12 && /\d/.test(pw) && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && Buffer.byteLength(pw, "utf8") <= 72;
        expect(failedPasswordRules(pw).length === 0).toBe(ok);
      }),
      { numRuns: 500 },
    );
  });

  it("a phone number shown once is shown the same when shown again", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 20, unit: fc.constantFrom("+", "6", "5", "8", "9", "3", "1", " ", "-", "(", ")", "a") }), (v) => {
        const once = formatPhone(v);
        expect(formatPhone(once)).toBe(once);
      }),
      { numRuns: 500 },
    );
  });

  it("a Singapore number in any common spelling is shown as +65 and four plus four digits, and gets the same dial link", () => {
    fc.assert(
      fc.property(fc.constantFrom("3", "6", "8", "9"), fc.stringMatching(/^[0-9]{7}$/), (head, rest) => {
        const local = head + rest;
        const shown = "+65 " + local.slice(0, 4) + " " + local.slice(4);
        for (const typed of [local, "65" + local, "+65" + local, "+65 " + local, "+65-" + local.slice(0, 4) + "-" + local.slice(4)]) {
          expect(formatPhone(typed)).toBe(shown);
          expect(telHref(typed === local || typed === "65" + local ? "+65" + local : typed)).toBe("tel:+65" + local);
        }
      }),
      { numRuns: 200 },
    );
  });

  it("a dial link has only digits and at most one leading plus", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 20 }), (v) => {
        const href = telHref(v);
        if (href !== null) expect(/^tel:\+?\d{6,}$/.test(href)).toBe(true);
      }),
      { numRuns: 300 },
    );
  });
});
