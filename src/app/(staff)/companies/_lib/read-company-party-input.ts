import { dollarsToCents } from "./dollars-to-cents";
import { blankToNull as orNull } from "./blank-to-null";
import { readPartyRows } from "./read-party-rows";

// Turns the officer, shareholder and charge rows of the add-company form into the service input. Blank optional
// fields become null; validation is left to the zod schemas so errors come back keyed by row.
export function readCompanyPartyInput(formData: FormData) {
  return {
    officers: readPartyRows(formData, "officers").map((row) => ({
      role: row.role,
      name: row.name,
      identificationType: orNull(row.identificationType),
      idNumber: orNull(row.idNumber),
      nationality: orNull(row.nationality),
      address: orNull(row.address),
      appointmentDate: orNull(row.appointmentDate),
    })),
    shareholders: readPartyRows(formData, "shareholders").map((row) => ({
      name: row.name,
      shareholderType: row.shareholderType,
      isNominee: row.isNominee === "on",
      identificationType: orNull(row.identificationType),
      idNumber: orNull(row.idNumber),
      nationality: orNull(row.nationality),
      address: orNull(row.address),
      shareClass: row.shareClass || undefined,
      numberOfShares: row.numberOfShares.replace(/,/g, ""),
      percentageHeld: orNull(row.percentageHeld),
      allotmentDate: orNull(row.allotmentDate),
    })),
    charges: readPartyRows(formData, "charges").map((row) => ({
      chargeHolderName: row.chargeHolderName,
      chargeNumber: orNull(row.chargeNumber),
      chargeType: orNull(row.chargeType),
      description: orNull(row.description),
      amountSecuredCents: row.amountSecured === "" ? null : dollarsToCents(row.amountSecured),
      currency: row.amountSecured === "" ? null : "SGD",
      registrationDate: orNull(row.registrationDate),
    })),
  };
}
