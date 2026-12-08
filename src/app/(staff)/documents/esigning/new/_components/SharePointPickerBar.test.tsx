import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SharePointPickerBar } from "./SharePointPickerBar";

describe("SharePointPickerBar", () => {
  it("shows Back inside a folder even when the folder could not be read", () => {
    expect(renderToStaticMarkup(<SharePointPickerBar depth={2} folderName={null} busy={false} onBack={() => undefined} />)).toContain("Back");
    const read = renderToStaticMarkup(<SharePointPickerBar depth={1} folderName="2026" busy={false} onBack={() => undefined} />);
    expect(read).toContain("Back");
    expect(read).toContain("2026");
  });

  it("shows no Back at the top, and nothing while the top is still loading", () => {
    expect(renderToStaticMarkup(<SharePointPickerBar depth={0} folderName="Clients" busy={false} onBack={() => undefined} />)).not.toContain("Back");
    expect(renderToStaticMarkup(<SharePointPickerBar depth={0} folderName={null} busy={false} onBack={() => undefined} />)).toBe("");
  });
});
