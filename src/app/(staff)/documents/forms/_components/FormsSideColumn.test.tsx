import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FormsSideColumn } from "./FormsSideColumn";

describe("FormsSideColumn", () => {
  it("says both side cards cover all forms", () => {
    const html = renderToStaticMarkup(<FormsSideColumn warnings={[]} recent={[]} />);
    expect(html.split("Across all forms").length - 1).toBe(2);
  });
});
