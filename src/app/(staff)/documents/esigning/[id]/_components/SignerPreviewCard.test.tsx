import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { SignerPreviewCard } from "./SignerPreviewCard";

const envelope = { id: "e1", title: "Share transfer", deliveryMethod: "EMAIL", message: "Please check clause 3.", recipients: [] };
const html = (patch: object) => renderToStaticMarkup(<SignerPreviewCard envelope={{ ...envelope, ...patch } as unknown as EnvelopeView} firmName="Kopi & Co" />);

describe("SignerPreviewCard", () => {
  it("shows the custom message of an emailed envelope, and none for shared links", () => {
    expect(html({})).toContain("Please check clause 3.");
    expect(html({ deliveryMethod: "SHARE_LINK" })).not.toContain("Please check clause 3.");
  });
});
