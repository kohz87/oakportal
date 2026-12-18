import { vi } from "vitest";
import type { FakeGraph } from "../fake-graph/create-fake-graph";
import { installFakeGraph } from "../fake-graph/install-fake-graph";
import { DOWNLOAD_HOST, fakeDriveGet } from "./fake-drive-get";
import { fakeDrivePost, UPLOAD_HOST } from "./fake-drive-post";
import type { FakeDrive } from "./fake-drive-types";
import { fakeUploadCancel } from "./fake-upload-cancel";
import { fakeUploadFragment } from "./fake-upload-fragment";
import { fakeUploadStatus } from "./fake-upload-status";
import { newFakeDrive } from "./new-fake-drive";

export interface InstalledDrive {
  fake: FakeGraph;
  drive: FakeDrive;
}

// A fake Graph with one working document library behind it, in place of fetch for this test. The site's default library answers
// /sites/{site}/drive, and the site's list of libraries /sites/{site}/drives (the one library). Downloads come from the download host without any token, as Graph's 302 does. Call expectAllScripted() in afterEach.
export function installFakeDrive(): InstalledDrive {
  const drive = newFakeDrive();
  const fake = installFakeGraph();
  const base = "/drives/" + drive.driveId + "/items/*";
  fake.on("GET", "/sites/:site/drive", { json: { id: drive.driveId } });
  fake.on("GET", base, (request) => fakeDriveGet(drive, request));
  fake.on("POST", base, (request) => fakeDrivePost(drive, request));
  // Files only ever arrive through an upload session, so there is no route for a simple PUT: a call to one is unscripted and fails the test.
  fake.on("PUT", UPLOAD_HOST + ":id", (request) => fakeUploadFragment(drive, request.path.slice(UPLOAD_HOST.length), request));
  fake.on("GET", UPLOAD_HOST + ":id", (request) => fakeUploadStatus(drive, request.path.slice(UPLOAD_HOST.length)));
  fake.on("DELETE", UPLOAD_HOST + ":id", (request) => fakeUploadCancel(drive, request.path.slice(UPLOAD_HOST.length)));
  fake.on("GET", "/sites/:site/drives", { json: { value: [{ id: drive.driveId }] } });
  // The names the folder path starts with: the site's and the library's.
  fake.on("GET", "/sites/:site", { json: { displayName: "ZZ Shared" } });
  fake.on("GET", "/drives/:drive", { json: { name: "Documents" } });
  // The download host is not Graph: it answers the file's bytes (the fake Graph's replies are text or JSON only).
  const graphFetch = fake.fetch;
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.startsWith(DOWNLOAD_HOST)) return graphFetch(input, init);
    fake.requests.push({ kind: "other", method: "GET", path: url, url, query: new URLSearchParams(), headers: Object.fromEntries(new Headers(init?.headers)), body: undefined, sentSecret: false, bytes: null });
    const item = drive.items.get(url.slice(DOWNLOAD_HOST.length));
    return item ? new Response(new Uint8Array(item.bytes), { status: 200, headers: { "Content-Length": String(item.bytes.byteLength) } }) : new Response(null, { status: 404 });
  });
  return { fake, drive };
}
