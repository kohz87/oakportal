export interface CheckGroupProps {
  name: string;
  legend: string;
  options: readonly { value: string; label: string }[];
  emptyText: string;
}

// A set of checkboxes that post under one name. Used by the new-agreement form.
export function CheckGroup({ name, legend, options, emptyText }: CheckGroupProps) {
  return (
    <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
      <legend>{legend}</legend>
      {options.length === 0 ? <p className="foot-note">{emptyText}</p> : null}
      {options.map((option) => (
        <label key={option.value} style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" name={name} value={option.value} />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
