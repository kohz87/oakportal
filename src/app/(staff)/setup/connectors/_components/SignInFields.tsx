import type { ConnectorFieldProps } from "./connector-field-props";
import { SwitchField } from "./SwitchField";

// Staff sign-in with a Microsoft 365 account.
export function SignInFields({ values }: ConnectorFieldProps) {
  return (
    <fieldset className="fs">
      <legend>Sign-in</legend>
      <SwitchField name="signInEnabled" label="Let staff sign in with Microsoft 365" checked={values.signInEnabled === true} />
      <p className="foot-note">Needs the staff site to be served over HTTPS. Password sign-in stays available.</p>
    </fieldset>
  );
}
