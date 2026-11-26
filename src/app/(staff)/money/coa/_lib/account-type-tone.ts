import type { AccountType } from "@/generated/prisma/client";
import type { PillTone } from "@/components/ui";

const TONES: Record<AccountType, PillTone> = {
  ASSET: "blue",
  LIABILITY: "red",
  EQUITY: "violet",
  REVENUE: "green",
  EXPENSE: "amber",
};

export function accountTypeTone(type: AccountType): PillTone {
  return TONES[type];
}
