import type { ConnectorFieldProps } from "./connector-field-props";
import { AppRegistrationFields } from "./AppRegistrationFields";
import { CalendarFields } from "./CalendarFields";
import { SharedMailboxFields } from "./SharedMailboxFields";
import { SharePointSiteFields } from "./SharePointSiteFields";
import { SignInFields } from "./SignInFields";

// The Microsoft 365 connector: one app registration, then each feature on its own, all switched off until ticked.
export function Microsoft365Fields(props: ConnectorFieldProps) {
  return (
    <>
      <AppRegistrationFields {...props} />
      <SharePointSiteFields {...props} />
      <SharedMailboxFields {...props} />
      <CalendarFields {...props} />
      <SignInFields {...props} />
    </>
  );
}
