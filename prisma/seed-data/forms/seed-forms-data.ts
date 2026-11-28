// Made-up sample answers for the two demo forms. Names, companies and ID numbers are fictional.

export const NATIONALITIES = ["Singaporean", "Malaysian", "Indonesian", "Korean", "Australian", "Chinese"];

export const ONBOARDING_RESPONSES = [
  {
    company: "Kopi Lane Holdings Pte. Ltd.",
    name: "Joyce Lee",
    nric: "S1834521H",
    nationality: "Singaporean",
    email: "joyce.lee@example.com",
    address: "12 Kopi Lane Road, #02-01, Singapore 428812",
    pep: "No",
  },
  {
    company: "Harbourline Logistics Pte. Ltd.",
    name: "Kenneth Ang",
    nric: "S2290417E",
    nationality: "Malaysian",
    email: "kenneth.ang@example.com",
    address: "18 Boon Lay Way, #04-112, Singapore 609966",
    pep: "No",
  },
] as const;

export const DIRECTOR_RESPONSE = {
  uen: "201604421M",
  name: "Sarah Ong",
  nric: "S1579304Z",
  role: "Director",
} as const;

export const DIRECTOR_DRAFT = {
  uen: "201812345K",
  name: "Ahmad Rahman",
  email: "ahmad.rahman@example.com",
} as const;
