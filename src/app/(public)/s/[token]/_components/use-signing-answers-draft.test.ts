import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { savedAnswersKey } from "../_lib/saved-answers-key";
import type { SignDocument } from "../_lib/signing-model";
import { useSigningAnswers } from "./use-signing-answers";

// The page's answers start from the server's saved draft. This tab's session copy only wins when it is at least as new.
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

const TOKEN = "made-up-token";
const store = new Map<string, string>();
const documents: SignDocument[] = [
  {
    id: "d1",
    name: "Made-up contract.pdf",
    pageCount: 1,
    fileUrl: "/s/made-up-token/documents/d1/file",
    fields: [
      { id: "f1", documentId: "d1", documentName: "Made-up contract.pdf", type: "TEXT", page: 1, x: 0.1, y: 0.1, width: 0.2, height: 0.05, name: "Name", required: true, value: "" },
    ],
  },
];

// One render, then the effects, then a second render that shows the restored answers.
function useRestored(draft: DraftAnswers | null) {
  hooks.slots.length = 0; // each call is a fresh page load
  const useAnswersOnce = () => {
    hooks.next = 0;
    hooks.effects.length = 0;
    const result = useSigningAnswers(TOKEN, documents, false, draft);
    hooks.effects.splice(0).forEach((effect) => effect());
    return result;
  };
  useAnswersOnce();
  return useAnswersOnce();
}

const useRestoredText = (draft: DraftAnswers | null) => useRestored(draft).answers.fields.f1;

const draftAt = (revision: number, text: string): DraftAnswers => ({ revision, fields: { f1: text }, signature: "", initials: "" });

describe("useSigningAnswers with the server draft", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    store.clear();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("restores the server draft when this tab has no copy", () => {
    expect(useRestoredText(draftAt(3, "Server"))).toBe("Server");
  });

  it("drops a session copy that is older than the server draft", () => {
    store.set(savedAnswersKey(TOKEN), JSON.stringify({ "field-f1": "Local", revision: "2" }));
    expect(useRestoredText(draftAt(3, "Server"))).toBe("Server");
  });

  it("keeps the session copy when it is as new as the server draft or newer", () => {
    store.set(savedAnswersKey(TOKEN), JSON.stringify({ "field-f1": "Local", revision: "3" }));
    expect(useRestoredText(draftAt(3, "Server"))).toBe("Local");
    store.set(savedAnswersKey(TOKEN), JSON.stringify({ "field-f1": "Local", revision: "4" }));
    expect(useRestoredText(draftAt(3, "Server"))).toBe("Local");
  });

  it("lays what this tab could not save over a newer draft, and carries on from the higher revision", () => {
    store.set(savedAnswersKey(TOKEN), JSON.stringify({ "field-f1": "Typed here", revision: "6", changed: "field-f1" }));
    expect(useRestoredText(draftAt(20, "Phone"))).toBe("Typed here");
    expect(useRestored(draftAt(20, "Phone")).revision).toBe(20);
    expect(useRestored(draftAt(2, "Phone")).revision).toBe(6);
  });

  // A failed save may have landed, so the copy still names that answer after it is changed back.
  it("keeps an answer in doubt in the list of what this tab changed", () => {
    const restored = useRestored(draftAt(3, "Server"));
    restored.noteSave(4, restored.saved, ["field-f1"]);
    expect(JSON.parse(store.get(savedAnswersKey(TOKEN)) ?? "{}")).toMatchObject({ "field-f1": "Server", changed: "field-f1", revision: "4" });
  });

  it("treats an old session copy with no revision as revision 0: it wins only when there is no draft", () => {
    store.set(savedAnswersKey(TOKEN), JSON.stringify({ "field-f1": "Local" }));
    expect(useRestoredText(draftAt(0, ""))).toBe("Local");
    expect(useRestoredText(draftAt(2, "Server"))).toBe("Server");
  });
});
