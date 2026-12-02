import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CommunicationRow } from "../_lib/to-communication-rows";
import { CommunicationSubLine } from "./CommunicationSubLine";

const row = { channel: "Call", direction: "Outbound", subject: "Annual return", summary: "Agreed the timetable ".repeat(10), editedBy: "Edited by Administrator, 2 Dec 2026" } as CommunicationRow;

describe("CommunicationSubLine", () => {
  it("puts the edit note on its own line, outside the cut-off summary line", () => {
    const html = renderToStaticMarkup(<CommunicationSubLine row={row} />);
    expect(html).toContain('<span class="clamp-2"');
    expect(html).toContain('<span class="comm-edited">Edited by Administrator, 2 Dec 2026</span>');
    expect(html.indexOf("clamp-2")).toBeLessThan(html.indexOf("comm-edited"));
  });
  it("shows only the first line when the entry was never edited", () => {
    const html = renderToStaticMarkup(<CommunicationSubLine row={{ ...row, editedBy: null, subject: null }} />);
    expect(html).toContain("Call · Outbound");
    expect(html).not.toContain("comm-edited");
  });
});
