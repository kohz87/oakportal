import type { Prisma } from "@/generated/prisma/client";
import { convertValue } from "./convert-value";

// Return type of toPlain: BigInt and Decimal become strings, Date stays a Date.
export type PlainValue<T> = T extends bigint
  ? string
  : T extends Prisma.Decimal
    ? string
    : T extends Date
      ? T
      : T extends (infer U)[]
        ? PlainValue<U>[]
        : T extends object
          ? { [K in keyof T]: PlainValue<T[K]> }
          : T;

// Makes a row safe to return to callers: BigInt and Decimal become strings.
export function toPlain<T>(value: T): PlainValue<T> {
  return convertValue(value) as PlainValue<T>;
}
