"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type KeyboardEvent } from "react";
import { SearchBox } from "./SearchBox";
import { useUrlFilter } from "./use-url-filter";

export interface InlineSearchProps {
  param?: string;
  placeholder: string;
}

// Compact search for the .tools row. The value goes into the URL on Enter, so the page re-renders
// from the server with the same filter the link would give.
export function InlineSearch({ param = "q", placeholder }: InlineSearchProps) {
  const setFilter = useUrlFilter();
  const current = useSearchParams().get(param) ?? "";
  const [value, setValue] = useState(current);

  useEffect(() => {
    setValue(current);
  }, [current]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    setFilter(param, value, ["page"]);
  };

  return (
    <SearchBox
      type="search"
      name={param}
      enterKeyHint="search"
      placeholder={placeholder}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={onKeyDown}
    />
  );
}
