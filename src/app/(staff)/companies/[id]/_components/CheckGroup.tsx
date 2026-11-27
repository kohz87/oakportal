export interface CheckGroupProps {
  name: string;
  legend: string;
  options: readonly { value: string; label: string }[];
  emptyText: string;
}

// A set of checkboxes that post under one name. Used by the new-agreement form (mockup .fs and .tgl).
export function CheckGroup({ name, legend, options, emptyText }: CheckGroupProps) {
  return (
    <fieldset className="fs field">
      <legend>{legend}</legend>
      {options.length === 0 ? <p className="foot-note">{emptyText}</p> : null}
      {options.map((option) => (
        <label key={option.value} className="tgl">
          <input type="checkbox" name={name} value={option.value} />
          <span>
            <b>{option.label}</b>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
