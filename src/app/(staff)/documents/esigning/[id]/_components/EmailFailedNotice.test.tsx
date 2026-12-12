import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmailFailedNotice } from "./EmailFailedNotice";

describe("EmailFailedNotice", () => {
  it("says who was not emailed because email is not set up here, and nothing when there is no one", () => {
    expect(renderToStaticMarkup(<EmailFailedNotice names={[]} notEmailedNames={["Mei Ling Tan"]} />)).toContain("Nothing was emailed to Mei Ling Tan: email is not set up here.");
    expect(renderToStaticMarkup(<EmailFailedNotice names={[]} />)).toBe("");
  });
});
