// Sample data from the prototype. Only this ID returns a result until real lookups arrive with e-signing.
export type SampleCertificate = {
  id: string;
  document: string;
  completed: string;
  signers: string[];
  fingerprint: string;
};

const SAMPLE: SampleCertificate = {
  id: "OAK-7F3K-29QD",
  document: "Change in officers - Meranti Bio Labs",
  completed: "25 Nov 2026, 11:02 SGT",
  signers: [
    "Dr. Alan Seow (Director) · 25 Nov 2026, 10:58",
    "Oaktree Solutions (Secretary) · 25 Nov 2026, 11:02",
  ],
  fingerprint: "SHA-256 4f9a 21c7 8be0 3d55 91a2 7c6e",
};

export function findSampleCertificate(id: string): SampleCertificate | null {
  return id === SAMPLE.id ? SAMPLE : null;
}
