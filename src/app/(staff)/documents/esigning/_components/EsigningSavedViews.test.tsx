import Link from "next/link";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import type { EnvelopeListParams } from "../_lib/read-envelope-list-params";
import { EsigningSavedViews } from "./EsigningSavedViews";

// State and effects are kept in slots; the browser's storage is a fake. No DOM, no network.
const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const { mockReactHooks } =
    await import("../../../../../../tests/helpers/mock-react-hooks");
  return mockReactHooks(await original<typeof import("react")>(), slots);
});

const KEY = "views-test";
const store = new Map<string, string>();
const params: EnvelopeListParams = {
  tab: "all",
  q: "",
  company: "",
  view: "table",
  page: 1,
};

beforeEach(() => {
  slots.values.length = 0;
  store.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    },
  });
});

describe("EsigningSavedViews with the Company search", () => {
  // One render after mount (the saved views are read in an effect, then drawn).
  const render = (current: EnvelopeListParams = params) => {
    slots.next = 0;
    EsigningSavedViews({ params: current, storageKey: KEY });
    slots.next = 0;
    return EsigningSavedViews({ params: current, storageKey: KEY });
  };
  const chips = (tree: ReturnType<typeof render>) =>
    findElements(tree, (element) => element.type === Link);

  it("still reads a view saved before the company search, and links to it with no company", () => {
    store.set(
      KEY,
      JSON.stringify([
        { name: "ZZ UX TEST old", tab: "wait", q: "one", view: "cards" },
      ]),
    );
    const [chip] = chips(render({ ...params, company: "" }));
    expect(chip!.props.children).toBe("ZZ UX TEST old");
    expect(chip!.props.href).toBe(
      "/documents/esigning?tab=wait&q=one&view=cards",
    );
  });

  it("saves the company text with the view, and the chip links with it", () => {
    const tree = render({ ...params, company: "ZZ UX TEST" });
    // Type a name, render again, then submit the form.
    const input = findElements(
      tree,
      (element) => element.props.name === "viewName",
    )[0]!;
    input.props.onChange({ target: { value: "ZZ UX TEST view" } });
    const typed = render({ ...params, company: "ZZ UX TEST" });
    findElements(
      typed,
      (element) => element.type === "form",
    )[0]!.props.onSubmit({ preventDefault() {} });
    expect(JSON.parse(store.get(KEY)!)).toEqual([
      {
        name: "ZZ UX TEST view",
        tab: "all",
        q: "",
        company: "ZZ UX TEST",
        view: "table",
      },
    ]);
    const [chip] = chips(render({ ...params, company: "ZZ UX TEST" }));
    expect(chip!.props.href).toBe("/documents/esigning?company=ZZ+UX+TEST");
  });

  it("does not mark a view as current when its company text differs", () => {
    store.set(
      KEY,
      JSON.stringify([
        {
          name: "ZZ UX TEST a",
          tab: "all",
          q: "",
          company: "ZZ UX TEST Alpha",
          view: "table",
        },
      ]),
    );
    expect(
      chips(render({ ...params, company: "ZZ UX TEST Beta" }))[0]!.props
        .className,
    ).not.toContain("on");
    expect(
      chips(render({ ...params, company: "ZZ UX TEST Alpha" }))[0]!.props
        .className,
    ).toContain("on");
  });
});
