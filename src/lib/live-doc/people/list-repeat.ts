import { SECTION_REPEATS, type SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

// What a list of a live document repeats for ("repeat.contacts.zz_agents": contacts); null for a list an {{#each}} wrote out.
export function listRepeat(list: string): SectionRepeat | null {
  const [head, name] = list.split(".");
  return head === "repeat" ? (SECTION_REPEATS.find((one) => one === name) ?? null) : null;
}
