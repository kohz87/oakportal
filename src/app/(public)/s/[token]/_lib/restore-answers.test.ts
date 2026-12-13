import { describe, expect, it } from "vitest";
import { answersToSaved } from "./answers-to-saved";
import { restoreAnswers } from "./restore-answers";
import type { SigningAnswers } from "./signing-model";

// Made-up picture data.
const PNG = "data:image/png;base64,AAAA";
const server: SigningAnswers = { fields: { a: "Server" }, signature: PNG, initials: "" };

describe("restoreAnswers", () => {
  it("keeps a picture removed when the tab's copy is as new as the draft", () => {
    const raw = JSON.stringify(answersToSaved({ fields: { a: "Local" }, signature: "", initials: "" }, 3));
    expect(restoreAnswers(raw, server, 3)).toEqual({ answers: { fields: { a: "Local" }, signature: "", initials: "" }, revision: 3 });
  });

  it("takes the server's answers over an older copy", () => {
    const raw = JSON.stringify(answersToSaved({ fields: { a: "Local" }, signature: "", initials: "" }, 2));
    expect(restoreAnswers(raw, server, 3)).toEqual({ answers: server, revision: 3 });
  });

  // What was typed here and never saved is not dropped because another device saved later.
  it("lays this tab's changes over a newer draft, and continues from the higher revision", () => {
    const newer: SigningAnswers = { fields: { a: "Phone", b: "Phone" }, signature: PNG, initials: "" };
    const raw = JSON.stringify(answersToSaved({ fields: { a: "Laptop", b: "Old" }, signature: "", initials: "" }, 6, ["field-a"]));
    expect(restoreAnswers(raw, newer, 20)).toEqual({ answers: { fields: { a: "Laptop", b: "Phone" }, signature: PNG, initials: "" }, revision: 20 });
  });

  it("takes a newer draft whole when the older copy had changed nothing", () => {
    const raw = JSON.stringify(answersToSaved({ fields: { a: "Old" }, signature: "", initials: "" }, 2, []));
    expect(restoreAnswers(raw, server, 9)).toEqual({ answers: server, revision: 9 });
  });

  it("ignores text that cannot be read", () => {
    expect(restoreAnswers("not json", server, 0).answers).toEqual(server);
  });

  // After a stale answer the tab's copy is at the server's revision; its other answers are older than the server's.
  it("lays only what this tab changed over the server's draft", () => {
    const newer: SigningAnswers = { fields: { a: "Phone", b: "Phone" }, signature: PNG, initials: "" };
    const raw = JSON.stringify(answersToSaved({ fields: { a: "Laptop", b: "" }, signature: "", initials: "" }, 7, ["field-a"]));
    expect(restoreAnswers(raw, newer, 7)).toEqual({ answers: { fields: { a: "Laptop", b: "Phone" }, signature: PNG, initials: "" }, revision: 7 });
  });

  it("keeps a removal this tab made", () => {
    const raw = JSON.stringify(answersToSaved({ fields: { a: "Server" }, signature: "", initials: "" }, 3, ["signature"]));
    expect(restoreAnswers(raw, server, 3).answers.signature).toBe("");
  });
});
