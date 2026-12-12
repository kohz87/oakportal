import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { SignersCard } from "./SignersCard";

describe("SignersCard", () => {
  it("Add signers on a draft returns to the envelope page", () => {
    const envelope = { id: "e1", status: "DRAFT", recipients: [] } as unknown as EnvelopeView;
    const html = renderToStaticMarkup(<SignersCard envelope={envelope} />);
    expect(html).toContain('href="/documents/esigning/new?envelope=e1&amp;back=%2Fdocuments%2Fesigning%2Fe1"');
  });
});
