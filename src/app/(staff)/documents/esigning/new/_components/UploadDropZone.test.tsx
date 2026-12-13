import type { ChangeEvent, DragEvent, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { UploadDropZone } from "./UploadDropZone";

describe("UploadDropZone", () => {
  type Label = ReactElement<{ onDrop: (event: DragEvent) => void; children: ReactNode[] }>;
  type Input = ReactElement<{ multiple: boolean; onChange: (event: ChangeEvent<HTMLInputElement>) => void }>;

  const files = () => [new File(["x"], "a.doc"), new File(["%PDF"], "b.pdf", { type: "application/pdf" })];

  function zone(onUpload: (picked: File[]) => void) {
    const label = UploadDropZone({ busy: false, onUpload }) as Label;
    return { label, input: label.props.children.at(-1) as Input };
  }

  it("says only what prevents a mistake: the type and size, and what happens to the file", () => {
    const html = renderToStaticMarkup(<UploadDropZone busy={false} onUpload={() => undefined} />);
    expect(html).toContain("PDF only, up to 25 MB each. Convert Word or Excel files to PDF first.");
    expect(html).toContain("Removing a file from the draft deletes it. Only the signed copy goes into the vault.");
    expect(html.match(/esg-muted-small/g)).toHaveLength(2);
  });

  it("passes on every dropped file, not only the first", () => {
    const onUpload = vi.fn();
    const dropped = files();
    zone(onUpload).label.props.onDrop({ preventDefault: () => undefined, dataTransfer: { files: dropped } } as unknown as DragEvent);
    expect(onUpload).toHaveBeenCalledWith(dropped);
  });

  it("passes on every chosen file, copied before the chooser is reset", () => {
    const onUpload = vi.fn();
    const chosen = files();
    const live = [...chosen];
    // Like a browser's list, this one empties when the value is reset.
    const target = {
      files: live,
      set value(_: string) {
        live.length = 0;
      },
    };
    const { input } = zone(onUpload);
    expect(input.props.multiple).toBe(true);
    input.props.onChange({ currentTarget: target } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpload).toHaveBeenCalledWith(chosen);
  });
});
