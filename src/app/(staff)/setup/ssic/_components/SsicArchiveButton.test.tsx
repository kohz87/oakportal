import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SsicArchiveButton } from "./SsicArchiveButton";

vi.mock("../actions/archive-ssic-action", () => ({ archiveSsicAction: vi.fn() }));
vi.mock("../actions/restore-ssic-action", () => ({ restoreSsicAction: vi.fn() }));

describe("SsicArchiveButton", () => {
  it("names the button after the code it acts on", () => {
    expect(renderToStaticMarkup(<SsicArchiveButton ssicId="s1" code="62011" archived={false} />)).toContain('aria-label="Archive 62011"');
    expect(renderToStaticMarkup(<SsicArchiveButton ssicId="s1" code="62011" archived />)).toContain('aria-label="Restore 62011"');
  });

  it("shows no error line before anything fails", () => {
    expect(renderToStaticMarkup(<SsicArchiveButton ssicId="s1" code="62011" archived={false} />)).not.toContain('role="alert"');
  });
});
