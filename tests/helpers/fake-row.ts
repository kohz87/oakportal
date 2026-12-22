import type { FakeControl } from "./fake-control";

export interface FakeRow {
  attrs: Record<string, string>;
  controls: FakeControl[];
  line: { id: string; textContent: string | null; hidden: boolean };
  inHiddenGroup: boolean;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  closest(selector: string): unknown;
  querySelectorAll(selector: string): FakeControl[];
  querySelector(selector: string): unknown;
}

export function fakeRow(key: string, type: string, controls: FakeControl[], attrs: Record<string, string> = {}, options: { hiddenGroup?: boolean; error?: string; ownMessage?: boolean } = {}): FakeRow {
  const row: FakeRow = {
    attrs: { "data-pub-row": key, "data-pub-type": type, ...attrs },
    controls,
    line: { id: "pf-" + key + "-error", textContent: options.error ?? "", hidden: !options.error },
    inHiddenGroup: options.hiddenGroup ?? false,
    getAttribute: (name) => row.attrs[name] ?? null,
    setAttribute: (name, value) => void (row.attrs[name] = value),
    removeAttribute: (name) => void delete row.attrs[name],
    closest: (selector) => (selector === "[hidden]" && row.inHiddenGroup ? {} : selector === "[data-pub-row]" ? row : null),
    querySelectorAll: () => row.controls,
    querySelector: (selector) => (selector === "[data-pub-message]" ? row.line : selector === ".form-error" && options.ownMessage ? {} : null),
  };
  return row;
}
