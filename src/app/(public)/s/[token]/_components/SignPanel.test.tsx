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
vi.mock("./SignatureCanvas", () => ({ SignatureCanvas: () => null }));
vi.mock("./DeclinePanel", () => ({ DeclinePanel: () => null }));

const field = { type: "TEXT", pageNumber: 1, xPercent: 0.1, yPercent: 0.1, widthPercent: 0.2, heightPercent: 0.05, label: "Job title", required: true, value: null, hasSignature: false };
const session = {
  envelope: { message: null },
  documents: [{ id: "d", fileName: "Share transfer.pdf", pageCount: 1, fields: [{ ...field, id: "job" }] }],
} as unknown as SigningSessionView;

describe("SignPanel", () => {
  it("asks the form to focus the first wrong field, and names it on its box", () => {
    const html = renderToStaticMarkup(<SignPanel token="made-up" session={session} problems={[{ fieldId: "job", why: "long" }]} />);
    expect(form.focusId).toBe("answer-job");
    expect(html).toContain('aria-label="Back to answer for Job title"');
  });
});
