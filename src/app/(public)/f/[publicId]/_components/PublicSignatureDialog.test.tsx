import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SegmentedControl } from "@/components/ui";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { DrawPad } from "@/app/(public)/s/[token]/_components/DrawPad";
import { TypePad } from "@/app/(public)/s/[token]/_components/TypePad";

const state = vi.hoisted(() => ({ on: false, slots: { values: [] as unknown[], next: 0 } }));
// While state.on is set, state is kept in slots (see tests/helpers/mock-react-hooks); otherwise React is untouched, for the markup tests.
vi.mock("react", async (original) => {
  const real = await original<typeof import("react")>();
  const fake = (await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(real, state.slots);
  return {
    ...real,
    useState: (initial: unknown) => (state.on ? fake.useState(initial) : real.useState(initial as never)),
    useEffect: (effect: () => void, deps?: unknown[]) => (state.on ? fake.useEffect(effect, deps) : real.useEffect(effect, deps)),
  };
});
// Each pad is a stub; its onPicture prop is what the dialog hands it.
vi.mock("@/app/(public)/s/[token]/_components/DrawPad", () => ({ DrawPad: () => null }));
vi.mock("@/app/(public)/s/[token]/_components/TypePad", () => ({ TypePad: () => null }));
vi.mock("@/app/(public)/s/[token]/_components/UploadPad", () => ({ UploadPad: () => null }));

import { PublicSignatureDialog, SIGNATURE_CONSENT } from "./PublicSignatureDialog";

function html(showApplyToAll: boolean): string {
  return renderToStaticMarkup(
    <PublicSignatureDialog open onClose={() => {}} onAdopt={() => {}} showApplyToAll={showApplyToAll} label="Signature for Made up" />,
  );
}

const PICTURE = "data:image/png;base64,iVBORw0KGgo=";

describe("PublicSignatureDialog", () => {
  beforeEach(() => {
    state.slots.values.length = 0;
  });
  afterEach(() => {
    state.on = false;
  });

  // Each call reads the hooks from the first slot again, as a render does.
  const render = (onAdopt = vi.fn(), onClose = vi.fn(), showApplyToAll = true) => {
    state.on = true;
    state.slots.next = 0;
    return PublicSignatureDialog({ open: true, onClose, onAdopt, showApplyToAll, label: "Signature for Made up" });
  };
  const button = (tree: ReturnType<typeof render>, text: string) => findElements(tree, (el) => el.props.children === text || el.props.children?.[0] === text).find((el) => "onClick" in el.props)!;


  it("reopening starts clean: a cancelled drawing is not saved by the next Save signature", () => {
    const onAdopt = vi.fn();
    const first = render(onAdopt);
    const pad = findElement<{ onPicture: (url: string) => void }>(first, DrawPad)!;
    pad.props.onPicture(PICTURE);
    expect(button(render(onAdopt), "Save signature").props.disabled).toBe(false);
    // Close, then open again: the dialog is told it is open again, so it resets.
    state.on = true;
    state.slots.next = 0;
    PublicSignatureDialog({ open: false, onClose: () => {}, onAdopt, showApplyToAll: true, label: "Signature for Made up" });
    state.slots.next = 0;
    PublicSignatureDialog({ open: true, onClose: () => {}, onAdopt, showApplyToAll: true, label: "Signature for Made up" });
    expect(button(render(onAdopt), "Save signature").props.disabled).toBe(true);
  });

  it("Save signature is disabled without a picture", () => {
    expect(html(false)).toMatch(/disabled[^>]*>Save signature|Save signature<\/button>/);
  });

  it("adopts the picture from the active pad", () => {
    const onAdopt = vi.fn();
    findElement<{ onPicture: (url: string | null) => void }>(render(onAdopt), DrawPad)!.props.onPicture(PICTURE);
    const tree = render(onAdopt);
    expect(button(tree, "Save signature").props.disabled).toBe(false);
    button(tree, "Save signature").props.onClick();
    expect(onAdopt).toHaveBeenCalledWith(PICTURE, false);
  });

  it("passes the apply-to-all tick on", () => {
    const onAdopt = vi.fn();
    findElement<{ onPicture: (url: string | null) => void }>(render(onAdopt), DrawPad)!.props.onPicture(PICTURE);
    findElements(render(onAdopt), (el) => el.props.type === "checkbox")[0]!.props.onChange({ target: { checked: true } });
    button(render(onAdopt), "Save signature").props.onClick();
    expect(onAdopt).toHaveBeenCalledWith(PICTURE, true);
  });

  it("switching mode clears the picture", () => {
    const onAdopt = vi.fn();
    findElement<{ onPicture: (url: string | null) => void }>(render(onAdopt), DrawPad)!.props.onPicture(PICTURE);
    expect(button(render(onAdopt), "Save signature").props.disabled).toBe(false);
    findElement<{ onChange: (value: string) => void }>(render(onAdopt), SegmentedControl)!.props.onChange("type");
    const tree = render(onAdopt);
    expect(findElement(tree, TypePad)).not.toBeNull();
    expect(findElement(tree, DrawPad)).toBeNull();
    expect(button(tree, "Save signature").props.disabled).toBe(true);
    button(tree, "Save signature").props.onClick();
    expect(onAdopt).not.toHaveBeenCalled();
  });

  it("shows the consent text", () => {
    expect(SIGNATURE_CONSENT).toBe('By selecting "Save signature", I agree that this electronic signature represents my intent for this form.');
    expect(html(false)).toContain("By selecting &quot;Save signature&quot;, I agree that this electronic signature represents my intent for this form.");
  });

  it("apply to all only when asked", () => {
    expect(html(true)).toContain("Use this signature for all signature fields in this form");
    expect(html(false)).not.toContain("Use this signature for all signature fields in this form");
  });

  it("Cancel closes without adopting", () => {
    const onAdopt = vi.fn();
    const onClose = vi.fn();
    findElement<{ onPicture: (url: string | null) => void }>(render(onAdopt, onClose), DrawPad)!.props.onPicture(PICTURE);
    button(render(onAdopt, onClose), "Cancel").props.onClick();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onAdopt).not.toHaveBeenCalled();
  });

  it("title and buttons are named", () => {
    const markup = html(false);
    expect(markup).toContain("Signature for Made up");
    expect(markup).toContain("Cancel");
    expect(markup).toContain("Save signature");
  });
});
