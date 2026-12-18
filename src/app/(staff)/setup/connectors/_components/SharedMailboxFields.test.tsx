import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SharedMailboxFields } from "./SharedMailboxFields";

vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("SharedMailboxFields", () => {
  it("puts the two switches in setting rows between the address and Look back fields", () => {
    const html = renderToStaticMarkup(<SharedMailboxFields values={{}} secretsSet={{}} errors={{}} />);
    expect(html).toMatch(/name="mailbox".*<\/label><div class="tgl"><label class="tpill"><input[^>]*name="sendMail".*<\/label><\/div><div class="tgl"><label class="tpill"><input[^>]*name="syncMail".*<\/label><\/div><label class="field">/);
  });

  it("keeps the fieldset's space and divider rules for a switch row", () => {
    const controls = readFileSync(join(process.cwd(), "src/styles/controls.css"), "utf8");
    expect(controls).toContain(".fs>.field+.field,.fs>.field+.tgl,.fs>.tgl+.field{margin-top:14px}");
    expect(controls).toContain("div.tgl:has(+.field){border-bottom:1px solid var(--hair)}");
  });
});
