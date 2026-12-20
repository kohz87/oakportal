import { describe, expect, it } from "vitest";
import { readIdStamps } from "./read-id-stamps";

describe("readIdStamps", () => {
  it("reads the posted stamps by section key and ignores other fields", () => {
    const form = new FormData();
    form.set("idstamp:dirs", "abc123");
    form.set("answer:name#0", "Ann");
    expect(readIdStamps(form)).toEqual({ dirs: "abc123" });
  });
});
