import { describe, expect, it } from "vitest";
import { readLimitedForm } from "./read-limited-form";

function post(text: string): Request {
  const form = new FormData();
  form.set("note", text);
  return new Request("http://localhost/r/tok/upload", { method: "POST", body: form });
}

describe("readLimitedForm", () => {
  it("reads a body within the limit", async () => {
    const form = await readLimitedForm(post("Bank statement"), 10_000);
    expect(form?.get("note")).toBe("Bank statement");
  });

  it("gives up once the body streams past the limit, whatever its header said", async () => {
    expect(await readLimitedForm(post("x".repeat(5000)), 1000)).toBeNull();
  });

  it("returns null for a request with no body or no content type", async () => {
    expect(await readLimitedForm(new Request("http://localhost/x", { method: "POST" }), 1000)).toBeNull();
  });
});
