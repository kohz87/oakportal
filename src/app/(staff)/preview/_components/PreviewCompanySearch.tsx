"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { ListRow, SearchBox } from "@/components/ui";
import { searchPaletteAction } from "@/app/(staff)/actions/search-palette-action";

const DEBOUNCE_MS = 300;

interface Found {
  id: string;
  name: string;
  detail: string;
}

// Finds the company to preview with the same search as the top bar palette (companies only), instead of a list capped at 100.
// Enter opens the first match (waiting for it when the answer has not come yet).
export function PreviewCompanySearch() {
  const router = useRouter();
  const previewHref = (company: Found) => "/preview?company=" + encodeURIComponent(company.id);
  const [found, setFound] = useState<Found[]>([]);
  const [searched, setSearched] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0);
  // The typed text the list on screen answers; Enter opens the first row only while it still matches what is typed.
  const answered = useRef("");

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function search(query: string, ticket: number): Promise<Found[] | null> {
    const items = await searchPaletteAction(query, "companies");
    if (ticket !== latest.current) return null;
    const next = items
      .filter((item) => item.id.startsWith("company-"))
      .map((item) => ({ id: item.id.slice("company-".length), name: item.label, detail: item.detail ?? "" }));
    answered.current = query;
    setFound(next);
    setSearched(true);
    return next;
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const query = event.target.value.trim();
    if (timer.current) clearTimeout(timer.current);
    const ticket = (latest.current += 1);
    answered.current = "";
    if (query.length < 2) {
      setFound([]);
      setSearched(false);
      return;
    }
    timer.current = setTimeout(() => void search(query, ticket), DEBOUNCE_MS);
  }

  async function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const query = event.currentTarget.value.trim();
    if (query.length < 2) return;
    if (timer.current) clearTimeout(timer.current);
    const list = answered.current === query ? found : await search(query, (latest.current += 1));
    const first = list?.[0];
    if (first) router.push(previewHref(first));
  }

  return (
    <div className="stack cl-pick">
      <SearchBox
        type="search"
        aria-label="Search for a company to preview"
        placeholder="Search companies by name, UEN, officer or address"
        autoComplete="off"
        onChange={onChange}
        onKeyDown={(event) => void onKeyDown(event)}
      />
      {found.length > 0 ? (
        <div className="list" role="list">
          {found.map((company) => (
            <ListRow key={company.id} href={previewHref(company)} title={company.name} subtitle={company.detail || undefined} boxed />
          ))}
        </div>
      ) : searched ? (
        <p className="foot-note">No company matches.</p>
      ) : null}
    </div>
  );
}
