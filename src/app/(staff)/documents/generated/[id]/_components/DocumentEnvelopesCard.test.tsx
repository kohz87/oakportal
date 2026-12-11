import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentEnvelopesCard } from "./DocumentEnvelopesCard";

describe("the e-signing card with no envelopes", () => {
  it("uses the American spelling of finalized", () => {
    const html = renderToStaticMarkup(<DocumentEnvelopesCard envelopes={[]} />);
    expect(html).toContain("Send this document for signing once it is finalized.");
    expect(html).not.toContain("finalised");
  });
});
