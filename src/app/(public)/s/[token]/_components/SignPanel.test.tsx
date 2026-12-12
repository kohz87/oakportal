import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";
import { SignPanel } from "./SignPanel";

const surface = vi.hoisted(() => ({ props: undefined as Record<string, unknown> | undefined }));
vi.mock("./SigningSurface", () => ({
  SigningSurface: (props: Record<string, unknown>) => {
    surface.props = props;
    return null;
  },
}));

describe("SignPanel", () => {
  const field = { type: "TEXT", pageNumber: 1, xPercent: 0.1, yPercent: 0.1, widthPercent: 0.2, heightPercent: 0.05, label: "Job title", required: true, value: null, hasSignature: false };
  const session = {
    envelope: { title: "Share transfer", message: "Please sign by Friday.", companyName: "Kopi Lane" },
    recipient: { name: "Mei Ling Tan" },
    documents: [{ id: "d", fileName: "Share transfer.pdf", pageCount: 1, fields: [{ ...field, id: "job" }] }],
  } as unknown as SigningSessionView;
  const render = (props: Partial<Parameters<typeof SignPanel>[0]> = {}) => renderToStaticMarkup(<SignPanel token="made-up" session={session} {...props} />);

  it("sends the first wrong field into view and names it in the problem list", () => {
    render({ problems: [{ fieldId: "stranger", why: "long" }, { fieldId: "job", why: "long" }] });
    expect(surface.props?.focusFieldId).toBe("job");
    expect(surface.props?.problems).toEqual([{ fieldId: "job", message: '"Job title" on page 1 of Share transfer.pdf is too long. Use up to 500 characters.' }]);
  });
  it("says who it is from, and puts no message card above the document", () => {
    expect(render({ senderName: "Priya Nair" })).not.toContain("Please sign by Friday.");
    expect(surface.props?.from).toBe("Sent by Priya Nair · For Kopi Lane");
    render();
    expect(surface.props?.from).toBe("For Kopi Lane");
  });
  it("reads the documents through the signing link, and through the staff route in a preview", () => {
    render();
    expect(surface.props?.documents).toMatchObject([{ fileUrl: "/s/made-up/documents/d/file" }]);
    expect(surface.props?.frozen).toBe(false);
    render({ previewEnvelopeId: "env" });
    expect(surface.props?.documents).toMatchObject([{ fileUrl: "/documents/esigning/env/documents/d/file" }]);
    expect(surface.props?.frozen).toBe(true);
  });
  it("hands the browser other signers' marks without any stored file id", () => {
    const row = { fieldId: "o", documentId: "d", pageNumber: 1, xPercent: 0.1, yPercent: 0.5, widthPercent: 0.2, heightPercent: 0.05, kind: "signature" as const, signerName: "Ravi Kumar", imageFileId: "stored-file-77" };
    render({ others: [row] });
    expect(surface.props?.marks).toMatchObject([{ signerName: "Ravi Kumar", imageUrl: "/s/made-up/signatures/o" }]);
    expect(JSON.stringify(surface.props)).not.toContain("stored-file-77");
  });
});
