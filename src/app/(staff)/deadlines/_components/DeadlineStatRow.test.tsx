import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { parseDeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlineStatRow } from "./DeadlineStatRow";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

describe("DeadlineStatRow", () => {
  it("says an overdue tile is past its due date, not that it needs filing now", () => {
    const html = renderToStaticMarkup(
      <DeadlineStatRow stats={{ overdue: 3, open: 5, completed: 0, unconfirmed: 1, pending: 1 }} search={parseDeadlineSearch({})} />,
    );
    expect(html).toContain("Past the due date");
    expect(html).not.toContain("Needs filing now");
  });
});
