import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";

// Who a document says signs a block, by one of its lines: "ZZ Tan, Director", or only what they sign as.
export function blockWho({ person, role }: Pick<SignAnchor, "person" | "role">): string {
  return [person?.name ?? "", role].filter((part) => part !== "").join(", ") || "A signature block";
}
