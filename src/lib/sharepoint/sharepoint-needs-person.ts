// A SharePoint problem that waiting never fixes (a file where a folder is needed, no free file name): a filing goes to a person at once, and a person
// working in the app is told in these plain words. The message holds no secret.
export class SharePointNeedsPerson extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SharePointNeedsPerson";
  }
}
