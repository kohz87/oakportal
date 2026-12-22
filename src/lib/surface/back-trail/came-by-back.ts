import { BACK_ARRIVAL_KEY } from "./write-back-arrival";

/** True when a Back button led to the page this memory key (from useTabKey) belongs to. */
export function cameByBack(key: string): boolean {
  try {
    const landing = window.sessionStorage.getItem(BACK_ARRIVAL_KEY);
    return landing !== null && key.startsWith(landing + ":");
  } catch {
    return false;
  }
}
