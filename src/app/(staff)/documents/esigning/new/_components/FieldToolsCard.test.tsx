import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { WizardField } from "../_lib/wizard-types";
import { FieldToolsCard } from "./FieldToolsCard";

const signers = [["a", "Ana Lim"], ["b", "Ben Goh"]].map(([id, name]) => ({ id: id!, name: name!, role: "Director", email: "", address: "", contactId: null, officerId: null, group: "A" as const }));
const signature: WizardField = { key: "1", documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.05 }, required: true, label: "" };

const extra = { actions: null, autoPlacing: false, busy: false, onAutoPlace: () => {}, notice: null, aiOn: false };

describe("FieldToolsCard", () => {
  it("shows how many fields each signer has, and who lacks a signature", () => {
    const html = renderToStaticMarkup(
      <FieldToolsCard tool={null} onTool={() => {}} signers={signers} activeSignerId="a" onActive={() => {}} fields={[signature]} {...extra} />,
    );
    const [ana, ben] = html.split("Ben Goh");
    expect(ana).toContain("1 field");
    expect(ana).not.toContain("needs a signature</span>");
    expect(ben).toContain("0 fields");
    expect(ben).toContain("needs a signature</span>");
    expect(html).not.toContain('aria-pressed="true" class="ftool');
  });

  it("puts Auto-place above the field tools, shows its result, and no longer spells out the gaps", () => {
    const html = renderToStaticMarkup(
      <FieldToolsCard tool={null} onTool={() => {}} signers={signers} activeSignerId="a" onActive={() => {}} fields={[]} {...extra} notice="Placed 2 fields; check them before sending." />,
    );
    expect(html.indexOf("Auto-place signature block")).toBeGreaterThan(-1);
    expect(html.indexOf("Auto-place signature block")).toBeLessThan(html.indexOf("class=\"ftool"));
    expect(html).toContain("Placed 2 fields; check them before sending.");
    expect(html).not.toContain("needs a signature field.");
    expect(html).not.toContain("Every signer");
    expect(html).toContain("Keyboard shortcuts");
  });

  it("says in visible text what auto-place sends, or that no AI connector is set up", () => {
    const render = (aiOn: boolean) =>
      renderToStaticMarkup(<FieldToolsCard tool={null} onTool={() => {}} signers={signers} activeSignerId="a" onActive={() => {}} fields={[]} {...extra} aiOn={aiOn} />);
    expect(render(true)).toContain(">Uses your AI connector: sends page text and signer names</p>");
    expect(render(false)).toContain(">No AI connector is set up, so the standard placement is used</p>");
    expect(render(false)).not.toContain("sends page text");
    expect(render(true)).toContain('aria-describedby="esg-auto-place-about"');
  });

  it("says to choose a default when several AI connectors are switched on and none is the default", () => {
    const render = (aiOn: boolean) =>
      renderToStaticMarkup(<FieldToolsCard tool={null} onTool={() => {}} signers={signers} activeSignerId="a" onActive={() => {}} fields={[]} {...extra} aiOn={aiOn} aiNeedsDefault />);
    expect(render(false)).toContain("More than one AI connector is switched on and none is the default");
    expect(render(false)).not.toContain("No AI connector is set up");
    expect(render(true)).toContain("sends page text");
  });

  it("sends the wizard line to Setup only for someone who may open it", () => {
    const render = (can: boolean) =>
      renderToStaticMarkup(<FieldToolsCard tool={null} onTool={() => {}} signers={signers} activeSignerId="a" onActive={() => {}} fields={[]} {...extra} aiNeedsDefault canSetUpConnectors={can} />);
    expect(render(true)).toContain("In Setup › Connectors, open the one to use and choose Make default");
    expect(render(false)).toContain("Ask an administrator to choose the default");
    expect(render(false)).not.toContain("Setup › Connectors");
  });

  it("replaces the no-connector note with the result line, but not while placing or with AI on", () => {
    const render = (notice: string, autoPlacing: boolean, aiOn = false) =>
      renderToStaticMarkup(<FieldToolsCard tool={null} onTool={() => {}} signers={signers} activeSignerId="a" onActive={() => {}} fields={[]} {...extra} notice={notice} autoPlacing={autoPlacing} aiOn={aiOn} />);
    const result = "No AI connector is set up, so the standard placement was used. Placed 8 fields; check them before sending.";
    const done = render(result, false);
    expect(done).toContain(result);
    expect(done).not.toContain("so the standard placement is used");
    expect(done).not.toContain("esg-auto-place-about");
    expect(render("Placing the signature fields.", true)).toContain("so the standard placement is used");
    expect(render("Placed 8 fields; check them before sending.", false, true)).toContain("sends page text");
  });
});
