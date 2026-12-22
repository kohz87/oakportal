import { usePathname } from "next/navigation";
import { useContext } from "react";
import { BackScopeContext } from "./back-scope-context";

/**
 * The key a page keeps a value under for this tab: the person and workspace, then the page's path (so one client's list
 * never takes another's place), then `name`. Undefined outside the staff shell, where nothing is remembered.
 */
export function useTabKey(name: string): string | undefined {
  const scope = useContext(BackScopeContext);
  const pathname = usePathname();
  return scope ? scope + ":" + pathname + ":" + name : undefined;
}
