import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
}));

import { ListLoadError } from "./ListLoadError";

describe("ListLoadError", () => {
  it("says the envelopes could not be loaded, and offers Try again", () => {
    const html = renderToStaticMarkup(<ListLoadError />);
    expect(html).toContain("We could not load the envelopes.");
    expect(html).toContain(
      "Try again in a moment. If it keeps happening, ask an admin.",
    );
    expect(html).toContain("Try again");
    expect(html).toContain('role="alert"');
  });
});
