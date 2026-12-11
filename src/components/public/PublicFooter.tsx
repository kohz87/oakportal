export interface PublicFooterProps {
  /** The workspace's firm name; omitted or blank when the page does not know the workspace. */
  firmName?: string | null;
}

// The footer of client pages: the product name, then the firm that sent the page when the page knows it.
export function PublicFooter({ firmName }: PublicFooterProps) {
  const name = firmName?.trim() ?? "";
  return <p className="auth-foot">{"Oakportal" + (name ? " · " + name : "")}</p>;
}
