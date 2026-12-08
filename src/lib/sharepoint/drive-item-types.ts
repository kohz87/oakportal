// The parts of a Graph driveItem Oakportal reads (https://learn.microsoft.com/en-us/graph/api/resources/driveitem).
export interface DriveItem {
  id: string;
  name: string;
  webUrl: string;
  size?: number;
  folder?: { childCount?: number };
  file?: { mimeType?: string; hashes?: { quickXorHash?: string } };
  /** path is percent-encoded, like "/drives/{driveId}/root:/Clients/ZZ%20Test". */
  parentReference?: { driveId?: string; id?: string; path?: string };
  createdBy?: { application?: { id?: string } };
}
