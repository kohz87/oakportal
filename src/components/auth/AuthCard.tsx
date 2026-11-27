import type { ReactNode } from "react";

export interface AuthCardProps {
  title: string;
  subtitle?: string;
  foot?: ReactNode;
  children?: ReactNode;
}

// The white card used by every sign-in, reset and public check page. Matches the prototype's authBox.
export function AuthCard({ title, subtitle, foot, children }: AuthCardProps) {
  return (
    <>
      <div className="auth-card">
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
