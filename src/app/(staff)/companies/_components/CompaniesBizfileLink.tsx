import { ButtonLink } from "@/components/ui";

// The one BizFile action in the Companies header. People who may add companies start from a BizFile (the upload page also
// offers the existing companies); everyone else uploads a BizFile for a company.
export function CompaniesBizfileLink({ canCreate }: { canCreate: boolean }) {
  return (
    <ButtonLink href={canCreate ? "/companies/bizfile?for=new" : "/companies/bizfile"} icon="upload">
      {canCreate ? "From BizFile" : "Upload BizFile"}
    </ButtonLink>
  );
}
