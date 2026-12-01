"use client";

import { SearchField } from "./SearchField";
import { useLiveSearch } from "./use-live-search";

export interface InlineSearchProps {
  param?: string;
  placeholder: string;
  /** The longest search the page accepts, so the box stops there instead of the page rejecting a longer text. */
  maxLength?: number;
}

// The search box above a list. The text goes into the address as you type (after a short pause), the clear button resets
// the list, and while results catch up it shows a spinner, tells screen readers, and the list, tabs and pager cannot be used.
// Other filters are kept.
export function InlineSearch({ param = "q", placeholder, maxLength }: InlineSearchProps) {
  const { value, stale, announcement, change, submit, fieldRef } = useLiveSearch(param);
  return (
    <SearchField name={param} placeholder={placeholder} value={value} onChange={change} onSubmit={submit} busy={stale} announcement={announcement} maxLength={maxLength} fieldRef={fieldRef} />
  );
}
