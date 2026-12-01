"use client";

import { useEffect, useState } from "react";
import { readClientName } from "./read-client-name";

// The name of the client the open page is about, read from the element the page marks with data-client-name. It is read again
// whenever the page changes that mark (a rename, a new page), so the window never shows a stale name. Empty when there is none.
export function useScoreClientName(path: string, companyId: string | undefined): string {
  const [name, setName] = useState("");
  useEffect(() => {
    if (!companyId) {
      setName("");
      return;
    }
    const read = () => setName(readClientName(document));
    read();
    const watcher = new MutationObserver(read);
    watcher.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-client-name"] });
    return () => watcher.disconnect();
  }, [path, companyId]);
  return name;
}
