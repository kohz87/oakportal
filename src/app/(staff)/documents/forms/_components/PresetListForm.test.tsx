import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const kept = vi.hoisted(() => ({ state: null as unknown, blocked: false }));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({
  useKeptForm: () => ({ state: kept.state, pending: kept.blocked, blocked: kept.blocked, formProps: {} }),
}));
vi.mock("../actions/create-option-preset-action", () => ({ createOptionPresetAction: vi.fn() }));
vi.mock("../actions/replace-option-preset-action", () => ({ replaceOptionPresetAction: vi.fn() }));
vi.mock("../actions/rename-option-preset-action", () => ({ renameOptionPresetAction: vi.fn() }));
vi.mock("../actions/delete-option-preset-action", () => ({ deleteOptionPresetAction: vi.fn() }));

import { PRESET_TEMPLATE_HREF, PresetListForm } from "./PresetListForm";

function html(mode: "create" | "replace"): string {
  return renderToStaticMarkup(<PresetListForm mode={mode} presetId="list_1" onDone={() => {}} />);
}

describe("PresetListForm", () => {
  beforeEach(() => {
    kept.state = null;
    kept.blocked = false;
  });

  it("create shows name, file and text", () => {
    const markup = html("create");
    expect(markup).toContain('name="name"');
    expect(markup).toContain('type="file"');
    expect(markup).toContain('name="csv"');
    expect(markup).toContain("Create list");
  });

  it("replace hides the name", () => {
    const markup = html("replace");
    expect(markup).not.toContain('name="name"');
    expect(markup).toContain("Replace list");
  });

  it("shows the row errors the action returns", () => {
    const rows = Array.from({ length: 25 }, (_, i) => "Row " + (i + 3) + ": the value is empty.");
    kept.state = { ok: false, error: "ZZ UX TEST the list was not saved.", fieldErrors: { csv: rows } };
    const markup = html("create");
    expect(markup).toContain("ZZ UX TEST the list was not saved.");
    expect(markup).toContain("Row 3: the value is empty.");
    expect(markup.split("the value is empty.").length - 1).toBe(20);
    expect(markup).not.toContain("Row 23: the value is empty.");
  });

  it("shows no error list before a result", () => {
    expect(html("create")).not.toContain("field-error");
  });

  it("button is disabled while pending", () => {
    const button = (markup: string) => /<button[^>]*type="submit"[^>]*>/.exec(markup)?.[0] ?? "";
    expect(button(html("create"))).not.toContain("disabled");
    kept.blocked = true;
    expect(button(html("create"))).toContain("disabled");
  });

  it("the template link downloads the template", () => {
    const markup = html("create");
    expect(markup).toContain('download="preset-list-template.csv"');
    expect(PRESET_TEMPLATE_HREF.startsWith("data:text/csv;charset=utf-8,")).toBe(true);
  });
});
