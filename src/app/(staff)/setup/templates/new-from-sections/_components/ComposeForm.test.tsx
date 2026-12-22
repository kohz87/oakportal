import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SideBySide } from "@/components/editor/SideBySide";
import { Button, SelectInput, TextInput, UnsavedChangesGuard } from "@/components/ui";
import type { ComposePiece, ComposeSource } from "@/lib/templates/compose/compose-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { composeTemplateAction } from "../actions/compose-template-action";
import { ComposeForm } from "./ComposeForm";
import { PickedRow } from "./PickedRow";
import { SourceCard } from "./SourceCard";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const work = vi.hoisted(() => ({ done: Promise.resolve() as Promise<unknown> }));
const push = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots),
  useTransition: () => [false, (run: () => Promise<unknown>) => void (work.done = run())],
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));
vi.mock("../actions/compose-template-action", () => ({ composeTemplateAction: vi.fn() }));

describe("New from sections", () => {
  const field = (type: FieldSpec["type"]): FieldSpec => ({ key: "bank", label: "Bank", type, choices: [], source: "set" });
  const piece = (index: number, title: string, more: Partial<ComposePiece> = {}): ComposePiece => ({ index, title, preview: "ZZ text", clause: null, holds: [], problem: null, shareProblem: null, refs: [], fields: [], ...more });
  const source = (id: string, pieces: ComposePiece[], word = false, active = true): ComposeSource => ({ id, name: "ZZ " + id, version: 7, word, active, pieces });
  const SOURCES = [
    source("one", [piece(0, "Opening", { refs: [{ index: 1, title: "Fees" }], fields: [field("text")] }), piece(1, "Fees")]),
    source("two", [piece(0, "Filing", { clause: "Filing with ACRA", holds: ["Small print"] }), piece(1, "Bank", { fields: [field("date")], shareProblem: "It refers to another section, which a standard clause can't do, so it is copied." }), piece(2, "Broken", { problem: "It is broken." })]),
    source("old", [], true),
    source("off", [piece(0, "Unchecked")], false, false),
  ];
  const draw = () => {
    slots.next = 0;
    return ComposeForm({ sources: SOURCES, canShare: true });
  };
  const all = (test: Parameters<typeof findElements>[1]) => {
    const tree = draw();
    return [...findElements(tree, test), ...findElements(findElements(tree, (element) => element.type === SideBySide)[0]!.props.side as ReactNode, test)];
  };
  const pick = (id: string, index: number) => {
    const card = all((element) => element.type === SourceCard && element.props.source.id === id)[0]!;
    card.props.onPick(card.props.source.pieces[index]);
  };
  const rows = () => all((element) => element.type === PickedRow).map((element) => element.props);
  const button = () => all((element) => element.type === Button)[0]!.props;
  const says = () => all((element) => element.props.role === "status")[0]!.props.children;
  const lost = () => all((element) => element.type === "li").map((element) => element.props.children);
  const typeName = (value: string) => all((element) => element.type === TextInput)[0]!.props.onChange({ target: { value } });
  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
  });

  it("keeps picks in the order they were made, moves them, and takes a clause as a clause and the rest as own copies", () => {
    pick("one", 0);
    pick("two", 0);
    pick("one", 1);
    expect(rows().map((row) => [row.piece.title, row.mode, row.first, row.last])).toEqual([["Opening", "own", true, false], ["Filing", "linked", false, false], ["Fees", "own", false, true]]);
    rows()[2]!.onMove(-1);
    expect(rows().map((row) => row.piece.title)).toEqual(["Opening", "Fees", "Filing"]);
    pick("one", 0);
    expect(rows().map((row) => row.piece.title)).toEqual(["Fees", "Filing"]);
  });

  it("says what is missing, cannot create before a clash is settled, then sends exactly what is on screen", async () => {
    expect([says(), button().disabled]).toEqual(["Pick at least one section.", true]);
    pick("one", 0);
    pick("two", 1);
    expect(says()).toBe("Give the template a name.");
    typeName("ZZ new");
    expect([says(), button().disabled]).toEqual(["Choose how to ask “Bank”.", true]);
    const select = all((element) => element.type === SelectInput)[0]!;
    expect(select.props.options.map((option: { label: string }) => option.label)).toEqual(["Choose how to ask it", "Text (as in ZZ one)", "Date (as in ZZ two)"]);
    select.props.onChange({ target: { value: "two" } });
    expect([says(), button().disabled]).toEqual(["2 sections ready.", false]);
    rows()[0]!.onMode("linked");
    vi.mocked(composeTemplateAction).mockResolvedValue({ ok: true, id: "t9" });
    button().onClick();
    await work.done;
    expect(composeTemplateAction).toHaveBeenCalledWith({ name: "ZZ new", picks: [{ templateId: "one", piece: 0, mode: "linked", version: 7 }, { templateId: "two", piece: 1, mode: "own", version: 7 }], answers: [{ key: "bank", templateId: "two" }] });
    expect(push).toHaveBeenCalledWith("/setup/templates/t9");
    expect(all((element) => element.type === UnsavedChangesGuard)[0]!.props.dirty).toBe(false);
  });

  it("keeps everything and says why when it is refused or the server cannot be reached", async () => {
    pick("one", 1);
    typeName("ZZ new");
    vi.mocked(composeTemplateAction).mockResolvedValueOnce({ ok: false, error: "“ZZ one” was changed." }).mockRejectedValueOnce(new Error("offline"));
    for (const message of ["“ZZ one” was changed.", "Could not reach the server. Check your connection and try again."]) {
      button().onClick();
      await work.done;
      expect(all((element) => element.props.role === "alert")[0]!.props.children).toBe(message);
    }
    expect(rows()).toHaveLength(1);
    expect(push).not.toHaveBeenCalled();
    expect(all((element) => element.type === UnsavedChangesGuard)[0]!.props.dirty).toBe(true);
  });

  it("lists a reference that loses its section, until that section is picked too", () => {
    pick("one", 0);
    expect(lost()).toEqual(["“Opening” refers to “Fees”, which is not picked."]);
    pick("one", 1);
    expect(lost()).toEqual([]);
  });

  it("leaves a template without text out of the list, and says how many there are", () => {
    const listed = ComposeForm({ sources: [source("blank", []), ...SOURCES], canShare: true });
    slots.next = 0;
    const side = findElements(listed, (element) => element.type === SideBySide)[0]!.props.side as ReactNode;
    expect(findElements(side, (element) => element.type === SourceCard).map((element) => element.props.source.id)).toEqual(["one", "two", "off"]);
    expect(findElements(side, (element) => element.type === "p").map((element) => element.props.children)).toEqual(["1 template has no text yet, so it is not listed."]);
  });

  it("greys Word templates and names them, and a section that cannot be used says why", () => {
    const words = all((element) => element.props.title === "Word templates")[0]!;
    expect(words.props.subtitle).toContain("Convert one first");
    expect(renderToStaticMarkup(words.props.children)).toContain("ZZ old");
    expect(renderToStaticMarkup(words.props.children)).toContain('href="/setup/templates/old/convert"');
    const html = renderToStaticMarkup(SourceCard({ source: SOURCES[1]!, picked: new Set([0]), open: true, onToggle: vi.fn(), onPick: vi.fn() }));
    expect(html).toContain("1 section picked");
    expect(html).toContain("Standard clause. ZZ text");
    expect(html).toMatch(/<input type="checkbox" disabled=""\/><span class="a"><b>Broken<\/b><span>It is broken\.<\/span>/);
  });

  it("a switched off template can be picked from, and the page says before creating that the new one starts off too", () => {
    const notes = () => all((element) => element.props.role === "note").map((element) => element.props.children);
    pick("one", 0);
    expect(notes()).toEqual([]);
    expect(renderToStaticMarkup(SourceCard({ source: SOURCES[3]!, picked: new Set(), open: false, onToggle: vi.fn(), onPick: vi.fn() }))).toContain("Switched off. 0 sections picked");
    pick("off", 0);
    expect(notes()).toEqual(["The new template starts switched off, because “ZZ off” is switched off. Check it, then switch it on."]);
    pick("off", 0);
    expect(notes()).toEqual([]);
  });

  it("a picked row explains its choice, and offers none where there is none", () => {
    const row = (at: ComposePiece, mode: "own" | "linked", canShare = true) => renderToStaticMarkup(PickedRow({ piece: at, sourceName: "ZZ one", mode, canShare, first: true, last: true, onMode: vi.fn(), onMove: vi.fn() }));
    expect(row(piece(0, "Fees"), "linked")).toContain("Makes this a standard clause. ZZ one will use it too.");
    expect(row(piece(0, "Fees"), "own", false)).not.toContain("Own copy");
    const [clause, refers] = SOURCES[1]!.pieces;
    expect(row(clause!, "own", false)).toContain("Inside it, “Small print” stays a standard clause.");
    expect(row(clause!, "linked")).not.toContain("Makes this");
    expect(row(refers!, "own")).toContain("so it is copied.");
    expect(row(refers!, "own")).not.toContain("Own copy");
  });
});
