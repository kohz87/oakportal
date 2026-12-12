import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, TextInput } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import { saveSignerContactAction } from "../actions/save-signer-contact-action";
import { SaveToContactsBox } from "./SaveToContactsBox";
import { SignerPersonRow, type SignerPersonRowProps } from "./SignerPersonRow";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/save-signer-email-action", () => ({ saveSignerEmailAction: vi.fn() }));
vi.mock("../actions/save-signer-contact-action", () => ({ saveSignerContactAction: vi.fn() }));

const officer: SignerSource = { key: "o", name: "Mei Ling Tan", role: "Director", email: "", address: "", contactId: null, officerId: "o1" };
const onAdd = vi.fn<SignerPersonRowProps["onAdd"]>();
let props: SignerPersonRowProps;

describe("SignerPersonRow after an add", () => {
  function row(patch: Partial<SignerPersonRowProps> = {}) {
    props = { ...props, ...patch };
    slots.next = 0;
    return SignerPersonRow(props);
  }
  const input = () => findElements(row(), (element) => element.type === TextInput)[0]!.props;
  const box = () => findElements(row(), (element) => element.type === SaveToContactsBox)[0]?.props;
  const said = () => findElements(row(), (element) => element.props.role === "alert" || element.props.role === "status").map((element) => element.props);
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const type = (value: string) => input().onChange({ currentTarget: { value } });
  async function press() {
    findElements(row(), (element) => element.type === Button)[0]!.props.onClick();
    await settle();
  }

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    props = { person: officer, showRole: true, added: false, canLinkOfficer: true, whyNot: () => null, onAdd, onPending: () => undefined };
    vi.mocked(saveSignerContactAction).mockResolvedValue({ ok: true, outcome: { kind: "other-name", name: "Ravi Kumar" } });
  });

    it("says an email belongs to someone else as a note, unticks the box, and forgets the note once the signer is removed", async () => {
      type("mei@kopi.example");
      await press();
      row({ added: true });
      expect(said()).toMatchObject([{ role: "status", className: "foot-note esg-amber" }]);
      expect(input()["aria-invalid"]).toBe(false);
      expect(box()!.checked).toBe(false);
      row({ added: false });
      expect(said()).toEqual([]);
      row({ added: true });
      expect(said()).toEqual([]);
    });

    it("clears a refusal as soon as something is typed, and never marks the box invalid for it", async () => {
      row({ whyNot: () => "Ann is already a signer with this email." });
      type("ann@kopi.example");
      await press();
      expect(said()).toMatchObject([{ role: "alert", className: "form-error" }]);
      expect(input()["aria-invalid"]).toBe(false);
      type("ann.lim@kopi.example");
      expect(said()).toEqual([]);
    });

    it("drops a refusal once the person is added another way", async () => {
    row({ whyNot: () => "Ann is already a signer with this email." });
    type("ann@kopi.example");
    await press();
    row({ added: true });
    expect(said()).toEqual([]);
    row({ added: false });
    expect(said()).toEqual([]);
  });

  it("refuses an email the signer save would refuse, before anything is added", async () => {
      type("josé@kopi.example");
      await press();
      expect(input()["aria-invalid"]).toBe(true);
      expect(said()).toMatchObject([{ role: "alert", children: "Enter a valid email address." }]);
      expect(saveSignerContactAction).not.toHaveBeenCalled();
      expect(onAdd).not.toHaveBeenCalled();
    });

    it("keeps the email box focusable while saving", async () => {
      vi.mocked(saveSignerContactAction).mockReturnValue(new Promise(() => undefined));
      type("mei@kopi.example");
      await press();
      expect(input()).toMatchObject({ readOnly: true, disabled: false });
      expect(findElements(row(), (element) => element.type === Button)[0]!.props.disabled).toBeUndefined();
    });

    it("starts unticked where the officer may be a firm", () => {
      row({ person: { ...officer, saveByDefault: false } });
      expect(box()!.checked).toBe(false);
    });

    it("offers no save for a contact that cannot be read, and does not say there is no email", () => {
      const tree = row({ person: { ...officer, contactId: "c1", contactUnavailable: true } });
      expect(findElements(tree, (element) => element.type === SaveToContactsBox)).toEqual([]);
      const text = findElements(tree, (element) => element.type === "span").map((element) => element.props.children);
      expect(text).toContain("This email is used on this envelope only.");
      expect(text).toContain("Director");
    });
});
