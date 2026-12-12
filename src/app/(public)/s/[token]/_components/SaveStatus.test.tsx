import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { SaveStatusValue } from "../_lib/create-save-queue";
import { SaveStatus } from "./SaveStatus";

const render = (status: SaveStatusValue) => renderToStaticMarkup(<SaveStatus status={status} onRetry={vi.fn()} onReload={vi.fn()} />);

describe("SaveStatus", () => {
  it.each(["idle", "saving", "saved", "failed", "reload"] as const)("is a polite live region in the %s state", (status) => {
    const html = render(status);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("sgn-save");
  });

  it("says Saving…, Saved, or Not saved. and nothing when idle", () => {
    expect(render("saving")).toContain("Saving…");
    expect(render("saved")).toContain("Saved");
    expect(render("failed")).toContain("Not saved.");
    expect(render("idle")).not.toMatch(/Saving|Saved|Not saved/);
  });

  it("offers Try again only when the last save failed", () => {
    expect(render("failed")).toContain("Try again");
    for (const status of ["idle", "saving", "saved", "reload"] as const) expect(render(status)).not.toContain("Try again");
  });

  it("offers Reload when the server will not take a save from this page", () => {
    expect(render("reload")).toContain("Reload");
    expect(render("reload")).toContain("Not saved.");
  });
});
