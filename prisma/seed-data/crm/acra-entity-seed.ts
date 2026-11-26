// One made-up ACRA register mirror row. Field values follow the AcraEntity model.
export type AcraEntitySeed = {
  uen: string;
  entityName: string;
  entityStatus: string;
  entityType: string;
  companyTypeDescription: string | null;
  registrationIncorporateDate: string | null;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
  postalCode: string | null;
  address: string | null;
};
