// A file to send with a mail, named as the recipient sees it. Only the reference travels with the message and into the outbox
// row; the bytes are read from storage when it is sent.
export interface MailAttachment {
  name: string;
  storedFileId: string;
}

// An attachment with its bytes, as a transport hands it over.
export interface LoadedMailAttachment {
  name: string;
  contentType: string;
  bytes: Uint8Array;
}

// A message as the rest of the app builds it. Addresses are plain strings.
export interface MailMessage {
  to: string[];
  cc?: string[];
  subject: string;
  text: string;
  html?: string;
  attachments?: MailAttachment[];
}
