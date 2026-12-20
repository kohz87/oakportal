import type { KeyboardEvent } from "react";

// The FAQ search box sits inside the answers form, where Enter would send the form. In the box, Enter does nothing (the list filters as the person types).
export function keepEnterFromSubmitting(event: KeyboardEvent<HTMLInputElement>): void {
  if (event.key === "Enter") event.preventDefault();
}
