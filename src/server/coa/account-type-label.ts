import type { AccountType } from "@/generated/prisma/client";

export function accountTypeLabel(type: AccountType): string {
  return type.charAt(0) + type.slice(1).toLowerCase();
}
