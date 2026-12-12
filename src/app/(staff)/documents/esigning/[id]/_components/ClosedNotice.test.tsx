import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClosedNotice } from "./ClosedNotice";

const at = new Date("2026-12-03T03:00:00Z");

describe("ClosedNotice", () => {
  it("says who voided or declined it, when and why", () => {
    const voided = renderToStaticMarkup(<ClosedNotice closure={{ kind: "VOIDED", actor: "Mei Ling Tan", at, reason: "Wrong client" }} />);
    expect(voided).toContain("Voided by Mei Ling Tan on 3 Dec 2026");
    expect(voided).toContain("Reason: Wrong client");
    const declined = renderToStaticMarkup(<ClosedNotice closure={{ kind: "DECLINED", actor: "Ken Lim", at, reason: null }} />);
    expect(declined).toContain("Declined by Ken Lim on 3 Dec 2026");
    expect(declined).toContain("No reason given");
  });

  it("says when an expired envelope's links stopped working", () => {
    const html = renderToStaticMarkup(<ClosedNotice closure={{ kind: "EXPIRED", actor: null, at, reason: null }} />);
    expect(html).toContain("The signing links expired on 3 Dec 2026");
    expect(html).not.toContain("Reason");
  });
});
