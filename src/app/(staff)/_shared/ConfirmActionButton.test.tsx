import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfirmActionButton } from "./ConfirmActionButton";

const action = async () => ({ ok: true as const });

// The dialog opens on a click, which a server render cannot do; these check what is on the page before that.
describe("ConfirmActionButton", () => {
  const render = (inMoreMenu: boolean) =>
    renderToStaticMarkup(
      <ConfirmActionButton label="Cancel task" action={action} fields={{ taskId: "t1" }} title="Cancel this task?" inMoreMenu={inMoreMenu}>
        <p>The work stops.</p>
      </ConfirmActionButton>,
    );

  it("shows only the button until it is used", () => {
    expect(render(false)).toContain("Cancel task");
    expect(render(false)).not.toContain('role="dialog"');
  });

  it("no longer holds the More menu open for its dialog, which is drawn outside the menu", () => {
    const html = render(true);
    expect(html).not.toContain("data-keep-open");
    expect(html).not.toContain('role="dialog"');
  });
});
