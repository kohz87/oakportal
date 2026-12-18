import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SelectedFieldCard } from "./SelectedFieldCard";

const controls = readFileSync(join(process.cwd(), "src/styles/controls.css"), "utf8");

describe("ToggleRow", () => {
  it("is a setting row holding the pill, straight before the field's buttons", () => {
    const html = renderToStaticMarkup(
      <SelectedFieldCard
        field={{ key: "f1", kind: "CHECKBOX", signerId: "s1", label: "", required: true, documentId: "d1", page: 1, rect: { x: 0, y: 0, width: 0.1, height: 0.05 } }}
        signers={[]}
        onSigner={() => {}}
        onKind={() => {}}
        onName={() => {}}
        onNameCommit={() => {}}
        onRequired={() => {}}
        onDuplicate={() => {}}
        onDelete={() => {}}
        onDone={() => {}}
      />,
    );
    expect(html).toMatch(/<div class="tgl"><label class="tpill">.*?Must be ticked.*?<\/label><\/div><div class="acts">/);
  });

  it("puts its padding on the pill, so the row is no taller than before, and draws no line above the buttons", () => {
    expect(controls).toContain("div.tgl{cursor:default;padding:0}");
    expect(controls).toContain(".tgl>.tpill{width:100%;padding:10px 0}");
    expect(controls).toContain("div.tgl:has(+.acts,+.fld-actbar-acts){border-bottom:0}");
  });
});
