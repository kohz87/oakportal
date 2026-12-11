import { useId } from "react";
import { SelectInput } from "@/components/ui";
import { COUNTRIES } from "@/lib/contacts/countries";

export interface CountrySelectProps {
  name: string;
  /** The country already saved. A saved value that is not on the list (an old free-text entry) is kept as an option until a country is chosen. */
  defaultValue?: string | null;
  blankLabel?: string;
}

// A drop-down of countries, so one country is always one value. It starts on the saved country, or on "Not recorded".
export function CountrySelect({ name, defaultValue, blankLabel = "Not recorded" }: CountrySelectProps) {
  const noteId = useId();
  const saved = (defaultValue ?? "").trim();
  const legacy = saved !== "" && !COUNTRIES.includes(saved);
  const options = [
    { value: "", label: blankLabel },
    ...(legacy ? [{ value: saved, label: saved + " (old entry)" }] : []),
    ...COUNTRIES.map((country) => ({ value: country, label: country })),
  ];
  return (
    <>
      <SelectInput name={name} defaultValue={saved} options={options} aria-describedby={legacy ? noteId : undefined} />
      {legacy ? (
        // Inside the Field's label: a span, hidden from the label's name and still read as the select's description.
        <span id={noteId} className="foot-note country-note" aria-hidden="true">
          Choose a country to replace the old entry.
        </span>
      ) : null}
    </>
  );
}
