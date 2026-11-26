import { CERTIFICATE_ID_PATTERN } from "./certificate-id";

export function isCertificateId(value: string): boolean {
  return CERTIFICATE_ID_PATTERN.test(value);
}
