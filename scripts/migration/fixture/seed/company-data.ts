/** Eight made-up companies. Kopi Lane and Harbourline are the main sample clients. */
export interface CompanySeed {
  n: number;
  name: string;
  uen: string;
  entityType: string;
  status: string;
  statusDate: string | null;
  incorporationDate: string;
  fyeDay: number;
  fyeMonth: number;
  paidUp: string;
  ssic: string;
  ssicDescription: string;
  address: { block: string; street: string; postal: string; full: string };
}

export const COMPANIES: CompanySeed[] = [
  { n: 1, name: "Kopi Lane Holdings Pte. Ltd.", uen: "201912345K", entityType: "PRIVATE_LIMITED", status: "LIVE", statusDate: null, incorporationDate: "2019-03-14", fyeDay: 31, fyeMonth: 12, paidUp: "100000.00", ssic: "64201", ssicDescription: "Activities of investment holding companies", address: { block: "10", street: "Kopi Lane", postal: "169210", full: "10 Kopi Lane, #03-12, Singapore 169210" } },
  { n: 2, name: "Harbourline Logistics Pte. Ltd.", uen: "201804567M", entityType: "PRIVATE_LIMITED", status: "LIVE", statusDate: null, incorporationDate: "2018-07-02", fyeDay: 30, fyeMonth: 6, paidUp: "250000.00", ssic: "49410", ssicDescription: "Freight transport by road", address: { block: "21", street: "Tuas Avenue 3", postal: "639412", full: "21 Tuas Avenue 3, Singapore 639412" } },
  { n: 3, name: "Tanjong Reef Trading Pte. Ltd.", uen: "202011111R", entityType: "PRIVATE_LIMITED", status: "LIVE", statusDate: null, incorporationDate: "2020-09-01", fyeDay: 31, fyeMonth: 12, paidUp: "50000.00", ssic: "46900", ssicDescription: "Non-specialised wholesale trade", address: { block: "5", street: "Keppel Road", postal: "089065", full: "5 Keppel Road, #02-08, Singapore 089065" } },
  { n: 4, name: "Bukit Verdant Pte. Ltd.", uen: "201507788D", entityType: "PRIVATE_LIMITED", status: "LIVE", statusDate: null, incorporationDate: "2015-05-20", fyeDay: 31, fyeMonth: 3, paidUp: "10000.00", ssic: "70209", ssicDescription: "Management consultancy activities", address: { block: "62", street: "Bukit Batok Street 23", postal: "659559", full: "62 Bukit Batok Street 23, #09-41, Singapore 659559" } },
  { n: 5, name: "Marina Wave Ventures Pte. Ltd.", uen: "202216654F", entityType: "PRIVATE_LIMITED", status: "LIVE", statusDate: null, incorporationDate: "2022-02-08", fyeDay: 31, fyeMonth: 12, paidUp: "20000.00", ssic: "64301", ssicDescription: "Venture capital activities", address: { block: "1", street: "Marina Boulevard", postal: "018989", full: "1 Marina Boulevard, #20-02, Singapore 018989" } },
  { n: 6, name: "Orchard Loom Studio Pte. Ltd.", uen: "201633221W", entityType: "PRIVATE_LIMITED", status: "LIVE", statusDate: null, incorporationDate: "2016-11-11", fyeDay: 30, fyeMonth: 9, paidUp: "15000.00", ssic: "13920", ssicDescription: "Manufacture of made-up textile articles", address: { block: "268", street: "Orchard Road", postal: "238856", full: "268 Orchard Road, #04-05, Singapore 238856" } },
  { n: 7, name: "Sungei Birch Foods Pte. Ltd.", uen: "201909090J", entityType: "PRIVATE_LIMITED", status: "LIVE", statusDate: null, incorporationDate: "2019-08-19", fyeDay: 31, fyeMonth: 12, paidUp: "80000.00", ssic: "10790", ssicDescription: "Manufacture of other food products", address: { block: "33", street: "Sungei Kadut Avenue", postal: "729673", full: "33 Sungei Kadut Avenue, Singapore 729673" } },
  { n: 8, name: "Pinecrest Dental Lab Pte. Ltd.", uen: "201120202E", entityType: "PRIVATE_LIMITED", status: "STRUCK_OFF", statusDate: "2025-08-01", incorporationDate: "2011-04-04", fyeDay: 31, fyeMonth: 12, paidUp: "30000.00", ssic: "32500", ssicDescription: "Manufacture of medical and dental instruments", address: { block: "12", street: "Pinecrest Drive", postal: "589254", full: "12 Pinecrest Drive, #01-07, Singapore 589254" } },
];
