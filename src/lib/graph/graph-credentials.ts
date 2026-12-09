// The app registration the Graph client signs in with (client credentials). Site, library and mailbox settings are not part of it.
export interface GraphCredentials {
  tenantId: string;
  clientId: string;
  clientSecret: string;
}
