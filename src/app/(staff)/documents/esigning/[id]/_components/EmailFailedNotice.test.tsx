import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmailFailedNotice } from "./EmailFailedNotice";

describe("EmailFailedNotice", () => {
  it("says who was not emailed because email is not set up here, and nothing when there is no one", () => {
    expect(renderToStaticMarkup(<EmailFailedNotice names={[]} notEmailedNames={["Mei Ling Tan"]} />)).toContain("Nothing was emailed to Mei Ling Tan: email is not set up here.");
    expect(renderToStaticMarkup(<EmailFailedNotice names={[]} />)).toBe("");
  });

  it("says for whom no email is recorded, with Send again as the way on, or the link where nothing can be emailed", () => {
    const html = (canSendAgain: boolean) => renderToStaticMarkup(<EmailFailedNotice names={[]} unrecordedNames={["Mei Ling Tan", "Arun Nair"]} canSendAgain={canSendAgain} />);
    expect(html(true)).toContain("No email is recorded for Mei Ling Tan and Arun Nair, so the signing link may not have reached them. Use “Send again” in the Signers list.");
    expect(html(false)).toContain("Copy the link from the Signers list.");
  });
});
