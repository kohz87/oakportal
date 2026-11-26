import type { CompanyFormDefaults } from "./company-types";

export interface CompanyFormCardProps {
  values: CompanyFormDefaults;
  errors: Record<string, string[]> | undefined;
  editing: boolean;
}
