import type { ReactNode } from "react";

export interface AuthCardProps {
  title: string;
  subtitle?: string;
  foot?: ReactNode;
  /** A page-width card on a desktop, for content that reads badly in a narrow column. */
  wide?: boolean;
  /** "form": the wider column of a public form (about 900px on a desktop, full width on a phone). */
  size?: "form";
  /** What sits above the title: left out = the Oakportal mark, a node = shown instead (a firm's logo), null = nothing. */
  brand?: ReactNode | null;
  children?: ReactNode;
}

// The white card used by every sign-in, reset and public check page. Matches the prototype's authBox.
export function AuthCard({ title, subtitle, foot, wide = false, size, brand, children }: AuthCardProps) {
  const className = ["auth-card", wide ? "wide" : "", size === "form" ? "form" : ""].filter(Boolean).join(" ");
  const mark =
    brand === undefined ? (
      <div className="brand">
        <span className="mk" aria-hidden="true">O</span>
        <b>Oakportal</b>
      </div>
    ) : brand === null ? null : (
      <div className="auth-brand">{brand}</div>
    );
  const text = (
    <>
      <h1>{title}</h1>
      {subtitle ? <p className="auth-sub">{subtitle}</p> : null}
    </>
  );
  return (
    <>
      <div className={className}>
        {/* A form's head is one row: the logo, and beside it the title and subtext. Every other card stacks them. */}
        {size === "form" ? (
          <div className={subtitle ? "auth-head has-sub" : "auth-head"}>
            {mark}
            <div className="auth-head-text">{text}</div>
          </div>
        ) : (
          <>
            {mark}
            {text}
          </>
        )}
        {children}
      </div>
      {foot ? <p className="auth-foot">{foot}</p> : null}
    </>
  );
}
