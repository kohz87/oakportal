/** Made-up people and one corporate contact. k2 shares k1's NRIC after normalisation (on purpose). */
export interface ContactSeed {
  n: number;
  contactType: "INDIVIDUAL" | "CORPORATE";
  fullName: string;
  identificationType: string | null;
  identificationNumber: string | null;
  nationality: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  corporateUen: string | null;
  fullAddress: string;
  email: string;
  phone: string;
}

export const CONTACTS: ContactSeed[] = [
  { n: 1, contactType: "INDIVIDUAL", fullName: "Mei Ling Tan", identificationType: "NRIC", identificationNumber: "S8812345D", nationality: "Singaporean", dateOfBirth: "1988-04-12", gender: "FEMALE", corporateUen: null, fullAddress: "18 Marine Parade Central, #05-22, Singapore 440018", email: "mei.ling.tan@fixture.example", phone: "+65 8123 0001" },
  { n: 2, contactType: "INDIVIDUAL", fullName: "Daniel Ong Wei Jie", identificationType: "NRIC", identificationNumber: "S 8812345 D", nationality: "Singaporean", dateOfBirth: "1985-01-30", gender: "MALE", corporateUen: null, fullAddress: "7 Tampines Street 42, #10-01, Singapore 520007", email: "daniel.ong@fixture.example", phone: "+65 8123 0002" },
  { n: 3, contactType: "INDIVIDUAL", fullName: "Arjun Nair", identificationType: "FIN", identificationNumber: "G3456789K", nationality: "Indian", dateOfBirth: "1979-06-03", gender: "MALE", corporateUen: null, fullAddress: "41 Jurong West Street 81, #03-17, Singapore 640041", email: "arjun.nair@fixture.example", phone: "+65 8123 0003" },
  { n: 4, contactType: "INDIVIDUAL", fullName: "Siti Rahimah Yusof", identificationType: "NRIC", identificationNumber: "S9123456H", nationality: "Singaporean", dateOfBirth: "1979-09-09", gender: "FEMALE", corporateUen: null, fullAddress: "102 Bedok North Avenue 4, #08-45, Singapore 460102", email: "siti.yusof@fixture.example", phone: "+65 8123 0004" },
  { n: 5, contactType: "INDIVIDUAL", fullName: "Chen Wei Ling", identificationType: "PASSPORT", identificationNumber: "E1234567X", nationality: "Malaysian", dateOfBirth: "1992-11-21", gender: "FEMALE", corporateUen: null, fullAddress: "9 Bishan Street 13, #12-30, Singapore 570009", email: "chen.wl@fixture.example", phone: "+65 8123 0005" },
  { n: 6, contactType: "INDIVIDUAL", fullName: "Rajesh Kumar", identificationType: "NRIC", identificationNumber: "S7654321G", nationality: "Singaporean", dateOfBirth: "1976-02-14", gender: "MALE", corporateUen: null, fullAddress: "55 Toa Payoh Lorong 5, #06-11, Singapore 310055", email: "rajesh.kumar@fixture.example", phone: "+65 8123 0006" },
  { n: 7, contactType: "INDIVIDUAL", fullName: "Grace Koh Hui Min", identificationType: "NRIC", identificationNumber: "S9988776C", nationality: "Singaporean", dateOfBirth: "1990-07-07", gender: "FEMALE", corporateUen: null, fullAddress: "26 Punggol Field, #14-02, Singapore 821026", email: "grace.koh@fixture.example", phone: "+65 8123 0007" },
  { n: 8, contactType: "INDIVIDUAL", fullName: "Hafiz Ismail", identificationType: "FIN", identificationNumber: "G8765432N", nationality: "Malaysian", dateOfBirth: "1983-10-16", gender: "MALE", corporateUen: null, fullAddress: "3 Clementi Avenue 6, #02-88, Singapore 120003", email: "hafiz.ismail@fixture.example", phone: "+65 8123 0008" },
  { n: 9, contactType: "INDIVIDUAL", fullName: "Priya Devi Raman", identificationType: "PASSPORT", identificationNumber: "K7788990P", nationality: "Indian", dateOfBirth: "1988-03-25", gender: "FEMALE", corporateUen: null, fullAddress: "88 Woodlands Drive 50, #04-16, Singapore 730088", email: "priya.raman@fixture.example", phone: "+65 8123 0009" },
  { n: 10, contactType: "CORPORATE", fullName: "Marina Wave Holdings Pte. Ltd.", identificationType: "UEN", identificationNumber: "201700123Z", nationality: null, dateOfBirth: null, gender: null, corporateUen: "201700123Z", fullAddress: "1 Marina Boulevard, #20-01, Singapore 018989", email: "accounts@marina-wave.fixture.example", phone: "+65 6000 0010" },
];
