import { REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import { listRepeat } from "./list-repeat";

// A listed person's value by the name a template gives it: "director.address", "officer.idNumber", "item.shares". The way back from
// personFieldName.
export function personFieldKey(list: string, name: string): string {
  if (name.startsWith("item.")) return name;
  const repeat = listRepeat(list);
  return (repeat ? REPEAT_ITEM_NAMES[repeat][0] : (REPEAT_BLOCKS.find((block) => block.list === list)?.alias ?? list)) + "." + name;
}
