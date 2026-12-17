import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, TextInput } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import type { WizardSigner } from "../_lib/wizard-types";
import { saveSignerContactAction } from "../actions/save-signer-contact-action";
import { saveSignerEmailAction } from "../actions/save-signer-email-action";
import { SaveToContactsBox } from "./SaveToContactsBox";
import { SignerEmailBox, type SignerEmailBoxProps } from "./SignerEmailBox";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/save-signer-email-action", () => ({ saveSignerEmailAction: vi.fn() }));
vi.mock("../actions/save-signer-contact-action", () => ({ saveSignerContactAction: vi.fn() }));

const officerSigner: WizardSigner = { id: "s1", name: "ZZ UX TEST Mei Ling", role: "Director", email: "", address: "", contactId: null, officerId: "o1", group: "A" };
const contactSigner: WizardSigner = { ...officerSigner, id: "s2", contactId: "c1", officerId: null };
const person: SignerSource = { key: "officer-o1", name: "ZZ UX TEST Mei Ling", role: "Director", email: "", address: "", contactId: null, officerId: "o1" };
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("SignerEmailBox", () => {
  let props: SignerEmailBoxProps;
  const onSaved = vi.fn<SignerEmailBoxProps["onSaved"]>();
  const onPending = vi.fn<SignerEmailBoxProps["onPending"]>();

  // Calls the box as a function, so its state survives from one call to the next, as it does between renders.
  function box(patch: Partial<SignerEmailBoxProps> = {}) {
    props = { ...props, ...patch };
    slots.next = 0;
    return SignerEmailBox(props);
  }
  const find = <T,>(test: Parameters<typeof findElements>[1], tree = box()) => findElements(tree, test) as { props: T }[];
  const input = () => find<{ readOnly: boolean; "aria-invalid": boolean; onChange: (event: unknown) => void }>((element) => element.type === TextInput)[0]?.props;
  const checkbox = () => find<{ checked: boolean }>((element) => element.type === SaveToContactsBox)[0]?.props;
  const button = () => find<{ children: unknown; disabled: boolean; onClick: () => void }>((element) => element.type === Button)[0]?.props;
  const texts = () => find<{ children: unknown }>((element) => element.props.className === "foot-note" || element.props.role === "alert" || element.props.role === "status").map((element) => element.props.children);
  const type = (value: string) => input()!.onChange({ currentTarget: { value } });
  async function press() {
    button()!.onClick();
    await settle();
  }

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    props = { signer: officerSigner, person, loading: false, canLinkOfficer: true, others: [], onSaved, onPending };
    vi.mocked(saveSignerContactAction).mockResolvedValue({ ok: true, outcome: { kind: "saved", contactId: "c9" } });
    vi.mocked(saveSignerEmailAction).mockResolvedValue({ ok: true });
  });

  it("shows the email box for a contact with no email, with the Save to Contacts box", () => {
    box({ signer: contactSigner, person: { ...person, contactId: "c1" } });
    expect(input()).toMatchObject({ "aria-invalid": false });
    expect(checkbox()).toMatchObject({ checked: true });
    expect(button()).toMatchObject({ children: "Add email", disabled: true });
  });

  it("gives an officer without permission to save a sentence and no box", () => {
    box({ canLinkOfficer: false });
    expect(checkbox()).toBeUndefined();
    expect(texts()).toEqual(["No contact record, so this email is used on this envelope only."]);
  });

  it("ticks Save to Contacts for an officer with permission", () => {
    box();
    expect(checkbox()).toMatchObject({ checked: true });
  });

  it("gives a company officer a sentence and no box", () => {
    box({ person: { ...person, isCompany: true } });
    expect(checkbox()).toBeUndefined();
    expect(texts()).toEqual(["No contact record, so this email is used on this envelope only."]);
  });

  it("starts unticked when the person's default is off, also when the person arrives after the box", () => {
    box({ person: null });
    expect(checkbox()).toBeUndefined();
    box({ person: { ...person, saveByDefault: false } });
    expect(checkbox()).toMatchObject({ checked: false });
  });

  it("gives a person whose contact cannot be read a sentence", () => {
    box({ person: { ...person, contactUnavailable: true } });
    expect(checkbox()).toBeUndefined();
    expect(texts()).toEqual(["This email is used on this envelope only."]);
  });

  it("refuses an invalid email before anything is saved", async () => {
    box();
    type("josé@kopi.example");
    await press();
    expect(input()!["aria-invalid"]).toBe(true);
    expect(texts()).toEqual(["Enter a valid email address."]);
    expect(saveSignerContactAction).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("makes the input read-only while the save runs", async () => {
    let answer: (value: unknown) => void = () => undefined;
    vi.mocked(saveSignerContactAction).mockReturnValue(new Promise((resolve) => (answer = resolve)) as never);
    box();
    type("mei@kopi.example");
    button()!.onClick();
    expect(input()!.readOnly).toBe(true);
    expect(button()).toMatchObject({ children: "Saving…" });
    answer({ ok: true, outcome: { kind: "saved", contactId: "c9" } });
    await settle();
  });

  it("shows nothing for a manual signer, or while loading", () => {
    expect(box({ signer: { ...officerSigner, contactId: null, officerId: null } })).toBeNull();
    expect(box({ loading: true })).toBeNull();
  });

  it("shows nothing for a signer who already has an email", () => {
    expect(box({ signer: { ...officerSigner, email: "mei@kopi.example" } })).toBeNull();
  });

  it("saves, reports the new email, and keeps the note once the signer has an email", async () => {
    vi.mocked(saveSignerEmailAction).mockRejectedValue(new Error("offline"));
    box({ signer: contactSigner, person: { ...person, contactId: "c1" } });
    type("mei@kopi.example");
    await press();
    expect(onSaved).toHaveBeenCalledWith({ email: "mei@kopi.example", contactId: "c1" }, { saved: false, linked: false });
    box({ signer: { ...contactSigner, email: "mei@kopi.example" } });
    expect(texts()).toEqual(["Added to this envelope, but not saved to Contacts."]);
    expect(find((element) => element.props.role === "status")).toHaveLength(1);
  });

  it("names the box on screen as well as to a screen reader", () => {
    expect(find<{ placeholder: string }>((element) => element.type === TextInput)[0]!.props.placeholder).toBe("Email address");
  });
});
