import { describe, expect, it } from "vitest";
import { newFolderNameProblem } from "./new-folder-name-problem";

// A typed folder name: refused when it is empty or SharePoint would change it, allowed when it is kept exactly as typed.
describe("newFolderNameProblem", () => {
  it.each(["", "   ", "a/b", "Ends.", ".start", "CON", "a  b"])("refuses %j", (name) => {
    expect(newFolderNameProblem(name)).not.toBeNull();
  });

  it.each(["0a. ZZ Checks", "ZZ UX TEST Pte. Ltd"])("allows %j", (name) => {
    expect(newFolderNameProblem(name)).toBeNull();
  });

  it("says what is wrong in plain words", () => {
    expect(newFolderNameProblem("")).toBe("Enter a name for the folder.");
  });
});
