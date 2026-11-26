// Public certificate id printed on the certificate, for example OAK-7F3K-29QD. No look-alike characters (0, O, 1, I).
export const CERTIFICATE_ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CERTIFICATE_ID_PATTERN = /^OAK-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
export { newCertificateId } from "./new-certificate-id";
export { isCertificateId } from "./is-certificate-id";
