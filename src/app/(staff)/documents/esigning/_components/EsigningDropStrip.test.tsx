import type { ChangeEvent, DragEvent, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { exchangePendingUpload } from "../_lib/pending-upload";
import { EsigningDropStrip } from "./EsigningDropStrip";

const seen = vi.hoisted(() => ({ push: vi.fn(), set: vi.fn() }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: seen.push }) }));
// The server renderer ignores state changes, so the test records what the strip sets.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => [initial, seen.set],
}));

describe("EsigningDropStrip", () => {
  const pdf = (name: string) => new File(["%PDF"], name, { type: "application/pdf" });
  const word = (name: string) => new File(["x"], name, { type: "application/msword" });

  const newHref = "/documents/esigning/new?back=%2Fdocuments%2Fesigning";
  function drop(files: File[]) {
    let strip: ReactElement<{ onDrop: (event: DragEvent) => void }> | undefined;
    function Probe() {
      strip = EsigningDropStrip({ newHref }) as typeof strip;
      return null;
    }
    renderToStaticMarkup(<Probe />);
    strip!.props.onDrop({ preventDefault: () => undefined, dataTransfer: { files } } as unknown as DragEvent);
  }

  beforeEach(() => {
    seen.push.mockClear();
    seen.set.mockClear();
    exchangePendingUpload(null);
  });

  it("takes several files", () => {
    expect(renderToStaticMarkup(<EsigningDropStrip />)).toMatch(/<input[^>]*multiple/);
  });

  it("holds every file for the wizard when a bad one comes first", () => {
    const files = [word("a.doc"), pdf("b.pdf"), pdf("c.pdf")];
    drop(files);
    expect(seen.push).toHaveBeenCalledWith(newHref);
    expect(exchangePendingUpload(null)).toEqual(files);
  });

  it("stays on the list with one line per file when none can be used", () => {
    drop([word("a.doc"), word("b.doc")]);
    expect(seen.push).not.toHaveBeenCalled();
    const lines = seen.set.mock.calls.at(-1)![0] as string[];
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^a\.doc: not a PDF/);
    expect(lines[1]).toMatch(/^b\.doc: not a PDF/);
  });

  it("holds every chosen file too, copied before the chooser is reset", () => {
    let strip: ReactElement<{ children: ReactNode[] }> | undefined;
    function Probe() {
      strip = EsigningDropStrip({}) as typeof strip;
      return null;
    }
    renderToStaticMarkup(<Probe />);
    const input = strip!.props.children.at(-1) as ReactElement<{ onChange: (event: ChangeEvent<HTMLInputElement>) => void }>;
    const files = [word("a.doc"), pdf("b.pdf")];
    const live = [...files];
    // Like a browser's list, this one empties when the value is reset.
    const target = {
      files: live,
      set value(_: string) {
        live.length = 0;
      },
    };
    input.props.onChange({ currentTarget: target } as unknown as ChangeEvent<HTMLInputElement>);
    expect(exchangePendingUpload(null)).toEqual(files);
  });
});
