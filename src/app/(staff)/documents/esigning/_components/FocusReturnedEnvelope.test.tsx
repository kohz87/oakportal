import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FocusReturnedEnvelope } from "./FocusReturnedEnvelope";

// The tests run without a browser, so the effect runs at once against a stand-in window and document.
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), useEffect: (effect: () => void) => effect() }));

afterEach(() => vi.unstubAllGlobals());

describe("FocusReturnedEnvelope", () => {
  it("moves focus to the link of the row named in the address", () => {
    const focus = vi.fn();
    const querySelector = vi.fn(() => ({ focus }));
    vi.stubGlobal("window", { location: { hash: "#row-e1" } });
    vi.stubGlobal("document", { querySelector });
    renderToStaticMarkup(<FocusReturnedEnvelope />);
    expect(querySelector).toHaveBeenCalledWith('[data-row-id="e1"] a.row-link, [data-row-id="e1"] a.esg-card-title');
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("does nothing for any other address", () => {
    const querySelector = vi.fn();
    vi.stubGlobal("window", { location: { hash: "#signers" } });
    vi.stubGlobal("document", { querySelector });
    renderToStaticMarkup(<FocusReturnedEnvelope />);
    expect(querySelector).not.toHaveBeenCalled();
  });
});
