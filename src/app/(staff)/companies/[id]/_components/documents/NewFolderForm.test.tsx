import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { TextInput } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { NewFolderForm } from "./NewFolderForm";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => ({ ...(await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots), useId: () => "problem-id" }));

// The form keeps the typed name between calls (the state helper stands in for React's), so a test types, submits and reads the result.
describe("NewFolderForm", () => {
  const onCreate = vi.fn();
  const render = () => {
    slots.next = 0;
    return NewFolderForm({ parentName: "0. ZZ Client Files", primary: true, pending: false, onCreate });
  };
  const type = (value: string) => findElements(render(), (el) => el.type === TextInput)[0]!.props.onChange({ target: { value } });
  const submit = () => findElements(render(), (el) => el.type === "form")[0]!.props.onSubmit({ preventDefault: () => undefined });

  beforeEach(() => {
    slots.values.length = 0;
    onCreate.mockClear();
  });

  it("creates the folder with the name trimmed", () => {
    type("  ZZ UX TEST New  ");
    submit();
    expect(onCreate).toHaveBeenCalledWith("ZZ UX TEST New");
  });

  it("shows why a name is refused, and does not create anything", () => {
    type("a/b");
    submit();
    expect(onCreate).not.toHaveBeenCalled();
    const message = findElements(render(), (el) => el.type === FieldMessages)[0]!;
    expect(message.props.messages[0]).toContain("SharePoint does not accept that name");
    // The message is tied to the box, so a screen reader reads it with the name.
    expect(findElements(render(), (el) => el.type === TextInput)[0]!.props["aria-describedby"]).toBe(message.props.id);
  });

  it("does nothing on Enter while the form is off", () => {
    slots.values.length = 0;
    const off = () => {
      slots.next = 0;
      return NewFolderForm({ parentName: "Clients", primary: false, pending: true, onCreate });
    };
    findElements(off(), (el) => el.type === TextInput)[0]!.props.onChange({ target: { value: "ZZ UX TEST New" } });
    findElements(off(), (el) => el.type === "form")[0]!.props.onSubmit({ preventDefault: () => undefined });
    expect(onCreate).not.toHaveBeenCalled();
  });
});
