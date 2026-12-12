import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { TextInput } from "@/components/ui";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { typedSignatureImage } from "../_lib/typed-signature-image";
import { TypePad } from "./TypePad";

const hooks = vi.hoisted(() => ({ runEffects: false, cleanups: [] as (() => void)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  // Effects run at once in these tests, so the mount-time render happens without a browser.
  useRef: (initial: unknown) => ({ current: initial }),
  useEffect: (effect: () => unknown) => {
    if (!hooks.runEffects) return;
    const cleanup = effect();
    if (typeof cleanup === "function") hooks.cleanups.push(cleanup as () => void);
  },
  useState: (initial: unknown) => [typeof initial === "function" ? (initial as () => unknown)() : initial, () => undefined],
}));
vi.mock("@/components/ui/mark-dialog-dirty", () => ({ markDialogDirty: vi.fn() }));
vi.mock("../_lib/typed-signature-image", () => ({ typedSignatureImage: vi.fn() }));

const png = (() => {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, 600);
  view.setUint32(20, 180);
  bytes.set([8, 6, 0, 0, 0], 24);
  return "data:image/png;base64," + Buffer.from(bytes).toString("base64");
})();

describe("TypePad", () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  it("labels the box for a name, and limits it to 80 characters", () => {
    const html = renderToStaticMarkup(<TypePad kind="signature" initial="" onPicture={vi.fn()} />);
    expect(html).toContain('aria-label="Type your full name"');
    expect(html).toContain('maxLength="80"');
    expect(html).toContain("Your signature will look like this");
  });

  it("labels the box for initials, and limits it to 8 characters", () => {
    const html = renderToStaticMarkup(<TypePad kind="initials" initial="MLT" onPicture={vi.fn()} />);
    expect(html).toContain('aria-label="Type your initials"');
    expect(html).toContain('maxLength="8"');
  });

  it("draws the initial initials when it mounts", async () => {
    hooks.runEffects = true;
    vi.mocked(typedSignatureImage).mockResolvedValue(png);
    const onPicture = vi.fn();
    try {
      TypePad({ kind: "initials", initial: "MLT", onPicture });
      await flush();
    } finally {
      hooks.runEffects = false;
    }
    expect(typedSignatureImage).toHaveBeenCalledWith("MLT", expect.any(String));
    expect(onPicture).toHaveBeenLastCalledWith(png);
  });

  it("gives no picture, and says so, when the signature font has not loaded", async () => {
    hooks.runEffects = true;
    vi.mocked(typedSignatureImage).mockResolvedValue(null);
    const onPicture = vi.fn();
    try {
      TypePad({ kind: "signature", initial: "Mei Ling Tan", onPicture });
      await flush();
    } finally {
      hooks.runEffects = false;
    }
    expect(onPicture).toHaveBeenLastCalledWith("");
  });

  it("drops a picture that arrives after the pad has closed", async () => {
    hooks.runEffects = true;
    hooks.cleanups.length = 0;
    let arrive: (url: string) => void = () => undefined;
    vi.mocked(typedSignatureImage).mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    const onPicture = vi.fn();
    try {
      TypePad({ kind: "initials", initial: "MLT", onPicture });
      // Switching to Draw, or closing the dialog, takes the pad away.
      hooks.cleanups.forEach((cleanup) => cleanup());
      arrive(png);
      await flush();
    } finally {
      hooks.runEffects = false;
    }
    expect(onPicture).not.toHaveBeenCalled();
  });

  it("tells the dialog about typing, so closing asks first, and not about the suggested value", async () => {
    vi.mocked(markDialogDirty).mockClear();
    vi.mocked(typedSignatureImage).mockResolvedValue(png);
    hooks.runEffects = true;
    const tree = TypePad({ kind: "initials", initial: "MLT", onPicture: vi.fn() });
    hooks.runEffects = false;
    await flush();
    expect(markDialogDirty).not.toHaveBeenCalled();
    const input = findElement<{ onChange(event: unknown): void }>(tree, TextInput);
    const target = { value: "ML" };
    input?.props.onChange({ target });
    expect(markDialogDirty).toHaveBeenCalledWith(target);
  });

  it("renders a hidden probe that measures the signature font", () => {
    const tree = TypePad({ kind: "signature", initial: "", onPicture: vi.fn() });
    expect(findElement(tree, "span")?.props.hidden).toBe(true);
  });
});
