import { defaultStorage } from "./default-storage";

const hearers = new Set<() => void>();
const values = new Map<string, unknown>();

// How somebody likes to see things, by key: read once from this browser's storage, kept there, and told to whoever listens. Without storage it lasts as long as the page.
export const keptChoices = {
  hear: (hearer: () => void) => {
    hearers.add(hearer);
    return () => void hearers.delete(hearer);
  },
  read: (key: string): unknown => {
    if (values.has(key)) return values.get(key);
    let value: unknown = null;
    try {
      value = JSON.parse(defaultStorage()?.getItem(key) ?? "null");
    } catch {
      // What is there is no choice of ours.
    }
    values.set(key, value);
    return value;
  },
  keep: (key: string, value: string | number | boolean) => {
    values.set(key, value);
    try {
      defaultStorage()?.setItem(key, JSON.stringify(value));
    } catch {
      // The storage is full or closed.
    }
    for (const hearer of hearers) hearer();
  },
};
