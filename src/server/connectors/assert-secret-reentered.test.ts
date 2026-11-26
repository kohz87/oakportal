import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertSecretReentered } from "./assert-secret-reentered";
import { destinationChanged } from "./destination-keys";

vi.mock("./destination-keys", () => ({ destinationChanged: vi.fn() }));
const changed = vi.mocked(destinationChanged);

beforeEach(() => changed.mockReset());

describe("assertSecretReentered", () => {
  it("refuses a blank secret when the destination changed and a secret was saved", () => {
    changed.mockReturnValue(true);
    try {
      assertSecretReentered("SMTP", { host: "new.kopilane.example", pass: "" }, { host: "old.kopilane.example", pass: "saved" });
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).fieldErrors).toEqual({ pass: ["Enter it again because the server changed"] });
    }
  });

  it("accepts a newly typed secret with the changed destination", () => {
    changed.mockReturnValue(true);
    expect(() => assertSecretReentered("SMTP", { pass: "typed" }, { pass: "saved" })).not.toThrow();
  });

  it("accepts a blank secret when nothing was saved", () => {
    changed.mockReturnValue(true);
    expect(() => assertSecretReentered("MAS_RATES", { apiKey: "" }, {})).not.toThrow();
  });

  it("keeps the saved secret when the destination is the same", () => {
    changed.mockReturnValue(false);
    expect(() => assertSecretReentered("SMTP", { pass: "" }, { pass: "saved" })).not.toThrow();
  });
});
