import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DeadlineResponsibilityForm } from "./DeadlineResponsibilityForm";

vi.mock("../actions/set-deadline-responsibility-action", () => ({ setDeadlineResponsibilityAction: vi.fn() }));

const render = (value: string | null) =>
  renderToStaticMarkup(<DeadlineResponsibilityForm deadlineId="d1" filingResponsibility={value} filingProviderName={null} />);

describe("DeadlineResponsibilityForm", () => {
  it("shows our firm for a deadline with no filer set", () => {
    const html = render(null);
    expect(html).toMatch(/<option value="OAKCLOUD"[^>]*selected=""[^>]*>Our firm<\/option>/);
    expect(html).not.toMatch(/<option value="UNCONFIRMED"[^>]*selected/);
  });

  it("keeps a stored choice selected", () => {
    expect(render("UNCONFIRMED")).toMatch(/<option value="UNCONFIRMED"[^>]*selected=""/);
  });
});
