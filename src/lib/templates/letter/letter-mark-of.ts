import type { LetterRule } from "./letter-rule";

const MARK = /^<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="oak-letter" content="(now|kept)">/;

// The mark a printable page carries in its head (letter-meta.ts), or null: such a page is from before fonts could be chosen, or names none.
export function letterMarkOf(html: string): LetterRule | null {
  return (MARK.exec(html)?.[1] as LetterRule | undefined) ?? null;
}
