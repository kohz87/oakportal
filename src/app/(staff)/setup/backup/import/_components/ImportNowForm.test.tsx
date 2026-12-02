import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const ctl = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({ useKeptForm: () => ({ state: ctl.state, blocked: false, formProps: {} }) }));
vi.mock("../actions/start-oakcloud-import-action", () => ({ startOakcloudImportAction: vi.fn() }));

import { ImportNowForm } from "./ImportNowForm";

const render = () => renderToStaticMarkup(<ImportNowForm importId="i1" blockedReason={null} overwriteText={null} />);

describe("ImportNowForm errors", () => {
  it("shows a wrong confirmation word under the confirmation box, not under the password", () => {
    ctl.state = { ok: false, error: "Type IMPORT in capitals to confirm.", fieldErrors: { confirmation: ["Type IMPORT."] } };
    const html = render();
    const password = html.indexOf('name="password"');
    const confirmation = html.indexOf('name="confirmation"');
    const message = html.indexOf('data-field-error="confirmation"');
    expect(message).toBeGreaterThan(confirmation);
    expect(html.slice(password, confirmation)).not.toContain("data-field-error");
    expect(html.slice(confirmation)).toContain("Type IMPORT.");
  });
  it("puts a general refusal on a line of its own, not under any box", () => {
    ctl.state = { ok: false, error: "An import is already running." };
    const html = render();
    expect(html).toContain("An import is already running.");
    expect(html).not.toContain("data-field-error");
  });
  it("shows a password message under the password box", () => {
    ctl.state = { ok: false, error: "Type the password for this backup.", fieldErrors: { password: ["Type the password."] } };
    const html = render();
    expect(html.indexOf('data-field-error="password"')).toBeGreaterThan(html.indexOf('name="password"'));
    expect(html.indexOf('data-field-error="password"')).toBeLessThan(html.indexOf('name="confirmation"'));
  });
});
