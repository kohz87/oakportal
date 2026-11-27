"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, useEffect, useRef } from "react";
import { SearchBox } from "@/components/ui";
import { contactListHref } from "./contact-list-href";

const DEBOUNCE_MS = 300;

export interface ContactSearchProps {
  search: string;
  contactType?: string;
}

// Search as you type (mockup filterBox): writes ?q= into the URL after a short pause and keeps the type filter.
export function ContactSearch({ search, contactType }: ContactSearchProps) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const q = event.target.value.trim();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => router.replace(contactListHref({ search: q, type: contactType }), { scroll: false }), DEBOUNCE_MS);
  }
  return (
    <SearchBox type="search" name="q" placeholder="Search name, email, ID number" defaultValue={search} autoComplete="off" onChange={onChange} />
  );
}
