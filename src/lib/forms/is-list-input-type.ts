import { readInputType } from "./input-type";

// Whether a stored input type is one of the two imported list questions (shareholdings, positions). Oakportal fills these in as
// a plain long text box for now; an imported answer in the old row shape is still read on the staff side.
export function isListInputType(inputType: unknown): boolean {
  const input = readInputType(inputType);
  return input === "shareholding_list" || input === "position_list";
}
