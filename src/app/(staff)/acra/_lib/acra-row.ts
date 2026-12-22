// One ACRA record as the records page and its CSV show it: every cell is text already, in the table's column order.
export interface AcraRow {
  uen: string;
  entityName: string;
  entityType: string;
  companyTypeDescription: string;
  /** ACRA's own words, such as "Live Company"; the table shows a Live or Archived pill. */
  entityStatus: string;
  registrationIncorporateDate: string;
  accountDueDate: string;
  annualReturnDate: string;
  /** The financial year end worked back from the accounts due date, such as "31 Dec"; blank when it cannot be worked out. */
  fye: string;
  primarySsicCode: string;
  secondarySsicCode: string;
  address: string;
  postalCode: string;
  block: string;
  streetName: string;
  levelNo: string;
  unitNo: string;
  buildingName: string;
  noOfOfficers: string;
  formerEntityName1: string;
  uenOfAuditFirm1: string;
  dataAsOf: string;
  /** The row click: the client's page, or the Add as prospect dialog. Blank in a CSV. */
  href: string;
}
