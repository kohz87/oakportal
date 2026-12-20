import { TextInput } from "@/components/ui";

export interface PublicCustomOptionInputProps {
  id: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  required: boolean;
  /** The question cannot be changed. */
  disabled?: boolean;
  aria: { "aria-describedby"?: string; "aria-invalid"?: boolean };
}

// A dropdown that also takes the person's own answer: a text box with a list of the choices. It works with no script at all.
export function PublicCustomOptionInput({ id, name, options, value, required, disabled = false, aria }: PublicCustomOptionInputProps) {
  const listId = id + "-choices";
  // The box holds the wording the person reads; the server turns a wording that is one of the choices back into its stored value.
  const shown = options.find((option) => option.value === value)?.label ?? value;
  return (
    <>
      <TextInput id={id} name={name} list={listId} defaultValue={shown} required={required} disabled={disabled} placeholder="Choose or type" autoComplete="off" {...aria} />
      <datalist id={listId}>
        {options.map((option) => (
          <option key={option.value} value={option.label} />
        ))}
      </datalist>
    </>
  );
}
