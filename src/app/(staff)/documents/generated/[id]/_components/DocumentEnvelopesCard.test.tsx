import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentEnvelopesCard } from "./DocumentEnvelopesCard";

describe("the e-signing card with no envelopes", () => {
  it("spells finalised as the rest of the app does", () => {
    const html = renderToStaticMarkup(<DocumentEnvelopesCard envelopes={[]} />);
    expect(html).toContain("Send this document for signing once it is finalised.");
    expect(html).not.toMatch(/finaliz/i);
  });
});
