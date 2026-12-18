import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, TextInput, TogglePill } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { saveSignerContactAction } from "../actions/save-signer-contact-action";
import { ManualSignerForm } from "./ManualSignerForm";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/save-signer-contact-action", () => ({ saveSignerContactAction: vi.fn() }));

const onAdd = vi.fn<(input: unknown) => string | void>();
const focus = vi.fn();
describe("ManualSignerForm while and after adding", () => {
  const form = () => {
    slots.next = 0;
    return ManualSignerForm({ onAdd, onPending: () => undefined, canSaveContact: true, myEmail: "staff@example.com" });
  };
  const inputs = () => findElements(form(), (element) => element.type === TextInput).map((element) => element.props);
  const box = () => findElements(form(), (element) => element.type === TogglePill)[0]!.props;
  const button = () => findElements(form(), (element) => element.type === Button)[0]!.props;
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  async function fillAndSubmit(email: string) {
    inputs()[0]!.onChange({ target: { value: "Ann Lim" } });
    inputs()[2]!.onChange({ target: { value: email } });
    const element = findElements(form(), (item) => item.type === "form")[0]!;
    (element.props.ref as { current: unknown }).current = { querySelector: (selector: string) => (selector === 'input[name="name"]' ? { focus } : null) };
    element.props.onSubmit({ preventDefault: () => undefined });
    await settle();
  }

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    vi.mocked(saveSignerContactAction).mockResolvedValue({ ok: true, outcome: { kind: "saved", contactId: "c1" } });
  });

    it("disables nothing that can hold focus while saving", async () => {
      vi.mocked(saveSignerContactAction).mockReturnValue(new Promise(() => undefined));
      await fillAndSubmit("ann.lim@kopi.example");
      for (const field of inputs()) {
        expect(field.readOnly).toBe(true);
        expect(field.disabled).toBeUndefined();
      }
      expect(box().disabled).toBeUndefined();
      expect(button()["aria-disabled"]).toBe(true);
      expect(button().disabled).toBeUndefined();
    });

    it("saves the name alone to Contacts when there is no email", async () => {
      await fillAndSubmit("");
      expect(saveSignerContactAction).toHaveBeenCalledWith({ name: "Ann Lim", email: "", signerContactIds: [] });
      expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ email: "", contactId: "c1" }));
    });

    it("turns the toggle back on for the next person", async () => {
      box().onChange(false);
      expect(box().checked).toBe(false);
      await fillAndSubmit("ann.lim@kopi.example");
      expect(box().checked).toBe(true);
      expect(saveSignerContactAction).not.toHaveBeenCalled();
    });

    it("never saves the signed-in person's own email to Contacts", async () => {
      await fillAndSubmit("Staff@Example.com");
      expect(saveSignerContactAction).not.toHaveBeenCalled();
      expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ email: "Staff@Example.com", contactId: null }));
    });

    it("puts the focus on Name once the person is added", async () => {
      await fillAndSubmit("ann.lim@kopi.example");
      expect(onAdd).toHaveBeenCalledOnce();
      expect(focus).toHaveBeenCalledOnce();
    });

    it("leaves the focus where it is when the person is refused", async () => {
      onAdd.mockReturnValueOnce("Ann Lim is already a signer.");
      await fillAndSubmit("ann.lim@kopi.example");
      expect(focus).not.toHaveBeenCalled();
    });

    it("refuses an email the signer save would refuse, before anything is added or saved", async () => {
      await fillAndSubmit("josé@kopi.example");
      expect(saveSignerContactAction).not.toHaveBeenCalled();
      expect(onAdd).not.toHaveBeenCalled();
      expect(inputs()[2]!["aria-invalid"]).toBe(true);
    });
});
