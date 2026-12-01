import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/invite-user-action", () => ({ inviteUserAction: vi.fn() }));
vi.mock("@/app/(staff)/_shared/use-saved-toast", () => ({ useSavedToast: vi.fn() }));

import { InviteUserForm } from "./InviteUserForm";

describe("InviteUserForm", () => {
  it("starts on a disabled Choose a role option and requires a role", () => {
    const html = renderToStaticMarkup(<InviteUserForm roles={[{ value: "r1", label: "Admin" }, { value: "r2", label: "Staff" }]} onDone={() => {}} />);
    const select = /<select[^>]*name="roleId"[^>]*>/.exec(html)?.[0] ?? "";
    expect(select).toMatch(/\srequired(=""|\s|>)/);
    const placeholder = /<option[^>]*value=""[^>]*>Choose a role<\/option>/.exec(html)?.[0] ?? "";
    expect(placeholder).toMatch(/\sdisabled(=""|\s|>)/);
    // The select's default value is the empty option, so no real role is selected.
    expect(html).not.toMatch(/<option[^>]*value="r\d"[^>]*selected/);
    expect(html.indexOf("Choose a role")).toBeLessThan(html.indexOf("Admin"));
  });
});
