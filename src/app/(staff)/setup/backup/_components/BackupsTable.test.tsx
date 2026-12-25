import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { BackupDisplayRow } from "../_lib/backup-rows";
import { BackupsTable } from "./BackupsTable";

vi.mock("./BackupRowActions", () => ({ BackupRowActions: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/setup/backup", useSearchParams: () => new URLSearchParams() }));

const row = (n: number): BackupDisplayRow => ({
  id: "b" + n, name: "ZZ UX TEST Backup " + String(n).padStart(3, "0"), status: "COMPLETED", statusLabel: "Completed", statusTone: "green", sizeText: "1 MB",
  records: 1, files: 0, created: "1 Dec 2026", sizeBytes: 1000, createdAtMs: 1_000_000 - n, errorMessage: null, keptText: null, completed: true, locked: false, sharepoint: "—",
});

describe("BackupsTable", () => {
  it("shows 50 backups a page and a pager", () => {
    const html = renderToStaticMarkup(<BackupsTable rows={Array.from({ length: 120 }, (_, n) => row(n))} />);
    expect(html).toContain("1-50 of 120 backups");
    expect(html).toContain("ZZ UX TEST Backup 049");
    expect(html).not.toContain("ZZ UX TEST Backup 050");
  });

  it("says under its name why a backup is kept", () => {
    const html = renderToStaticMarkup(<BackupsTable rows={[{ ...row(1), keptText: "ZZ UX TEST kept because" }]} />);
    expect(html).toContain("ZZ UX TEST kept because");
  });
});
