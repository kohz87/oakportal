import { describe, expect, it } from "vitest";
import { changedMessage } from "./changed-message";

describe("changedMessage", () => {
  it("names each document with what is different in it, and who signs", () => {
    const changed = [{ id: "a", title: "ZZ Minutes", what: ["the wording", "its name"] }, { id: "b", title: "ZZ Letter", what: ["Address"] }];
    expect(changedMessage({ changed, signersChanged: [] })).toBe("ZZ Minutes is not as you saw it (the wording and its name). ZZ Letter is not as you saw it (Address). No envelope was made yet.");
    expect(changedMessage({ changed: [], signersChanged: ["the details of ZZ Ann"] })).toBe("Who signs is not as you saw it (the details of ZZ Ann). No envelope was made yet.");
  });

  it("says of a document the page never showed that it was changed after it was made", () => {
    const changed = [{ id: "a", title: "ZZ Letter", what: ["the text"], unseen: true }];
    expect(changedMessage({ changed, signersChanged: [] })).toBe("ZZ Letter was changed after it was made (the text). No envelope was made yet.");
  });
});
