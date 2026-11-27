import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText } from "./copy-text";

function fakeDocument(execResult: boolean | Error) {
  const area = { value: "", style: { cssText: "" }, setAttribute: vi.fn(), focus: vi.fn(), select: vi.fn(), setSelectionRange: vi.fn() };
  const doc = {
    body: { appendChild: vi.fn(), removeChild: vi.fn() },
    activeElement: null,
    createElement: vi.fn(() => area),
    execCommand: vi.fn(() => {
      if (execResult instanceof Error) throw execResult;
      return execResult;
    }),
  };
  return { doc, area };
}

afterEach(() => vi.unstubAllGlobals());

describe("copyText", () => {
  it("uses the Clipboard API when it exists", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await copyText("https://kopilane.example/r/abc")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("https://kopilane.example/r/abc");
  });

  it("falls back to a textarea and execCommand when the Clipboard API is missing (plain HTTP)", async () => {
    const { doc, area } = fakeDocument(true);
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("document", doc);
    expect(await copyText("http://10.1.1.199:3443/s/token")).toBe(true);
    expect(area.value).toBe("http://10.1.1.199:3443/s/token");
    expect(doc.execCommand).toHaveBeenCalledWith("copy");
    expect(doc.body.removeChild).toHaveBeenCalledWith(area);
  });

  it("falls back when the Clipboard API refuses", async () => {
    const { doc } = fakeDocument(true);
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    vi.stubGlobal("document", doc);
    expect(await copyText("x")).toBe(true);
  });

  it("returns false when execCommand fails or throws", async () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("document", fakeDocument(false).doc);
    expect(await copyText("x")).toBe(false);
    vi.stubGlobal("document", fakeDocument(new Error("blocked")).doc);
    expect(await copyText("x")).toBe(false);
  });

  it("returns false when there is no document", async () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("document", undefined);
    expect(await copyText("x")).toBe(false);
  });
});
