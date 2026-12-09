// A filing that cannot go on without a person (the copy changed, SharePoint is switched off, a name is taken for good). The message is plain
// words for the status list and holds no secret.
export class FilingNeedsReview extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FilingNeedsReview";
  }
}
