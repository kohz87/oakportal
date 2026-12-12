import type { ChangeEvent, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { uploadSignatureImage } from "../_lib/upload-signature-image";
import { UploadPad } from "./UploadPad";

const effects = vi.hoisted(() => ({ cleanups: [] as (() => void)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => [typeof initial === "function" ? (initial as () => unknown)() : initial, () => undefined],
  useEffect: (effect: () => unknown) => {
    const cleanup = effect();
    if (typeof cleanup === "function") effects.cleanups.push(cleanup as () => void);
  },
}));
vi.mock("@/components/ui/mark-dialog-dirty", () => ({ markDialogDirty: vi.fn() }));
vi.mock("../_lib/upload-signature-image", () => ({ uploadSignatureImage: vi.fn() }));

describe("UploadPad", () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  // The file input inside the label, found in the unrendered tree.
  function findInput(node: unknown): ReactElement<{ onChange(event: unknown): void }> {
    if (Array.isArray(node)) return node.map(findInput).find(Boolean) as ReactElement<{ onChange(event: unknown): void }>;
    if (!node || typeof node !== "object" || !("props" in node)) return undefined as never;
    const element = node as ReactElement<{ type?: string; children?: unknown }>;
    if (element.props.type === "file") return element as ReactElement<{ onChange(event: unknown): void }>;
    return findInput(element.props.children);
  }

  it("offers only PNG and JPEG files, and says what the removal of white does", () => {
    const html = renderToStaticMarkup(<UploadPad kind="signature" onPicture={vi.fn()} />);
    expect(html).toContain('accept="image/png,image/jpeg"');
    expect(html).toContain("Choose a PNG or JPEG image");
    expect(html).toContain("A white background is removed.");
    expect(html).toMatch(/<input class="input" type="file"/);
  });

  it("passes a chosen picture on once it has been fitted and checked", async () => {
    vi.mocked(uploadSignatureImage).mockResolvedValue("data:image/png;base64,GOOD");
    const onPicture = vi.fn();
    const tree = UploadPad({ kind: "signature", onPicture }) as ReactElement<{ children: ReactElement[] }>;
    const input = findInput(tree);
    input.props.onChange({ target: { files: [{ name: "sig.png" }] } } as unknown as ChangeEvent<HTMLInputElement>);
    await flush();
    expect(onPicture).toHaveBeenLastCalledWith("data:image/png;base64,GOOD");
    // The dialog then asks before the chosen picture is thrown away.
    expect(markDialogDirty).toHaveBeenCalled();
  });

  it("drops a picture still being read when the pad closes", async () => {
    let arrive: (url: string) => void = () => undefined;
    vi.mocked(uploadSignatureImage).mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    vi.mocked(markDialogDirty).mockClear();
    effects.cleanups.length = 0;
    const onPicture = vi.fn();
    const tree = UploadPad({ kind: "signature", onPicture });
    findInput(tree).props.onChange({ target: { files: [{ name: "sig.png" }] } } as unknown as ChangeEvent<HTMLInputElement>);
    effects.cleanups.forEach((cleanup) => cleanup());
    arrive("data:image/png;base64,LATE");
    await flush();
    expect(onPicture).not.toHaveBeenCalledWith("data:image/png;base64,LATE");
    expect(markDialogDirty).not.toHaveBeenCalled();
  });

  it("gives no picture when the chosen file is refused", async () => {
    vi.mocked(uploadSignatureImage).mockRejectedValue(new Error("Choose a PNG or JPEG image."));
    const onPicture = vi.fn();
    const tree = UploadPad({ kind: "signature", onPicture });
    findInput(tree).props.onChange({ target: { files: [{ name: "sig.gif" }] } } as unknown as ChangeEvent<HTMLInputElement>);
    await flush();
    expect(onPicture).toHaveBeenLastCalledWith("");
  });
});
