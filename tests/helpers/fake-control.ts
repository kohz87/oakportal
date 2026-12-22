// A made-up question row of the public form, with the attributes and message line PublicFormFieldRow draws, for the check that marks
// every wrong question at once. No browser: it answers only what that code asks.
export interface FakeControl {
  id?: string;
  willValidate?: boolean;
  closest?: (selector: string) => unknown;
  name: string;
  type: string;
  value: string;
  checked?: boolean;
  disabled?: boolean;
  files?: { length: number };
  options?: { length: number };
  validity?: { valid: boolean; valueMissing: boolean };
  validationMessage?: string;
  attrs: Record<string, string>;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  focus: () => void;
  focused: boolean;
}

export function fakeControl(init: Partial<FakeControl> & { name?: string; type?: string; value?: string } = {}): FakeControl {
  const control: FakeControl = {
    name: "", type: "text", value: "", attrs: {}, focused: false,
    ...init,
    getAttribute: (name) => control.attrs[name] ?? null,
    setAttribute: (name, value) => void (control.attrs[name] = value),
    removeAttribute: (name) => void delete control.attrs[name],
    focus: () => void (control.focused = true),
  };
  return control;
}
