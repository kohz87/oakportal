import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TaskCapNote } from "./TaskCapNote";

describe("TaskCapNote", () => {
  it("says the list shows the first 5,000 tasks", () => {
    expect(renderToStaticMarkup(<TaskCapNote />)).toContain("Showing the first 5,000 tasks");
  });
});
