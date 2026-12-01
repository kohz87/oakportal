// The tags of the layout pieces a Word letter's fee and company slots may hold. The renderer copies them for each company, service and
// charge and fills them; they never survive in the finished document.
export const AGREEMENT_PROTOTYPE_TAGS = {
  feeCompany: "agreement.feeTable.company",
  feeCompanyName: "agreement.feeTable.companyName",
  feeSowRow: "agreement.feeTable.sowRow",
  feeSowName: "agreement.feeTable.sowName",
  feeSowAmount: "agreement.feeTable.sowAmount",
  feeChargeRow: "agreement.feeTable.chargeRow",
  feeChargeDescription: "agreement.feeTable.chargeDescription",
  feeChargeAmount: "agreement.feeTable.chargeAmount",
  entityName: "agreement.entityAppendix.name",
  entityUen: "agreement.entityAppendix.uen",
} as const;

// The three slots of an engagement letter, and the older spelling with a leading "@".
export const AGREEMENT_SLOT_TAGS = {
  serviceSections: ["agreement.serviceSections", "@agreement.serviceSections"],
  feeTable: ["agreement.feeTable", "@agreement.feeTable"],
  entityAppendix: ["agreement.entityAppendix", "@agreement.entityAppendix"],
} as const;
