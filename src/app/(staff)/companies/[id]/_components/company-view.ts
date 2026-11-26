import type { getCompany } from "@/server/companies/get-company";

// The plain company record the client page renders. BigInt and Decimal values arrive as strings.
export type CompanyView = Awaited<ReturnType<typeof getCompany>>;
