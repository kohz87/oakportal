import Link from "next/link";
import { servicesHref } from "../_lib/services-href";
import type { ServicesSearch } from "../_lib/services-search";

// "All families" and one chip per service family; each is a link that keeps the status and the search.
export function ServicesFamilyChips({ search, families }: { search: ServicesSearch; families: readonly string[] }) {
  const items: { value: string | undefined; label: string }[] = [{ value: undefined, label: "All families" }, ...families.map((name) => ({ value: name, label: name }))];
  return (
    <div className="chips" role="group" aria-label="Service family">
      {items.map((item) => {
        const on = search.family === item.value;
        return (
          <Link key={item.label} href={servicesHref(search, { family: item.value, service: undefined })} className={on ? "chip on" : "chip"} aria-current={on ? "true" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
