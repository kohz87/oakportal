"use client";

import Link from "next/link";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { SearchBox } from "@/components/ui";
import { searchPaletteAction } from "@/app/(staff)/actions/search-palette-action";

const DEBOUNCE_MS = 300;

interface Found {
  id: string;
  name: string;
}

// Finds the company to preview with the same search as the top bar palette (companies only), instead of a list capped at 100.
export function PreviewCompanySearch() {
  const [found, setFound] = useState<Found[]>([]);
  const [searched, setSearched] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const query = event.target.value.trim();
    if (timer.current) clearTimeout(timer.current);
    const ticket = (latest.current += 1);
    if (query.length < 2) {
      setFound([]);
      setSearched(false);
      return;
    }
    timer.current = setTimeout(async () => {
      const items = await searchPaletteAction(query);
      if (ticket !== latest.current) return;
      setFound(items.filter((item) => item.id.startsWith("company-")).map((item) => ({ id: item.id.slice("company-".length), name: item.label })));
      setSearched(true);
    }, DEBOUNCE_MS);
  }

  return (
    <div className="stack cl-pick">
      <SearchBox type="search" aria-label="Search for a company to preview" placeholder="Search companies by name, UEN, officer or address" autoComplete="off" onChange={onChange} />
      {found.length > 0 ? (
        <ul className="list">
          {found.map((company) => (
            <li key={company.id}>
              <Link href={"/preview?company=" + encodeURIComponent(company.id)}>{company.name}</Link>
            </li>
          ))}
        </ul>
      ) : searched ? (
        <p className="foot-note">No company matches.</p>
      ) : null}
    </div>
  );
}
