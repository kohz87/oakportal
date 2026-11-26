// A message as the rest of the app builds it. Addresses are plain strings.
export interface MailMessage {
  to: string[];
  cc?: string[];
  subject: string;
  text: string;
  html?: string;
}
