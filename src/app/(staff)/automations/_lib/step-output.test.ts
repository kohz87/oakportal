import { describe, expect, it } from "vitest";
import { stepOutput } from "./step-output";

const links = { responseHref: null, canSeeIntake: false };
const step = { status: "SUCCEEDED", outputKind: "scoreJobLink", outputRef: "link1" };

describe("stepOutput for a prepared document", () => {
  it("says which text of the template it was made from, when that is another than the step began with", () => {
    const made = { status: "SUCCEEDED", outputKind: "generatedDocument", outputRef: "g1" };
    const from = "Made from version 3 of the template; version 2 couldn't be printed";
    expect(stepOutput({ ...made, outputFrom: from, outputOpen: "1 to fill in." }, links)!.text).toBe("A draft document was prepared for a person to check. " + from + ". 1 to fill in");
    expect(stepOutput({ ...made, outputFrom: "" }, links)!.text).toBe("A draft document was prepared for a person to check");
  });
});

describe("stepOutput for a hand-over to Score", () => {
  it("links to the record Score was given, where its job shows", () => {
    expect(stepOutput({ ...step, scoreJob: { resource: "companies", resourceId: "c1", queued: false } }, links)).toEqual({ text: "Handed to Score. Open the company", href: "/companies/c1" });
    expect(stepOutput({ ...step, scoreJob: { resource: "vault", resourceId: "v1", queued: true } }, links)).toEqual({
      text: "Handed to Score, where it waits its turn. Open the vault document",
      href: "/documents/vault/v1",
    });
  });

  it("has no link for a viewer who may not see the record", () => {
    expect(stepOutput({ ...step, scoreJob: { resource: "tasks", resourceId: null, queued: false } }, links)).toEqual({ text: "Handed to Score", href: null });
  });
});
