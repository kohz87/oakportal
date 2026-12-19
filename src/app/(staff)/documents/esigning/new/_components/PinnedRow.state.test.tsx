import { type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MoreMenu } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import { PinnedRow, type PinnedRowProps } from "./PinnedRow";

vi.mock("@/lib/db/client", () => ({ db: {} }));

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));

const ann: SignerSource = { key: "pinned-c1", name: "ZZ UX TEST Ann", role: "Signer", email: "ann@example.com", address: "", contactId: "c1", officerId: null };

describe("PinnedRow state", () => {
  let props: PinnedRowProps;
  function row(patch: Partial<PinnedRowProps> = {}) {
    props = { ...props, ...patch };
    slots.next = 0;
    return PinnedRow(props);
  }
  const alerts = () => findElements(row(), (element) => element.props.role === "alert").map((element) => element.props.children);
  // The Unpin item inside the More menu, as the menu renders it when open.
  function unpinItem() {
    const menu = findElements(row(), (element) => element.type === MoreMenu)[0]!;
    const close = vi.fn();
    const item = (menu.props.children as (close: () => void) => ReactElement<{ onClick: () => void }>)(close);
    return { item, close };
  }

  beforeEach(() => {
    slots.values.length = 0;
    props = { person: ann, added: false, busy: false, onAdd: () => "ZZ UX TEST Ann is already a signer with this email.", onUnpin: vi.fn() };
  });

  it("calls onUnpin once with the person from the menu, and closes the menu", () => {
    const { item, close } = unpinItem();
    item.props.onClick();
    expect(close).toHaveBeenCalledTimes(1);
    expect(props.onUnpin).toHaveBeenCalledTimes(1);
    expect(props.onUnpin).toHaveBeenCalledWith(ann);
  });

  it("does nothing on a second Unpin while the pin is being saved", () => {
    row({ busy: true });
    const { item, close } = unpinItem();
    expect(renderToStaticMarkup(item)).toContain('aria-disabled="true"');
    item.props.onClick();
    expect(close).toHaveBeenCalledTimes(1);
    expect(props.onUnpin).not.toHaveBeenCalled();
  });

  it("says why an add was refused, and drops it once the person is added", () => {
    findElements(row(), (element) => element.props["aria-label"] === "Add ZZ UX TEST Ann as a signer")[0]!.props.onClick();
    expect(alerts()).toEqual(["ZZ UX TEST Ann is already a signer with this email."]);
    row({ added: true });
    expect(alerts()).toEqual([]);
    row({ added: false });
    expect(alerts()).toEqual([]);
  });
});
