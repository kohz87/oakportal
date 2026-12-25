import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../tests/helpers/find-element";
import type { SignDocument, SignField, SigningAnswers } from "../_lib/signing-model";
import { SigningDocuments } from "./SigningDocuments";
import { SigningSurface } from "./SigningSurface";

// The answer store, the connection, and the leave guard are replaced, so the surface runs without a browser.
const state = vi.hoisted(() => ({
  online: true,
  saveRevision: 0,
  answers: { fields: {}, signature: "", initials: "" } as SigningAnswers,
  remember: vi.fn(),
  allowLeave: vi.fn(),
}));
vi.mock("./use-signing-answers", () => ({
  useSigningAnswers: () => ({
    answers: state.answers,
    setField: vi.fn(),
    signField: vi.fn(),
    removePicture: vi.fn(),
    saved: state.answers,
    ready: true,
    noteSave: vi.fn(),
    revision: 7,
    remember: state.remember,
  }),
}));
vi.mock("./use-draft-save", () => ({
  useDraftSave: (input: { revision: number }) => {
    state.saveRevision = input.revision;
    return { status: "idle", unsaved: false, flush: () => Promise.resolve("saved"), retry: () => undefined, pause: () => undefined, resume: () => undefined };
  },
}));
vi.mock("./use-online", () => ({ useOnline: () => state.online }));
vi.mock("./use-leave-warning", () => ({ useLeaveWarning: () => state.allowLeave }));
vi.mock("./use-keepalive", () => ({ useKeepalive: () => undefined }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/render-pdf-page", () => ({ renderPdfPage: vi.fn() }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/load-pdf-document", () => ({ loadPdfDocument: vi.fn() }));
// Hooks stand in for React's state, so the surface's own state reads its initial values.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => [typeof initial === "function" ? (initial as () => unknown)() : initial, () => undefined],
  useRef: (initial: unknown) => ({ current: initial }),
  useEffect: () => undefined,
}));

describe("SigningSurface", () => {
  const field = (over: Partial<SignField>): SignField => ({
    id: "f",
    documentId: "d1",
    documentName: "Share transfer.pdf",
    type: "TEXT",
    page: 1,
    x: 0.1,
    y: 0.1,
    width: 0.3,
    height: 0.05,
    name: "Company",
    required: true,
    value: "",
    ...over,
  });
  const documents: SignDocument[] = [
    {
      id: "d1",
      name: "Share transfer.pdf",
      pageCount: 1,
      fileUrl: "/s/made-up/documents/d1/file",
      fields: [field({ id: "company" }), field({ id: "sig", type: "SIGNATURE", name: "Signature" }), field({ id: "date", type: "DATE_SIGNED" })],
    },
  ];
  const base = {
    token: "made-up",
    title: "Share transfer",
    from: "From Mei Ling Tan · Kopi Lane Pte",
    signerName: "Mei Ling Tan",
    initialsSuggestion: "MLT",
    documents,
    marks: [],
    problems: [],
    focusFieldId: null,
    frozen: false,
  };
  const picture = "data:image/png;base64,AAAA";

  // The form's submit handler, from the surface's own tree.
  function submit(signature: string, applied = signature !== "") {
    state.answers = { fields: { company: "Kopi Lane Pte", sig: applied ? "on" : "" }, signature, initials: "" };
    const tree = SigningSurface(base);
    const form = findElement<{ onSubmit(event: unknown): void }>(tree, "form")!;
    const event = { preventDefault: vi.fn() };
    form.props.onSubmit(event);
    return event;
  }

  it("saves on from the revision of the answers it restored", () => {
    renderToStaticMarkup(<SigningSurface {...base} />);
    expect(state.saveRevision).toBe(7);
  });

  it("posts to the sign route for this link", () => {
    state.answers = { fields: {}, signature: "", initials: "" };
    const html = renderToStaticMarkup(<SigningSurface {...base} />);
    expect(html).toContain('action="/s/made-up/sign"');
    expect(html).toContain('method="post"');
  });

  it("carries one hidden input for each answer, whichever document shows", () => {
    state.answers = { fields: { company: "Kopi Lane Pte" }, signature: "", initials: "" };
    const html = renderToStaticMarkup(<SigningSurface {...base} />);
    expect(html).toContain('name="field-company" value="Kopi Lane Pte"');
    expect(html).toContain('name="field-sig" value=""');
    expect(html).not.toContain('name="field-date"');
  });

  it("posts a ticked box as on, which is what the server reads", () => {
    state.answers = { fields: { agree: "on" }, signature: "", initials: "" };
    const withBox = [{ ...documents[0]!, fields: [field({ id: "agree", type: "CHECKBOX", name: "Confirm" })] }];
    expect(renderToStaticMarkup(<SigningSurface {...base} documents={withBox} />)).toContain('name="field-agree" value="on"');
  });

  it("has a signature input only when there is a signature box, and no initials input without one", () => {
    state.answers = { fields: {}, signature: "", initials: "" };
    const html = renderToStaticMarkup(<SigningSurface {...base} />);
    expect(html).toContain('name="signature"');
    expect(html).not.toContain('name="initials"');
  });

  it("names the letters that can't be printed from the answer in this browser, in the list", () => {
    state.answers = { fields: { company: "Kopi ส" }, signature: "", initials: "" };
    const html = renderToStaticMarkup(<SigningSurface {...base} problems={[{ fieldId: "company", message: '"Company" has characters that can\'t be printed. Use other letters.', at: [5] }]} />);
    expect(html).toContain("Use other letters for: ส");
  });

  it("says in one line that others may still fill in boxes, and only then", () => {
    const line = "Others are signing too and may still fill in boxes on these documents.";
    expect(renderToStaticMarkup(<SigningSurface {...base} othersNote="filling" />).split(line)).toHaveLength(2);
    expect(renderToStaticMarkup(<SigningSurface {...base} />)).not.toContain(line);
  });

  it("asks to refresh when what others filled in could not be read", () => {
    expect(renderToStaticMarkup(<SigningSurface {...base} othersNote="unread" />)).toContain("We couldn&#x27;t show what others filled in. Refresh the page before you sign.");
    expect(renderToStaticMarkup(<SigningSurface {...base} />)).not.toContain("Refresh the page before you sign.");
  });

  it("stops the post with no signature, and does not save or allow leaving", () => {
    state.online = true;
    state.remember.mockClear();
    state.allowLeave.mockClear();
    const event = submit("");
    expect(event.preventDefault).toHaveBeenCalled();
    expect(state.remember).not.toHaveBeenCalled();
    expect(state.allowLeave).not.toHaveBeenCalled();
  });

  it("lets the post through with a signature, after saving the answers", () => {
    state.online = true;
    state.remember.mockClear();
    state.allowLeave.mockClear();
    const event = submit(picture);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(state.remember).toHaveBeenCalled();
    expect(state.allowLeave).toHaveBeenCalled();
  });

  it("stops the post when a box has not been signed, although there is a signature", () => {
    state.online = true;
    expect(submit(picture, false).preventDefault).toHaveBeenCalled();
  });

  it("stops the post while the browser is offline", () => {
    state.online = false;
    const event = submit(picture);
    expect(event.preventDefault).toHaveBeenCalled();
    state.online = true;
  });

  it("says there is no connection inside the sticky header, without offering a reload that could not work", () => {
    state.online = false;
    const html = renderToStaticMarkup(<SigningSurface {...base} />);
    state.online = true;
    expect(html.slice(html.indexOf("<header"), html.indexOf("</header>"))).toContain("No connection");
    expect(html).not.toContain(">Try again<");
  });

  it("saves the answers and lifts the leave warning before a reload asked for in the page", () => {
    state.answers = { fields: {}, signature: "", initials: "" };
    state.remember.mockClear();
    state.allowLeave.mockClear();
    const reload = vi.fn();
    vi.stubGlobal("window", { location: { reload } });
    const documentsElement = findElement<{ onReload(): void }>(SigningSurface(base), SigningDocuments);
    documentsElement?.props.onReload();
    vi.unstubAllGlobals();
    expect(state.remember).toHaveBeenCalled();
    expect(state.allowLeave).toHaveBeenCalled();
    expect(reload).toHaveBeenCalled();
  });

  it("has no menu and no document picker in the staff preview", () => {
    const html = renderToStaticMarkup(<SigningSurface {...base} frozen />);
    expect(html).not.toContain("More actions");
    expect(html).toContain("Share transfer");
  });

  it("opens the document of the field it was asked to show", () => {
    const second: SignDocument = { id: "d2", name: "Terms.pdf", pageCount: 1, fileUrl: "/s/made-up/documents/d2/file", fields: [field({ id: "later", documentId: "d2" })] };
    const tree = SigningSurface({ ...base, documents: [...documents, second], focusFieldId: "later" });
    const documentsElement = findElement<{ activeId: string; jump: { id: string } | null }>(tree, SigningDocuments);
    expect(documentsElement?.props.activeId).toBe("d2");
    expect(documentsElement?.props.jump?.id).toBe("later");
  });

  it("offers Reload instead of saving over a saved draft that could not be read", () => {
    state.answers = { fields: {}, signature: "", initials: "" };
    const html = renderToStaticMarkup(<SigningSurface {...base} draft={null} />);
    expect(html).toContain("Not saved.");
    expect(html).toContain("Reload");
    expect(renderToStaticMarkup(<SigningSurface {...base} frozen draft={null} />)).not.toContain("Not saved.");
  });
});
