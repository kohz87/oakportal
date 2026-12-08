import type { ConnectorFieldProps } from "./connector-field-props";
import { RedirectUriCopy } from "./RedirectUriCopy";
import { SwitchField } from "./SwitchField";

// Staff sign-in with a Microsoft 365 account.
export function SignInFields({ values, redirectUri }: ConnectorFieldProps) {
  return (
    <fieldset className="fs">
      <legend>Sign-in</legend>
      <SwitchField name="signInEnabled" label="Let staff sign in with Microsoft 365" checked={values.signInEnabled === true} />
      <p className="foot-note">Needs the staff site to be served over HTTPS (Microsoft refuses other http return addresses, except localhost) and the redirect URI below registered in the app. Password sign-in stays available.</p>
      <RedirectUriCopy uri={redirectUri} />
    </fieldset>
  );
}
