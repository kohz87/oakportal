import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, ButtonLink, Field, TextInput, TogglePill } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { saveSignerContactAction } from "../actions/save-signer-contact-action";
import { updateSignerContactAction } from "../actions/update-signer-contact-action";
import type { SignerEditContext } from "../_lib/signer-edit-context";
import type { SignerSource } from "../_lib/signer-source-types";
import type { WizardSigner } from "../_lib/wizard-types";
import { SignerEditForm } from "./SignerEditForm";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots),
  useId: () => "name",
}));
vi.mock("../actions/save-signer-contact-action", () => ({ saveSignerContactAction: vi.fn() }));
vi.mock("../actions/update-signer-contact-action", () => ({ updateSignerContactAction: vi.fn() }));

const signer: WizardSigner = { id: "r1", name: "ZZ UX TEST Mei", role: "Director", email: "mei@example.com", address: "", contactId: "c1", officerId: null, group: "A" };
const other: WizardSigner = { ...signer, id: "r2", name: "ZZ UX TEST Ravi", email: "ravi@example.com", contactId: "c2" };
const officer: SignerSource = { key: "officer-o1", name: signer.name, role: "Director", email: "", address: "", contactId: null, officerId: "o1" };
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("SignerEditForm", () => {
  const onSave = vi.fn();
  const onSaved = vi.fn();
  const onPending = vi.fn();
  const context: SignerEditContext = {
    companyId: "co1",
    myEmail: "staff@example.com",
    person: null,
    loading: false,
    canSaveContact: true,
    canUpdateContact: true,
    canLinkOfficer: true,
    canReadContacts: true,
    signerContactIds: ["c2"],
    onSaved,
  };
  const render = (who: WizardSigner = signer, patch: Partial<SignerEditContext> = {}) => {
    slots.next = 0;
    return SignerEditForm({ signer: who, others: [who, other], context: { ...context, ...patch }, onSave, onCancel: () => {}, onPending }) as ReactElement;
  };
  const find = (tree: ReactElement, type: unknown) => findElements(tree, (element) => element.type === type).map((element) => element.props);
  const type = (index: number, value: string, who = signer) => find(render(who), TextInput)[index]!.onChange({ currentTarget: { value } });
  const submit = async (who: WizardSigner = signer, patch: Partial<SignerEditContext> = {}) => {
    findElements(render(who, patch), (element) => element.type === "form")[0]!.props.onSubmit({ preventDefault: () => {} });
    await settle();
  };
  const alert = (tree: ReactElement) => findElements(tree, (element) => element.props.role === "alert")[0]?.props.children;

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    vi.stubGlobal("document", { getElementById: () => null });
    vi.mocked(updateSignerContactAction).mockResolvedValue({ ok: true });
    vi.mocked(saveSignerContactAction).mockResolvedValue({ ok: true, outcome: { kind: "saved", contactId: "c9" } });
  });

  it("shows only Name and Email", () => {
    expect(find(render(), Field).map((props) => props.label)).toEqual(["Name", "Email"]);
  });

  it("has Update the contact on by default, saves name and email, and leaves the role alone", async () => {
    expect(find(render(), TogglePill)[0]).toMatchObject({ label: "Update the contact", checked: true });
    type(1, "new@example.com");
    await submit();
    expect(updateSignerContactAction).toHaveBeenCalledWith({ contactId: "c1", name: undefined, email: "new@example.com", companyId: "co1" });
    expect(onSave).toHaveBeenLastCalledWith({ name: "ZZ UX TEST Mei", email: "new@example.com", contactId: "c1" }, null);
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("says a changed email is saved as Main when the old one is kept for another company", () => {
    const marked = (emailCompany?: string) => {
      slots.next = 0;
      const tree = SignerEditForm({ signer, others: [signer], context, onSave, onCancel: () => {}, onPending, emailCompany }) as ReactElement;
      return findElements(tree, (element) => element.props.children === "Saved as their Main email").length;
    };
    expect(marked("ZZ UX TEST Harbour")).toBe(0);
    type(1, "new@example.com");
    expect(marked("ZZ UX TEST Harbour")).toBe(1);
    expect(marked()).toBe(0);
    find(render(), TogglePill)[0]!.onChange(false);
    expect(marked("ZZ UX TEST Harbour")).toBe(0);
  });

  it("writes nothing to the contact with the toggle off", async () => {
    find(render(), TogglePill)[0]!.onChange(false);
    type(1, "new@example.com");
    await submit();
    expect(updateSignerContactAction).not.toHaveBeenCalled();
    expect(onSave).toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("offers Save to Contacts, on, for a signer with no contact", async () => {
    const loose = { ...signer, contactId: null };
    expect(find(render(loose), TogglePill)[0]).toMatchObject({ label: "Save to Contacts", checked: true });
    type(0, "ZZ UX TEST Mei Two", loose);
    await submit(loose);
    expect(saveSignerContactAction).toHaveBeenCalledWith({ officerId: undefined, name: "ZZ UX TEST Mei Two", email: "mei@example.com", signerContactIds: ["c2"] });
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ contactId: "c9" }), null);
  });

  it("saves an untouched signer with no contact while the toggle is on", async () => {
    const loose = { ...signer, contactId: null };
    await submit(loose);
    expect(saveSignerContactAction).toHaveBeenCalledOnce();
  });

  it("never saves the signed-in person's own signer as a contact", async () => {
    const me = { ...signer, contactId: null, email: "Staff@example.com" };
    expect(find(render(me), TogglePill)).toHaveLength(0);
    type(0, "ZZ UX TEST Fixed Name", me);
    await submit(me);
    expect(saveSignerContactAction).not.toHaveBeenCalled();
    expect(onSave).toHaveBeenCalled();
  });

  it("never saves the signed-in person's own email typed onto a signer with no contact", async () => {
    const loose = { ...signer, contactId: null };
    type(1, "staff@example.com", loose);
    await submit(loose);
    expect(saveSignerContactAction).not.toHaveBeenCalled();
    expect(onSave).toHaveBeenCalled();
  });

  it("starts off for a contact-less officer who is often a firm", () => {
    const officerSigner = { ...signer, contactId: null, officerId: "o1" };
    expect(find(render(officerSigner, { person: { ...officer, saveByDefault: false } }), TogglePill)[0]).toMatchObject({ checked: false });
  });

  it("has no toggle, and says so, without the permission or for a company officer", () => {
    const officerSigner = { ...signer, contactId: null, officerId: "o1" };
    for (const tree of [render(signer, { canUpdateContact: false }), render(officerSigner, { person: { ...officer, isCompany: true } }), render(signer, { person: { ...officer, contactUnavailable: true } })]) {
      expect(find(tree, TogglePill)).toHaveLength(0);
      expect(findElements(tree, (element) => element.props.children === "These changes are for this envelope only.")).toHaveLength(1);
    }
  });

  it("waits for the officer list before a contact-less officer can be saved", () => {
    const officerSigner = { ...signer, contactId: null, officerId: "o1" };
    expect(find(render(officerSigner, { loading: true }), Button)[1]).toMatchObject({ disabled: true });
  });

  it("opens the linked contact in a new tab, only when there is one the person may read", () => {
    expect(find(render(), ButtonLink)[0]).toMatchObject({ href: "/contacts/c1", target: "_blank", rel: "noopener" });
    expect(findElements(render(), (element) => element.props.className === "esg-sr-only")[0]!.props.children).toContain("opens in a new tab");
    expect(find(render({ ...signer, contactId: null }), ButtonLink)).toHaveLength(0);
    expect(find(render(signer, { canReadContacts: false }), ButtonLink)).toHaveLength(0);
  });

  it("is not pending until something differs from the signer", () => {
    render();
    expect(onPending).toHaveBeenLastCalledWith(false);
    type(1, "new@example.com");
    render();
    expect(onPending).toHaveBeenLastCalledWith(true);
  });

  it("refuses an email another signer uses, without writing to Contacts", async () => {
    type(1, "RAVI@example.com");
    await submit();
    expect(updateSignerContactAction).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("says so and can be used again when the contact save cannot be sent", async () => {
    vi.mocked(updateSignerContactAction).mockRejectedValueOnce(new Error("offline"));
    type(1, "new@example.com");
    await submit();
    expect(alert(render())).toBe("The contact could not be updated. Check your connection and try again.");
    expect(find(render(), Button)[1]).toMatchObject({ disabled: false });
    expect(onSave).not.toHaveBeenCalled();
  });
});
