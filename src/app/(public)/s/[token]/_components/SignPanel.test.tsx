import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";
import { SignPanel } from "./SignPanel";

const form = vi.hoisted(() => ({ focusId: undefined as string | null | undefined }));
vi.mock("./SignForm", () => ({
  SignForm: (props: { focusId?: string | null; children: ReactNode }) => {
    form.focusId = props.focusId;
    return <form>{props.children}</form>;
  },
}));
vi.mock("@/app/(staff)/documents/esigning/new/_components/PdfPageCanvas", () => ({ PdfPageCanvas: () => null }));
vi.mock("./SignatureCanvas", () => ({ SignatureCanvas: (props: { kind: string; suggestion?: string }) => <i data-pad={props.kind} data-suggestion={props.suggestion} /> }));
vi.mock("./DeclinePanel", () => ({ DeclinePanel: () => null }));

const field = { type: "TEXT", pageNumber: 1, xPercent: 0.1, yPercent: 0.1, widthPercent: 0.2, heightPercent: 0.05, label: "Job title", required: true, value: null, hasSignature: false };
const session = {
  envelope: { message: null },
  recipient: { name: "Mei Ling Tan" },
  documents: [{ id: "d", fileName: "Share transfer.pdf", pageCount: 1, fields: [{ ...field, id: "job" }] }],
} as unknown as SigningSessionView;

describe("SignPanel", () => {
  it("asks the form to focus the first wrong field, and names it on its box", () => {
    const html = renderToStaticMarkup(<SignPanel token="made-up" session={session} problems={[{ fieldId: "job", why: "long" }]} />);
    expect(form.focusId).toBe("answer-job");
    expect(html).toContain('aria-label="Back to answer for Job title"');
  });
  it.each([
    ["only Signature fields", ["SIGNATURE"], ["signature"]],
    ["only Initials fields", ["INITIALS"], ["initials"]],
    ["both", ["SIGNATURE", "INITIALS"], ["signature", "initials"]],
  ])("shows a pad for each kind of field the signer has: %s", (_name, types, pads) => {
    const fields = types.map((type, i) => ({ ...field, type, id: "f" + i, label: null }));
    const own = { ...session, documents: [{ ...session.documents[0]!, fields }] } as SigningSessionView;
    const html = renderToStaticMarkup(<SignPanel token="made-up" session={own} />);
    expect([...html.matchAll(/data-pad="(\w+)"/g)].map((m) => m[1])).toEqual(pads);
    if (pads.includes("initials")) expect(html).toContain('data-suggestion="MLT"');
  });
});
