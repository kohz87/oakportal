import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../tests/helpers/find-element";
import type { SignDocument, SignField } from "../_lib/signing-model";
import { SignatureDialog } from "./SignatureDialog";
import { SigningDocuments } from "./SigningDocuments";
import { SigningHeader } from "./SigningHeader";
import { SigningSurface } from "./SigningSurface";
import { TextFieldDialog } from "./TextFieldDialog";

// The surface runs as a plain function with state, refs and effects that persist between calls, and the real answer store.
const slots = vi.hoisted(() => ({ values: [] as unknown[], deps: [] as (unknown[] | undefined)[], next: 0 }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = slots.next++;
    if (!(index in slots.values)) slots.values[index] = typeof initial === "function" ? (initial as () => unknown)() : initial;
    const set = (value: unknown) => {
      slots.values[index] = typeof value === "function" ? (value as (previous: unknown) => unknown)(slots.values[index]) : value;
    };
    return [slots.values[index], set];
  },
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
vi.mock("./use-draft-save", () => ({
  useDraftSave: () => ({ status: "idle", unsaved: false, flush: () => Promise.resolve("saved"), retry: () => undefined, pause: () => undefined, resume: () => undefined }),
}));
vi.mock("./use-online", () => ({ useOnline: () => true }));
vi.mock("./use-leave-warning", () => ({ useLeaveWarning: () => () => undefined }));
vi.mock("./use-keepalive", () => ({ useKeepalive: () => undefined }));
vi.mock("./use-sticky-offsets", () => ({ useStickyOffsets: () => undefined }));

describe("signing on the page, from a box to the posted form", () => {
  const field = (id: string, documentId: string, type: string): SignField => ({ id, documentId, documentName: documentId, type, page: 1, x: 0.1, y: 0.1, width: 0.3, height: 0.05, name: type, required: true, value: "" });
  const documents: SignDocument[] = [
    { id: "d1", name: "Share transfer.pdf", pageCount: 1, fileUrl: "/s/made-up/documents/d1/file", fields: [field("name", "d1", "NAME"), field("tick", "d1", "CHECKBOX")] },
    { id: "d2", name: "Terms.pdf", pageCount: 1, fileUrl: "/s/made-up/documents/d2/file", fields: [field("sig", "d2", "SIGNATURE")] },
  ];
  const picture = "data:image/png;base64,AAAA";
  const render = () => {
    slots.next = 0;
    return SigningSurface({ token: "made-up", title: "Share transfer", from: "", signerName: "Mei Ling Tan", initialsSuggestion: "MLT", documents, marks: [], problems: [], focusFieldId: null, frozen: false });
  };
  const shown = () => findElement<{ activeId: string; currentId: string | null; onActivate(f: SignField, box: null): void }>(render(), SigningDocuments)!.props;
  const header = () => findElement<{ action: { label: string }; onAction(): void }>(render(), SigningHeader)!.props;
  // The hidden inputs of the form, by name.
  function posted(): Record<string, unknown> {
    const form = findElement<{ children: unknown }>(render(), "form")!;
    const inputs = (form.props.children as unknown[]).flat(2).filter(Boolean) as { props: { name: string; value: string } }[];
    return Object.fromEntries(inputs.map((input) => [input.props.name, input.props.value]));
  }

  beforeEach(() => {
    slots.values.length = 0;
    slots.deps.length = 0;
    vi.stubGlobal("window", { addEventListener: () => undefined, removeEventListener: () => undefined });
    vi.stubGlobal("sessionStorage", { getItem: () => null, setItem: () => undefined });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("leads across the documents, and posts what each box was given", () => {
    render();
    header().onAction();
    expect(shown()).toMatchObject({ activeId: "d1", currentId: "name" });
    shown().onActivate(documents[0]!.fields[0]!, null);
    findElement<{ onSave(value: string): void }>(render(), TextFieldDialog)!.props.onSave("Mei Ling Tan");

    header().onAction();
    expect(shown()).toMatchObject({ currentId: "tick" });
    shown().onActivate(documents[0]!.fields[1]!, null);

    header().onAction();
    expect(shown()).toMatchObject({ activeId: "d2", currentId: "sig" });
    shown().onActivate(documents[1]!.fields[0]!, null);
    findElement<{ onUse(dataUrl: string): void }>(render(), SignatureDialog)!.props.onUse(picture);

    expect(header().action.label).toBe("Finish signing");
    expect(posted()).toEqual({ "field-name": "Mei Ling Tan", "field-tick": "on", signature: picture });
  });

  it("ticks a box and names it in the same tap, and unticks it on the next", () => {
    const tick = documents[0]!.fields[1]!;
    render();
    shown().onActivate(tick, null);
    // Current is what puts the caption with the box's name beside it, so both arrive together.
    expect(shown()).toMatchObject({ currentId: "tick" });
    expect(posted()).toMatchObject({ "field-tick": "on" });

    shown().onActivate(tick, null);
    expect(shown()).toMatchObject({ currentId: "tick" });
    expect(posted()).toMatchObject({ "field-tick": "" });
  });
});
