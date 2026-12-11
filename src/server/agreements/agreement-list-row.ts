export type AgreementListRow = {
  id: string;
  status: "DRAFT" | "EFFECTIVE" | "CANCELLED";
  companyId: string;
  companyName: string;
  title: string;
  agreementDate: string;
  effectiveDate: string | null;
  termMonths: number;
  /** The day the term runs out (effective date plus the term), or null while the agreement is not effective. */
  renewalDate: string | null;
  itemCount: number;
  /** When it was activated (ISO), or null if it never was: a cancelled one reads Terminated or Cancelled draft. */
  activatedAt: string | null;
};
