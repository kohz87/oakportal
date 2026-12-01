import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfirmDialog } from "./ConfirmDialog";
import { Dialog } from "./Dialog";
import { Drawer } from "./Drawer";

const noop = () => undefined;

describe("Dialog", () => {
  it("has an X button that says Close", () => {
    const html = renderToStaticMarkup(
      <Dialog open onClose={noop} label="Add officer">
        <h2>Add officer</h2>
      </Dialog>,
    );
    expect(html).toContain('class="modal-x"');
    expect(html).toContain('aria-label="Close"');
  });
  it("can leave the X out for a dialog that has its own close control", () => {
    const html = renderToStaticMarkup(
      <Dialog open onClose={noop} label="Search" hideClose>
        <p>Search</p>
      </Dialog>,
    );
    expect(html).not.toContain("modal-x");
  });
  it("shows nothing, and asks nothing, while closed", () => {
    expect(renderToStaticMarkup(<Dialog open={false} onClose={noop}><p>x</p></Dialog>)).toBe("");
  });
  it("keeps a confirmation dialog to its own Cancel and confirm buttons", () => {
    const html = renderToStaticMarkup(
      <ConfirmDialog open title="Remove?" confirmLabel="Remove" onConfirm={noop} onCancel={noop}>
        <p>Sure?</p>
      </ConfirmDialog>,
    );
    expect(html).not.toContain("modal-x");
  });
});

describe("Drawer", () => {
  it("has an X button at the top, ahead of the content", () => {
    const html = renderToStaticMarkup(
      <Drawer open onClose={noop} label="Request documents">
        <p>Body</p>
      </Drawer>,
    );
    expect(html.indexOf("modal-x")).toBeGreaterThan(-1);
    expect(html.indexOf("modal-x")).toBeLessThan(html.indexOf("Body"));
  });
  it("can leave the X out when the body shows its own Close", () => {
    const html = renderToStaticMarkup(
      <Drawer open onClose={noop} hideClose>
        <p>Body</p>
      </Drawer>,
    );
    expect(html).not.toContain("modal-x");
  });
});
