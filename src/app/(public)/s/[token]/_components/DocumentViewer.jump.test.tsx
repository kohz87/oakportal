import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scrollToField } from "../_lib/scroll-to-field";
import { DocumentViewer } from "./DocumentViewer";

// The component runs as a plain function: refs and state persist between calls, and an effect runs when its dependencies change.
const slots = vi.hoisted(() => ({ values: [] as unknown[], deps: [] as (unknown[] | undefined)[], next: 0, status: "loading" }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => [initial, () => undefined],
  useRef: (initial: unknown) => {
    const index = slots.next++;
    if (!(index in slots.values)) slots.values[index] = { current: initial };
    return slots.values[index];
  },
  useEffect: (effect: () => unknown, deps?: unknown[]) => {
    const index = slots.next++;
    const previous = slots.deps[index];
    if (previous && deps && deps.every((value, i) => Object.is(value, previous[i]))) return;
    slots.deps[index] = deps;
    effect();
  },
}));
vi.mock("./use-pdf-pages", () => ({ usePdfPages: () => ({ status: slots.status, sizes: [], retry: () => undefined }) }));
vi.mock("./use-online", () => ({ useOnline: () => true }));
vi.mock("../_lib/scroll-to-field", () => ({ scrollToField: vi.fn() }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/render-pdf-page", () => ({ renderPdfPage: vi.fn() }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/load-pdf-document", () => ({ loadPdfDocument: vi.fn() }));

describe("DocumentViewer jumps", () => {
  const field = { id: "f1", documentId: "d1", documentName: "Share transfer.pdf", type: "TEXT", page: 1, x: 0.1, y: 0.1, width: 0.2, height: 0.05, name: "Company", required: true, value: "" };
  const doc = { id: "d1", name: "Share transfer.pdf", pageCount: 1, fileUrl: "/s/made-up/documents/d1/file", fields: [field] };
  const run = (visible: boolean, status: string, nonce = 1) => {
    slots.next = 0;
    slots.status = status;
    DocumentViewer({ doc, marks: [], answers: { fields: {}, signature: "", initials: "" }, currentId: "f1", invalidIds: [], jump: { id: "f1", nonce }, zoom: 1, visible, onActivate: () => undefined, onReload: () => undefined });
  };

  beforeEach(() => {
    slots.values.length = 0;
    slots.deps.length = 0;
    vi.mocked(scrollToField).mockClear();
    vi.stubGlobal("document", { getElementById: () => ({}) });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("scrolls again when the pages arrive, then leaves the signer where they are on coming back to the tab", () => {
    run(true, "loading");
    run(true, "ready");
    expect(scrollToField).toHaveBeenCalledTimes(2);
    run(false, "ready");
    run(true, "ready");
    expect(scrollToField).toHaveBeenCalledTimes(2);
  });

  it("goes back when the same field is asked for again", () => {
    run(true, "ready", 1);
    run(true, "ready", 2);
    expect(scrollToField).toHaveBeenCalledTimes(2);
  });
});
