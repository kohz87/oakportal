export interface PublicFormBrandProps {
  publicId: string;
  firmName: string;
}

// The workspace logo at the top of a public form. A plain image (the logo route answers 404 when there is none, so the
// page's own alt text only matters when it loads).
export function PublicFormBrand({ publicId, firmName }: PublicFormBrandProps) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="auth-logo" src={"/f/" + encodeURIComponent(publicId) + "/logo"} alt={firmName ? firmName + " logo" : "Logo"} />;
}
