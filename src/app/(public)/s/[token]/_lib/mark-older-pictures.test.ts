import { describe, expect, it } from "vitest";
import { answersToSaved } from "./answers-to-saved";
import { initialAnswers } from "./initial-answers";
import { pictureFieldIds } from "./picture-field-ids";
import { markOlderPictures } from "./mark-older-pictures";
import { restoreAnswers } from "./restore-answers";
import type { PictureFieldIds, SigningAnswers } from "./signing-model";

const PNG = "data:image/png;base64,AAAA";
const ids: PictureFieldIds = { signature: ["s1", "s2"], initials: ["i1"] };
const none: SigningAnswers = { fields: { s1: "", s2: "", i1: "" }, signature: "", initials: "" };
const picked: SigningAnswers = { ...none, signature: PNG };

describe("markOlderPictures", () => {
  it("marks every signature box when an old copy has only a picture", () => {
    const out = markOlderPictures(picked, JSON.stringify({ signature: PNG }), null, ids);
    expect(out.fields).toEqual({ s1: "on", s2: "on", i1: "" });
  });

  it("reads a copy with a box key as it is", () => {
    const raw = JSON.stringify({ signature: PNG, "field-s1": "on", "field-s2": "" });
    expect(markOlderPictures(picked, raw, null, ids)).toBe(picked);
  });

  it("reads a copy whose box keys are both blank as it is", () => {
    const raw = JSON.stringify({ signature: PNG, "field-s1": "", "field-s2": "" });
    expect(markOlderPictures(picked, raw, null, ids)).toBe(picked);
  });

  it("marks only the initials boxes for an old copy with initials", () => {
    const answers = { ...none, initials: PNG };
    const out = markOlderPictures(answers, JSON.stringify({ initials: PNG }), null, ids);
    expect(out.fields).toEqual({ s1: "", s2: "", i1: "on" });
  });

  it("obeys the changed list: an empty list leaves an old copy alone, and naming the kind marks it", () => {
    const raw = JSON.stringify({ signature: PNG });
    expect(markOlderPictures(picked, raw, [], ids)).toBe(picked);
    expect(markOlderPictures(picked, raw, ["signature"], ids).fields).toEqual({ s1: "on", s2: "on", i1: "" });
  });

  it("does nothing for a null, unreadable, array or non-PNG copy", () => {
    expect(markOlderPictures(picked, null, null, ids)).toBe(picked);
    expect(markOlderPictures(picked, "not json", null, ids)).toBe(picked);
    expect(markOlderPictures(picked, "[]", null, ids)).toBe(picked);
    expect(markOlderPictures(picked, JSON.stringify({ signature: "data:text/plain;base64,AAAA" }), null, ids)).toBe(picked);
  });

  it("does nothing when the signature is now empty", () => {
    expect(markOlderPictures(none, JSON.stringify({ signature: PNG }), null, ids)).toBe(none);
  });

  it("does not change the answers it is given", () => {
    const before = JSON.stringify(picked);
    markOlderPictures(picked, JSON.stringify({ signature: PNG }), null, ids);
    expect(JSON.stringify(picked)).toBe(before);
    expect(picked.fields).toEqual(none.fields);
  });

  it("leaves a copy written by this page alone: one box signed stays one box after a reload", () => {
    const field = (id: string, type: string) => ({ id, documentId: "d1", documentName: "Made-up.pdf", type, page: 1, x: 0, y: 0, width: 0.1, height: 0.05, name: id, required: true, value: "" });
    const documents = [{ id: "d1", name: "Made-up.pdf", pageCount: 1, fileUrl: "/u", fields: [field("s1", "SIGNATURE"), field("s2", "SIGNATURE"), field("s3", "SIGNATURE")] }];
    const server = initialAnswers(documents);
    const signed = { ...server, signature: PNG, fields: { ...server.fields, s1: "on" } };
    const raw = JSON.stringify(answersToSaved(signed));
    const out = restoreAnswers(raw, server, 0, pictureFieldIds(documents));
    expect(out.answers.fields).toEqual({ s1: "on", s2: "", s3: "" });
  });

  it("through restoreAnswers: an old copy at revision 0 against a server at revision 0 marks every box", () => {
    const server: SigningAnswers = { ...none };
    const out = restoreAnswers(JSON.stringify({ signature: PNG }), server, 0, ids);
    expect(out.answers.fields).toEqual({ s1: "on", s2: "on", i1: "" });
  });

  it("through restoreAnswers: an old copy at revision 3 that changed only the signature marks every box", () => {
    const server: SigningAnswers = { ...none };
    const raw = JSON.stringify({ revision: "3", changed: "signature", signature: PNG });
    const out = restoreAnswers(raw, server, 2, ids);
    expect(out.answers.fields).toEqual({ s1: "on", s2: "on", i1: "" });
  });

  it("through restoreAnswers: an old copy older than the server is ignored, so the server answers stand", () => {
    const server: SigningAnswers = { fields: { s1: "on", s2: "", i1: "" }, signature: PNG, initials: "" };
    const out = restoreAnswers(JSON.stringify({ signature: PNG }), server, 2, ids);
    expect(out.answers).toBe(server);
  });
});
