// Dynamic segments such as [id] are replaced with seeded dev ids. Override with CHECK_COMPANY_ID / CHECK_CONTACT_ID.
const COMPANY_ID = process.env.CHECK_COMPANY_ID || "cmwxt66b200153spfjds04cus";
const CONTACT_ID = process.env.CHECK_CONTACT_ID || "cmwxt66c5001i3spfp9pj27j0";

export function concretePath(path) {
  const id = path.startsWith("/contacts/") ? CONTACT_ID : path.startsWith("/companies/") ? COMPANY_ID : "sample";
  return path.replace(/\[[^\]]+\]/g, id);
}
