import type { ReactNode } from "react";

export interface AuthCardProps {
  title: string;
  subtitle?: string;
  foot?: ReactNode;
  /** A page-width card on a desktop, for content that reads badly in a narrow column. */
  wide?: boolean;
  children?: ReactNode;
}

// The white card used by every sign-in, reset and public check page. Matches the prototype's authBox.
export function AuthCard({ title, subtitle, foot, wide = false, children }: AuthCardProps) {
  return (
    <>
      <div className={wide ? "auth-card wide" : "auth-card"}>
        <div className="brand">
          <span className="mk" aria-hidden="true">O</span>
          <b>Oakportal</b>
        </div>
        <h1>{title}</h1>
        {subtitle ? <p className="auth-sub">{subtitle}</p> : null}
        {children}
      </div>
      {foot ? <p className="auth-foot">{foot}</p> : null}
    </>
  );
}
