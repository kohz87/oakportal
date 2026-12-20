import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { findElements } from "../../../../../../tests/helpers/find-elements";

const state = vi.hoisted(() => ({ on: false, slots: { values: [] as unknown[], next: 0 } }));
// While state.on is set, state and effects are kept in slots (see tests/helpers/mock-react-hooks); otherwise React is untouched, for the markup tests.
vi.mock("react", async (original) => {
  const real = await original<typeof import("react")>();
  const fake = (await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(real, state.slots);
  return {
    ...real,
    useState: (initial: unknown) => (state.on ? fake.useState(initial) : real.useState(initial as never)),
    useEffect: (effect: () => void, deps?: unknown[]) => (state.on ? fake.useEffect(effect, deps) : real.useEffect(effect, deps)),
  };
});
vi.mock("@/app/(public)/s/[token]/_components/DrawPad", () => ({ DrawPad: () => null }));
vi.mock("@/app/(public)/s/[token]/_components/TypePad", () => ({ TypePad: () => null }));
vi.mock("@/app/(public)/s/[token]/_components/UploadPad", () => ({ UploadPad: () => null }));

import { PublicFormSignatureControl, SIGNATURE_APPLY_EVENT } from "./PublicFormSignatureControl";
import { PublicSignatureDialog } from "./PublicSignatureDialog";

const field = { key: "SIG", isRequired: true, isReadOnly: false };
const aria = { "aria-describedby": "sig-err", "aria-invalid": true as const };

const PICTURE = "data:image/png;base64,iVBORw0KGgo=";
const OTHER_PICTURE = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

describe("PublicFormSignatureControl", () => {
  const listeners = new Set<(event: Event) => void>();
  let otherKeys: string[] = [];

  beforeEach(() => {
    state.slots.values.length = 0;
    listeners.clear();
    otherKeys = [];
    // A minimal window and document: the control listens for the apply event and looks for the other signature boxes.
    vi.stubGlobal("window", {
      addEventListener: (_type: string, listener: (event: Event) => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: (event: Event) => void) => listeners.delete(listener),
      dispatchEvent: (event: Event) => {
        for (const listener of listeners) listener(event);
        return true;
      },
    });
    vi.stubGlobal("document", {
      querySelectorAll: () => ["SIG", ...otherKeys].map((key) => ({ getAttribute: () => key })),
    });
  });
  afterEach(() => {
    state.on = false;
    vi.unstubAllGlobals();
  });

  // Each call reads the hooks from the first slot again, as a render does. The first call is the server markup; the mount effect
  // then switches the second to the script version.
  const render = (value = "") => {
    state.on = true;
    state.slots.next = 0;
    return PublicFormSignatureControl({ field, value, id: "sig", aria: {} });
  };
  const mounted = (value = "") => {
    render(value);
    return render(value);
  };
  const hidden = (tree: ReturnType<typeof render>) => findElements(tree, (el) => el.props.name === "signature-image:SIG")[0];
  const preview = (tree: ReturnType<typeof render>) => findElements(tree, (el) => el.props.alt === "Signature preview")[0];
  const buttonText = (tree: ReturnType<typeof render>) =>
    findElements(tree, (el) => "onClick" in el.props && typeof el.props.children === "string").map((el) => el.props.children as string);
  const adopt = (dataUrl: string, applyToAll = false) =>
    findElement<{ onAdopt: (url: string, all: boolean) => void }>(render(), PublicSignatureDialog)!.props.onAdopt(dataUrl, applyToAll);

  it("the signature box opens the dialog too, and names its action", () => {
    const tree = mounted();
    const box = findElements(tree, (el) => el.props.className === "pub-sig-box")[0]!;
    expect(box.props["aria-label"]).toBe("Add your signature");
    box.props.onClick();
    expect(findElement<{ open: boolean }>(render(), PublicSignatureDialog)!.props.open).toBe(true);
  });

  it("server render shows the typed name box", () => {
    const markup = renderToStaticMarkup(<PublicFormSignatureControl field={field} value="" id="sig" aria={{}} />);
    expect(markup).toContain('name="answer:SIG"');
    expect(markup).not.toContain("Add signature");
  });

  it("after mount the box and Add signature button show", () => {
    const before = render();
    expect(buttonText(before)).toEqual([]);
    const tree = mounted();
    expect(findElements(tree, (el) => el.props.className === "pub-sig-box")).toHaveLength(1);
    expect(buttonText(tree)).toEqual(["Add signature"]);
    expect(hidden(tree)).toBeUndefined();
    expect(preview(tree)).toBeUndefined();
  });

  it("adopting a picture fills the hidden input and shows the preview", () => {
    mounted();
    adopt(PICTURE);
    const tree = render();
    expect(hidden(tree)!.props.value).toBe(PICTURE);
    expect(hidden(tree)!.props.type).toBe("hidden");
    expect(preview(tree)!.props.src).toBe(PICTURE);
    expect(buttonText(tree)).toEqual(["Edit", "Clear"]);
    // The typed box stops posting, so the picture is not overridden by a typed name.
    expect(findElements(tree, (el) => el.props.placeholder === "Type your name")[0]!.props.name).toBeUndefined();
    expect(findElement<{ open: boolean }>(tree, PublicSignatureDialog)!.props.open).toBe(false);
  });

  it("Clear empties it", () => {
    mounted();
    adopt(PICTURE);
    findElements(render(), (el) => el.props.children === "Clear")[0]!.props.onClick();
    const tree = render();
    expect(hidden(tree)).toBeUndefined();
    expect(preview(tree)).toBeUndefined();
    expect(buttonText(tree)).toEqual(["Add signature"]);
  });

  it("an apply-to-all event fills this control", () => {
    mounted();
    const event = (keys: string[], dataUrl: string) => new CustomEvent(SIGNATURE_APPLY_EVENT, { detail: { dataUrl, keys } });
    // Another control's event, naming other keys, leaves this one alone.
    window.dispatchEvent(event(["ZZ_OTHER"], OTHER_PICTURE));
    expect(hidden(render())).toBeUndefined();
    window.dispatchEvent(event(["ZZ_OTHER", "SIG"], PICTURE));
    const tree = render();
    expect(hidden(tree)!.props.value).toBe(PICTURE);
    expect(preview(tree)!.props.src).toBe(PICTURE);
  });

  it("applying to all sends the picture to the other signature boxes", () => {
    otherKeys = ["ZZ_ONE", "ZZ_TWO"];
    mounted();
    findElements(render(), (el) => el.props.children === "Add signature")[0]!.props.onClick();
    const open = render();
    expect(findElement<{ showApplyToAll: boolean; open: boolean }>(open, PublicSignatureDialog)!.props).toMatchObject({ showApplyToAll: true, open: true });
    const seen: { dataUrl: string; keys: string[] }[] = [];
    window.addEventListener(SIGNATURE_APPLY_EVENT, (event) => seen.push((event as CustomEvent).detail));
    adopt(PICTURE, true);
    expect(seen).toEqual([{ dataUrl: PICTURE, keys: ["ZZ_ONE", "ZZ_TWO"] }]);
  });

  it("a stored data URL shows as the preview and is posted back", () => {
    const before = render(PICTURE);
    expect(findElements(before, (el) => el.props.name === "signature-image:SIG")[0]!.props.value).toBe(PICTURE);
    state.slots.values.length = 0;
    const tree = mounted(PICTURE);
    expect(preview(tree)!.props.src).toBe(PICTURE);
    expect(hidden(tree)!.props.value).toBe(PICTURE);
    expect(buttonText(tree)).toEqual(["Edit", "Clear"]);
  });

  it("read-only has no buttons", () => {
    const markup = renderToStaticMarkup(<PublicFormSignatureControl field={{ ...field, isReadOnly: true }} value="Made up" id="sig" aria={{}} />);
    expect(markup).not.toContain("<button");
    expect(markup).toContain("Made up");
  });

  it("the error is linked to the box", () => {
    const markup = renderToStaticMarkup(<PublicFormSignatureControl field={field} value="" id="sig" aria={aria} />);
    expect(markup).toContain('aria-describedby="sig-err"');
  });
});
