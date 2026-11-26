export type IdType = "NRIC" | "FIN" | "PASSPORT" | "UEN";

export type ContactSeed = {
  name: string;
  corporate?: boolean;
  idType: IdType;
  idNumber: string; // made-up full number; the mockup shows only its masked last characters
  nationality: string;
  email: string;
  phone: string;
  companies: string[];
};

// Made-up people and corporates from the mockup. Natural key for upserts: workspaceId + email.
export const CONTACTS: ContactSeed[] = [
  { name: "Lim Wei Jie", idType: "NRIC", idNumber: "S1934421D", nationality: "Singaporean", email: "weijie.lim@harbourline.example", phone: "+65 6555 0110", companies: ["hl", "km"] },
  { name: "Sarah Ong", idType: "NRIC", idNumber: "S5027880A", nationality: "Singaporean", email: "sarah.ong@harbourline.example", phone: "+65 6555 0111", companies: ["hl"] },
  { name: "Ahmad Rahman", idType: "NRIC", idNumber: "S8316215G", nationality: "Singaporean", email: "ahmad@kopilane.example", phone: "+65 6555 0120", companies: ["kl"] },
  { name: "Joyce Lee", idType: "NRIC", idNumber: "T7712403C", nationality: "Singaporean", email: "joyce@kopilane.example", phone: "+65 6555 0121", companies: ["kl"] },
  { name: "Dr. Alan Seow", idType: "NRIC", idNumber: "S2045776J", nationality: "Singaporean", email: "alan@meranti.example", phone: "+65 6555 0130", companies: ["mb"] },
  { name: "Seow Holdings Pte. Ltd.", corporate: true, idType: "UEN", idNumber: "201000123K", nationality: "Singapore", email: "office@seowholdings.example", phone: "+65 6555 0131", companies: ["mb"] },
  { name: "Elaine Ho", idType: "PASSPORT", idNumber: "K3827109", nationality: "Malaysian", email: "elaine@northbridge.example", phone: "+65 6555 0140", companies: ["nc"] },
  { name: "Daniel Chua", idType: "NRIC", idNumber: "S6614102B", nationality: "Singaporean", email: "daniel@lumenorchard.example", phone: "+65 6555 0150", companies: ["lo"] },
  { name: "Grace Teo", idType: "NRIC", idNumber: "S3390559H", nationality: "Singaporean", email: "grace@lumenorchard.example", phone: "+65 6555 0151", companies: ["lo", "fe"] },
  { name: "Priya Raman", idType: "FIN", idNumber: "G2468318N", nationality: "Indian", email: "priya@saffronsage.example", phone: "+65 6555 0160", companies: ["ss"] },
  { name: "Marcus Wong", idType: "NRIC", idNumber: "S7175944E", nationality: "Singaporean", email: "marcus@saffronsage.example", phone: "+65 6555 0161", companies: ["ss"] },
  { name: "Kenneth Ang", idType: "NRIC", idNumber: "S4482630F", nationality: "Singaporean", email: "kenneth@pasirridge.example", phone: "+65 6555 0170", companies: ["pr"] },
];
