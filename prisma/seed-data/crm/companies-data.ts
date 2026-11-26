import type { CompanyStage, RiskRating } from "../../../src/generated/prisma/client";

export type OfficerSeed = [name: string, role: "Director" | "Secretary"];
export type HolderSeed = [name: string, shares: number, percent: string];

export type CompanySeed = {
  key: string;
  name: string;
  uen: string;
  fye: string;
  stage: CompanyStage;
  risk: RiskRating;
  owner: string;
  address: string;
  incorporated: string;
  ssic: { code: string; description: string };
  paidUp: number;
  officers: OfficerSeed[];
  holders: HolderSeed[];
  screening: string;
};

const SECRETARY: OfficerSeed = ["Oaktree Solutions", "Secretary"];

// Made-up companies from the approved mockup. Capital is in whole dollars (SGD).
export const COMPANY_SEEDS: CompanySeed[] = [
  { key: "hl", name: "Harbourline Logistics Pte. Ltd.", uen: "201604421M", fye: "30 Jun", stage: "ACTIVE", risk: "LOW", owner: "Arjun Nair", address: "18 Boon Lay Way, #04-112, Singapore 609966", incorporated: "12 Feb 2016", ssic: { code: "52291", description: "Freight forwarding" }, paidUp: 500000, officers: [["Lim Wei Jie", "Director"], ["Sarah Ong", "Director"], SECRETARY], holders: [["Lim Wei Jie", 300000, "60.00"], ["Sarah Ong", 200000, "40.00"]], screening: "Clear" },
  { key: "kl", name: "Kopi Lane Holdings Pte. Ltd.", uen: "201812345K", fye: "31 Mar", stage: "ACTIVE", risk: "MEDIUM", owner: "Mei Ling Tan", address: "12 Kopi Lane Road, #02-01, Singapore 428812", incorporated: "3 May 2018", ssic: { code: "56123", description: "Cafes and coffee houses" }, paidUp: 100000, officers: [["Ahmad Rahman", "Director"], ["Joyce Lee", "Director"], SECRETARY], holders: [["Ahmad Rahman", 50000, "50.00"], ["Joyce Lee", 50000, "50.00"]], screening: "Clear" },
  { key: "mb", name: "Meranti Bio Labs Pte. Ltd.", uen: "201733306W", fye: "31 Aug", stage: "ACTIVE", risk: "MEDIUM", owner: "Mei Ling Tan", address: "1 Science Park Road, #03-15, Singapore 117528", incorporated: "9 Oct 2017", ssic: { code: "72101", description: "Research in biotechnology" }, paidUp: 1200000, officers: [["Dr. Alan Seow", "Director"], SECRETARY], holders: [["Seow Holdings Pte. Ltd.", 1200000, "100.00"]], screening: "Possible match" },
  { key: "nc", name: "Northbridge Capital Advisors Pte. Ltd.", uen: "201921118E", fye: "31 Dec", stage: "ACTIVE", risk: "HIGH", owner: "Daniel Koh", address: "8 Marina View, #29-04, Singapore 018960", incorporated: "21 Jun 2019", ssic: { code: "66301", description: "Fund management" }, paidUp: 250000, officers: [["Elaine Ho", "Director"], SECRETARY], holders: [["Elaine Ho", 250000, "100.00"]], screening: "Clear" },
  { key: "lo", name: "Lumen Orchard Pte. Ltd.", uen: "201409876H", fye: "31 May", stage: "ACTIVE", risk: "LOW", owner: "Mei Ling Tan", address: "33 Orchard Turn, #11-06, Singapore 238801", incorporated: "7 Apr 2014", ssic: { code: "47734", description: "Retail of plants and flowers" }, paidUp: 50000, officers: [["Daniel Chua", "Director"], ["Grace Teo", "Director"]], holders: [["Daniel Chua", 25000, "50.00"], ["Grace Teo", 25000, "50.00"]], screening: "Clear" },
  { key: "pr", name: "Pasir Ridge Engineering Pte. Ltd.", uen: "202011987D", fye: "30 Sep", stage: "ONBOARDING", risk: "LOW", owner: "Daniel Koh", address: "50 Pasir Ris Industrial Drive, Singapore 518212", incorporated: "15 Jan 2020", ssic: { code: "71122", description: "General engineering" }, paidUp: 300000, officers: [["Kenneth Ang", "Director"], ["Siti Rahmah", "Director"]], holders: [["Kenneth Ang", 150000, "50.00"], ["Siti Rahmah", 150000, "50.00"]], screening: "Not run" },
  { key: "km", name: "Kestrel Marine Pte. Ltd.", uen: "202202271C", fye: "31 Dec", stage: "ONBOARDING", risk: "LOW", owner: "Mei Ling Tan", address: "2 Jurong Port Road, Singapore 619088", incorporated: "1 Mar 2022", ssic: { code: "33150", description: "Ship repair" }, paidUp: 200000, officers: [["Lim Wei Jie", "Director"], ["Farah Iskandar", "Director"]], holders: [["Lim Wei Jie", 200000, "100.00"]], screening: "Not run" },
  { key: "ss", name: "Saffron & Sage F&B Pte. Ltd.", uen: "201955512R", fye: "30 Jun", stage: "ACTIVE", risk: "LOW", owner: "Daniel Koh", address: "18 Boon Lay Way, #04-112, Singapore 609966", incorporated: "4 Jul 2019", ssic: { code: "56111", description: "Restaurants" }, paidUp: 80000, officers: [["Priya Raman", "Director"], ["Marcus Wong", "Director"]], holders: [["Priya Raman", 40000, "50.00"], ["Marcus Wong", 40000, "50.00"]], screening: "Clear" },
  { key: "fe", name: "Fernhill Education Pte. Ltd.", uen: "201622240B", fye: "31 Oct", stage: "ACTIVE", risk: "LOW", owner: "Mei Ling Tan", address: "70 Bukit Timah Road, #02-03, Singapore 229832", incorporated: "18 Aug 2016", ssic: { code: "85492", description: "Tuition centres" }, paidUp: 60000, officers: [["Alicia Tan", "Director"], ["Benjamin Yeo", "Director"]], holders: [["Alicia Tan", 30000, "50.00"], ["Grace Teo", 30000, "50.00"]], screening: "Clear" },
  { key: "cp", name: "Cedar Point Ventures Pte. Ltd.", uen: "201511132Z", fye: "31 Dec", stage: "DORMANT", risk: "LOW", owner: "Mei Ling Tan", address: "9 Raffles Place, #26-01, Singapore 048619", incorporated: "2 Feb 2015", ssic: { code: "64202", description: "Investment holding" }, paidUp: 10000, officers: [["Hui Min Goh", "Director"], ["Ravi Shankar", "Director"], ["Tom Lindqvist", "Director"]], holders: [["Hui Min Goh", 10000, "100.00"]], screening: "Clear" },
  { key: "hr", name: "Halcyon Robotics Pte. Ltd.", uen: "202305512N", fye: "31 Dec", stage: "PROSPECT", risk: "NOT_RATED", owner: "Arjun Nair", address: "71 Ayer Rajah Crescent, #05-10, Singapore 139951", incorporated: "6 Jun 2023", ssic: { code: "28299", description: "Robotics engineering" }, paidUp: 20000, officers: [["Nadia Rahim", "Director"]], holders: [["Nadia Rahim", 20000, "100.00"]], screening: "Not run" },
];

export function companyUenByKey(key: string): string {
  const seed = COMPANY_SEEDS.find((c) => c.key === key);
  if (!seed) throw new Error("Seed bug: unknown company key " + key);
  return seed.uen;
}
