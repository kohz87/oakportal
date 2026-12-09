// A stateful stand-in for one SharePoint document library, behind the fake Graph (tests/helpers/fake-graph).
export interface FakeItem {
  id: string;
  name: string;
  parentId: string | null;
  isFolder: boolean;
  bytes: Uint8Array;
  /** The app that made the item (createdBy.application.id); "" leaves it out of the answer. */
  app: string;
}

export interface UploadSession {
  parentId: string;
  name: string;
  total: number;
  received: Uint8Array[];
  receivedBytes: number;
}

export interface FakeDrive {
  driveId: string;
  rootId: string;
  items: Map<string, FakeItem>;
  sessions: Map<string, UploadSession>;
  /** Names whose next upload is stored but its last fragment answered 504 (a lost answer). */
  loseReplyFor: Set<string>;
  addFolder(parentId: string, name: string): FakeItem;
  addFile(parentId: string, name: string, bytes: Uint8Array, app?: string): FakeItem;
  find(parentId: string, name: string): FakeItem | undefined;
  children(parentId: string): FakeItem[];
  pathOf(item: FakeItem): string;
  /** The folder at "A/B/C" from the root, or undefined. */
  folderAt(path: string): FakeItem | undefined;
}
