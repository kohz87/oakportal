import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import { SignerPersonRow, type SignerPersonRowProps } from "./SignerPersonRow";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));

const person: SignerSource = { key: "o", name: "ZZ UX TEST Mei Ling", role: "Director", email: "", address: "", contactId: null, officerId: "o1" };

describe("SignerPersonRow refusals", () => {
  let props: SignerPersonRowProps;
  function row(patch: Partial<SignerPersonRowProps> = {}) {
    props = { ...props, ...patch };
    slots.next = 0;
    return SignerPersonRow(props);
  }
  const alerts = () => findElements(row(), (element) => element.props.role === "alert").map((element) => element.props.children);

  beforeEach(() => {
    slots.values.length = 0;
    props = { person, showRole: true, added: false, onAdd: () => "ZZ UX TEST Ann is already a signer with this email." };
  });

  it("says why the person was not added, and drops it once they are added another way", () => {
    findElements(row(), (element) => element.type === Button)[0]!.props.onClick();
    expect(alerts()).toEqual(["ZZ UX TEST Ann is already a signer with this email."]);
    row({ added: true });
    expect(alerts()).toEqual([]);
    row({ added: false });
    expect(alerts()).toEqual([]);
  });
});
