import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { EnvelopeTitleField } from "./EnvelopeTitleField";

vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("EnvelopeTitleField", () => {
  const markup = (saved: boolean) => renderToStaticMarkup(<EnvelopeTitleField title="" saved={saved} onChange={() => {}} onSave={() => {}} />);

  it("offers to name the envelope from the first document only before there is a draft", () => {
    expect(markup(false)).toContain("Leave empty to name it from the first document");
    expect(markup(true)).toContain("Give the envelope a title");
    expect(markup(true)).not.toContain("Leave empty");
  });
});
