import type { HomeItem } from "@/server/home/home-item";

// Splits "Company · Filing" into the company name and what it is about. An item with no company keeps its whole title.
export function splitHeroTitle(item: HomeItem): { name: string; detail: string } {
  const name = item.companyName;
  if (name && item.title.startsWith(name + " · ")) {
    return { name, detail: item.title.slice(name.length + 3) };
  }
  return { name: item.title, detail: "" };
}
