import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Pill } from "@/components/ui";
import type { TemplateListRow } from "../_lib/template-rows";
import { TemplatesTable } from "./TemplatesTable";

vi.mock("./TemplateMoreMenu", () => ({ TemplateMoreMenu: (props: { name: string; editHref?: string; historyHref?: string; canDuplicate: boolean }) => <i>{["menu", props.name, props.editHref ?? "none", props.historyHref ?? "none", props.canDuplicate].join(":")}</i> }));

vi.mock("../../bin/_components/MoveToBinDialog", () => ({ MoveToBinDialog: () => null }));
vi.mock("../../bin/_components/MoveToBinBar", () => ({ MoveToBinBar: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/setup/templates", useSearchParams: () => new URLSearchParams() }));

describe("TemplatesTable", () => {
  it("says what clicking a row does, as a Use template | Edit template switch with Use template chosen first", () => {
    const html = renderToStaticMarkup(<TemplatesTable rows={[]} toolbar={null} />);
    expect(html).toContain("Click a row to:");
    expect(html).toMatch(/role="tab" aria-selected="true" class="on">Use template/);
    expect(html).toMatch(/role="tab" aria-selected="false">Edit template/);
    expect(html).not.toContain("Switch to editing");
    expect(html).not.toContain("Rows open the editor");
  });

  it("names the category when it leaves the list empty", () => {
    const html = renderToStaticMarkup(<TemplatesTable rows={[]} toolbar={null} category="RESOLUTION" />);
    expect(html).toContain("No templates match Category: Resolution");
    expect(html).toContain("Clear filter");
  });

  it("shows the category pill grey, as on the partials list", () => {
    const row = { id: "t1", name: "Kopi Lane engagement letter", category: "LETTER", isActive: true, version: 1, documents: 0, updatedAt: new Date("2026-12-01T00:00:00Z"), wordTemplate: false, wordNeeds: [] } as unknown as TemplateListRow;
    const html = renderToStaticMarkup(<TemplatesTable rows={[row]} toolbar={null} />);
    expect(html).toContain(renderToStaticMarkup(<Pill tone="grey">Letter</Pill>));
    expect(html).not.toContain(renderToStaticMarkup(<Pill tone="blue">Letter</Pill>));
  });

  it("gives each row a menu with History; Edit and Duplicate need their permission, and a Word template has no Edit", () => {
    const row = (id: string, wordTemplate: boolean) => ({ id, name: "ZZ UX TEST " + id, category: "LETTER", isActive: true, version: 1, documents: 0, updatedAt: new Date("2026-12-01T00:00:00Z"), wordTemplate, wordNeeds: [] }) as unknown as TemplateListRow;
    const rows = [row("t1", false), row("t2", true)];
    const html = renderToStaticMarkup(<TemplatesTable rows={rows} toolbar={null} canCreate canUpdate />);
    expect(html).toContain("menu:ZZ UX TEST t1:/setup/templates/t1:/setup/templates/t1/history:true<");
    expect(html).toContain("menu:ZZ UX TEST t2:none:/setup/templates/t2/history:true<");
    expect(renderToStaticMarkup(<TemplatesTable rows={rows} toolbar={null} />)).toContain("menu:ZZ UX TEST t1:none:/setup/templates/t1/history:false<");
  });

  it("has tick boxes and Select all only for people who may delete", () => {
    const row = { id: "t1", name: "ZZ UX TEST Letter", category: "LETTER", isActive: true, version: 1, documents: 0, updatedAt: new Date("2026-12-01T00:00:00Z"), wordTemplate: false, wordNeeds: [] } as unknown as TemplateListRow;
    const html = renderToStaticMarkup(<TemplatesTable rows={[row]} toolbar={null} canDelete />);
    expect(html).toContain('aria-label="Select ZZ UX TEST Letter"');
    expect(html).toContain("Select all 1 on this page");
    expect(renderToStaticMarkup(<TemplatesTable rows={[row]} toolbar={null} />)).not.toContain("checkbox");
  });

  it("shows 50 templates a page and a pager", () => {
    const rows = Array.from({ length: 120 }, (_, n) => ({ id: "t" + n, name: "ZZ UX TEST Template " + String(n).padStart(3, "0"), category: "LETTER", isActive: true, version: 1, documents: 0, updatedAt: new Date("2026-12-01T00:00:00Z"), wordTemplate: false, wordNeeds: [] }) as unknown as TemplateListRow);
    const html = renderToStaticMarkup(<TemplatesTable rows={rows} toolbar={null} />);
    expect(html).toContain("1-50 of 120 templates");
    expect(html).toContain("ZZ UX TEST Template 049");
    expect(html).not.toContain("ZZ UX TEST Template 050");
  });
});
