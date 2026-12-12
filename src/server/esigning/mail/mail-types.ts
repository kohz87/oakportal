// The text and HTML of one e-signing mail, and the people it names.
export interface EsignMail {
  subject: string;
  text: string;
  html: string;
}

// Who sent the envelope. Each part is null when it is not known: the person can no longer be found, or the firm has no name.
export interface MailSender {
  senderName: string | null;
  firmName: string | null;
}

// What every link mail (invitation, your turn, reminders) needs.
export interface LinkMailInput {
  title: string;
  recipientName: string;
  link: string;
  expiresAt: Date | null;
  sender: MailSender;
}
