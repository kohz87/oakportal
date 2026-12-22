// The small shapes the "check every question at once" code reads, so it can be tested without a browser: a real element satisfies them.
export interface PubControl {
  id?: string;
  name: string;
  type: string;
  value: string;
  checked?: boolean;
  disabled?: boolean;
  files?: { length: number } | null;
  options?: { length: number };
  validity?: { valid: boolean; valueMissing: boolean };
  /** False for a control the browser never checks (read-only, switched off). */
  willValidate?: boolean;
  /** The nearest wrapper that matches (a choice a rule has hidden sits in a hidden wrapper). */
  closest?: (selector: string) => unknown;
  validationMessage?: string;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  focus?: () => void;
}

export interface PubMessage {
  id: string;
  textContent: string | null;
  hidden: boolean;
}

export interface PubRow {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  /** The nearest wrapper that matches (a question a rule has hidden sits in a hidden group). */
  closest(selector: string): unknown;
  querySelectorAll(selector: string): ArrayLike<PubControl>;
  querySelector(selector: string): unknown;
}

export interface PubForm {
  querySelectorAll(selector: string): ArrayLike<PubRow>;
}

/** The controls a person can use in a row, in page order. */
export const PUB_CONTROLS = "input, select, textarea, button.pub-sig-box";
