import type { Prisma } from "@/generated/prisma/client";

export type AgreementStatusFilter = "draft" | "effective" | "terminated" | "cancelled-draft";

// The query condition for one choice of the agreements Status filter. Terminated and cancelled draft both have status CANCELLED;
// whether the agreement was ever activated tells them apart.
export function agreementStatusWhere(status: AgreementStatusFilter): Prisma.ServiceAgreementWhereInput {
  switch (status) {
    case "draft":
      return { status: "DRAFT" };
    case "effective":
      return { status: "EFFECTIVE" };
    case "terminated":
      return { status: "CANCELLED", activatedAt: { not: null } };
    case "cancelled-draft":
      return { status: "CANCELLED", activatedAt: null };
  }
}
