// The form a public post is for, as resolved from its public id.
export interface FormPostTarget {
  publicId: string;
  workspaceId: string;
  formId: string;
  /** The caller's address, for the allowances counted while the post is handled. */
  ip?: string;
}
