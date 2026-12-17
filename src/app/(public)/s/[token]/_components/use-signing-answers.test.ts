import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SignDocument } from "../_lib/signing-model";
import { useSigningAnswers } from "./use-signing-answers";

// A small stand-in for React: state and refs persist between calls, and effects run at once. Each call is one render.
const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, effects: [] as (() => unknown)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = typeof initial === "function" ? (initial as () => unknown)() : initial;
    const set = (value: unknown) => {
      hooks.slots[index] = typeof value === "function" ? (value as (previous: unknown) => unknown)(hooks.slots[index]) : value;
    };
    return [hooks.slots[index], set];
  },
  useRef: (initial: unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = { current: initial };
    return hooks.slots[index];
  },
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));

const store = new Map<string, string>();
const field = (id: string, type: string, value = "") => ({
  id,
  documentId: "d1",
  documentName: "Share transfer.pdf",
  type,
  page: 1,
  x: 0,
  y: 0,
  width: 0.1,
  height: 0.1,
  name: id,
  required: true,
  value,
});
const documents: SignDocument[] = [
  { id: "d1", name: "Share transfer.pdf", pageCount: 1, fileUrl: "/u", fields: [field("company", "COMPANY", "Kopi Lane"), field("sig", "SIGNATURE")] },
];

// One render: reset the hook cursor, call the hook, then run its effects.
function useHookOnce(token: string, frozen: boolean) {
  hooks.next = 0;
  hooks.effects.length = 0;
  const result = useSigningAnswers(token, documents, frozen);
  hooks.effects.splice(0).forEach((effect) => effect());
  return result;
}

describe("useSigningAnswers", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    store.clear();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts from the loaded values and restores what this tab saved", async () => {
    store.set("oak-sign-answers:tok", JSON.stringify({ "field-company": "Kopi Lane Pte" }));
    useHookOnce("tok", false);
    const second = useHookOnce("tok", false);
    expect(second.answers.fields.company).toBe("Kopi Lane Pte");
  });

  it("saves a change under the token's key", async () => {
    useHookOnce("tok", false);
    const result = useHookOnce("tok", false);
    result.setField("company", "Kopi Lane Pte");
    expect(JSON.parse(store.get("oak-sign-answers:tok")!)).toEqual({ "field-company": "Kopi Lane Pte", "field-sig": "" });
  });

  it("reads and writes nothing when frozen (the staff preview)", async () => {
    store.set("oak-sign-answers:tok", JSON.stringify({ "field-company": "Saved" }));
    const frozen = useHookOnce("tok", true);
    expect(frozen.answers.fields.company).toBe("Kopi Lane");
    frozen.setField("company", "Changed");
    expect(store.get("oak-sign-answers:tok")).toBe(JSON.stringify({ "field-company": "Saved" }));
  });

  it("does not write before the restore has run", async () => {
      hooks.next = 0;
    hooks.effects.length = 0;
    // The effects are not run here, so the restore has not happened yet.
    const result = useSigningAnswers("tok", documents, false);
    result.remember();
    expect(store.has("oak-sign-answers:tok")).toBe(false);
  });

  it("keeps working when storage throws", async () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    const result = useHookOnce("tok", false);
    expect(() => result.setField("company", "Kopi Lane Pte")).not.toThrow();
  });

  it("keeps the picture and the box it was applied to in one change", () => {
    useHookOnce("tok", false);
    useHookOnce("tok", false).signField("signature", "sig", "data:image/png;base64,AAAA");
    const after = useHookOnce("tok", false);
    expect(after.answers.fields.sig).toBe("on");
    expect(after.answers.signature).toBe("data:image/png;base64,AAAA");
    expect(JSON.parse(store.get("oak-sign-answers:tok")!)).toMatchObject({ "field-sig": "on", signature: "data:image/png;base64,AAAA" });
  });
});
