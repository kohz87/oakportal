// One folder on the way to the one being looked at. The library's top folder has the ID "root". A crumb above the clients folder is plain:
// it is shown as text, not as a button, so browsing never reaches above the clients folder.
export interface FolderCrumb {
  id: string;
  name: string;
  plain?: boolean;
}
