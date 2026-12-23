import { randomPublicCode } from "./random-public-code";

// Public id for the certificate check page, for example OAK-7F3K-29QD.
export function generateCertificateId(): string {
  return randomPublicCode("OAK");
}
