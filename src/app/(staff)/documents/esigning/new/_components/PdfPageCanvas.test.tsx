import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PdfPageCanvas } from "./PdfPageCanvas";
import { renderPdfPage } from "./render-pdf-page";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const slot = (initial: () => unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = initial();
    return index;
  };
  return {
    ...(await original<typeof import("react")>()),
    useState: (initial: unknown) => {
      const index = slot(() => initial);
      return [hooks.slots[index], (value: unknown) => void (hooks.slots[index] = value)];
    },
    // The box and the canvas are there from the start, as they would be in a page.
    useRef: (initial: unknown) => hooks.slots[slot(() => ({ current: initial ?? { clientWidth: 400 } }))],
    useEffect: (effect: () => void) => void effect(),
  };
});
vi.mock("./render-pdf-page", () => ({ renderPdfPage: vi.fn() }));

describe("PdfPageCanvas", () => {
  const draw = (done: Promise<unknown>) => vi.mocked(renderPdfPage).mockReturnValue({ done, cancel: vi.fn() } as never);
  const html = (pageNumber = 2) => {
    hooks.next = 0;
    return renderToStaticMarkup(PdfPageCanvas({ src: "x", pageNumber }) as ReactElement);
  };

  beforeEach(() => {
    hooks.slots.length = 0;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
  });

  it("says it is drawing until the page is there, in a box the note lies over", async () => {
    draw(Promise.resolve({ width: 600, height: 800 }));
    expect(html()).toContain("esg-fill esg-pdf");
    expect(html()).toContain("Drawing the page…");
    await Promise.resolve();
    expect(html()).not.toContain("Drawing the page…");
    expect(html()).not.toContain('role="alert"');
  });

  it("says when the page cannot be drawn", async () => {
    draw(Promise.reject(new Error("bad file")));
    html();
    html();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const after = html();
    expect(after).toContain("This page could not be drawn. Download the PDF instead.");
    expect(after).not.toContain("Drawing the page…");
    expect(after).toContain("esg-draw-error");
    // Turning the page takes the message away at once, not when the next page is drawn.
    draw(new Promise(() => {}));
    expect(html(3)).not.toContain('role="alert"');
  });
});
