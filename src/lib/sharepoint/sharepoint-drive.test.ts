import { afterEach, describe, expect, it, vi } from "vitest";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { DOWNLOAD_HOST } from "../../../tests/helpers/fake-drive/fake-drive-get";
import { FAKE_APP_ID } from "../../../tests/helpers/fake-drive/fake-app-id";
import { UPLOAD_HOST } from "../../../tests/helpers/fake-drive/fake-drive-post";
import { fakeUploadFragment } from "../../../tests/helpers/fake-drive/fake-upload-fragment";
import { installFakeDrive } from "../../../tests/helpers/fake-drive/install-fake-drive";
import type { DriveAccess } from "./drive-access";
import { createChildFolder } from "./create-child-folder";
import { downloadDriveItem } from "./download-drive-item";
import { ensureFolderPath } from "./ensure-folder-path";
import { findChildItem } from "./find-child-item";
import { isInsideRoot } from "../../server/sharepoint/picker/is-inside-root";
import { itemPathOf } from "../../server/sharepoint/picker/item-path-of";
import { getDriveItem } from "./get-drive-item";
import { uploadNewFile } from "./upload-new-file";
import { uploadFileInSession } from "./upload-file-in-session";
import { quickXorHash } from "./quick-xor-hash";
import { putUploadFragment } from "../graph/put-upload-fragment";

afterEach(() => expectAllScripted());

const access: DriveAccess = { token: "fake-token-1", driveId: "drive-1", timing: { sleep: async () => undefined } };
const bytes = (size: number, fill = 7) => new Uint8Array(size).fill(fill);

describe("folders", () => {
  it("makes a missing path once and finds it again, whatever the name holds", async () => {
    const { drive, fake } = installFakeDrive();
    const names = ["Clients", "Smith & Sons #1 (O'Brien) Pte. Ltd", "Signed documents", "2026"];
    const first = await ensureFolderPath(access, "root", names);
    const again = await ensureFolderPath(access, "root", names);
    expect(again.id).toBe(first.id);
    expect(drive.folderAt(names.join("/"))?.id).toBe(first.id);
    expect(fake.calls("POST", "/drives/drive-1/items/*")).toHaveLength(4);
  });

  it("uses a folder that is already there when the create answers a name clash", async () => {
    const { drive } = installFakeDrive();
    const made = drive.addFolder(drive.rootId, "Clients");
    expect((await createChildFolder(access, "root", "Clients")).id).toBe(made.id);
  });

  it("refuses a file where a folder is needed, and never replaces it", async () => {
    const { drive } = installFakeDrive();
    drive.addFile(drive.rootId, "Clients", bytes(3));
    await expect(ensureFolderPath(access, "root", ["Clients"])).rejects.toThrow(/file named/);
  });
});

const FRAGMENTS = "https://upload.firm.sharepoint.example/session/:id";
const sessionOf = (path: string) => path.slice(UPLOAD_HOST.length);
const patterned = (size: number) => new Uint8Array(size).map((_, i) => i % 251);
const sameAs = (expected: Uint8Array) => (item: { size?: number; file?: { hashes?: { quickXorHash?: string } } }) => item.size === expected.byteLength && item.file?.hashes?.quickXorHash === quickXorHash(expected);

describe("uploads never replace", () => {
  it("sends even a small file through an upload session with conflictBehavior=fail, and answers a name clash with null", async () => {
    const { drive, fake } = installFakeDrive();
    const first = await uploadFileInSession(access, "root", "Deed (signed).pdf", bytes(100, 1));
    expect(first?.name).toBe("Deed (signed).pdf");
    expect(fake.calls("PUT", "/drives/drive-1/items/*")).toHaveLength(0);
    expect((fake.calls("POST", "/drives/drive-1/items/*")[0]!.body as { item: Record<string, string> }).item["@microsoft.graph.conflictBehavior"]).toBe("fail");
    expect(await uploadFileInSession(access, "root", "Deed (signed).pdf", bytes(100, 2))).toBeNull();
    expect(drive.find(drive.rootId, "Deed (signed).pdf")?.bytes[0]).toBe(1);
    // The refused session is cancelled, so no half-written file stays behind.
    expect(fake.calls("DELETE", FRAGMENTS)).toHaveLength(1);
    expect(drive.sessions.size).toBe(0);
  });

  it("sends a large file in fragments of 320 KiB multiples in order: the token to start it, none on the fragments", async () => {
    const { drive, fake } = installFakeDrive();
    const big = patterned(10 * 1024 * 1024 + 5);
    const item = await uploadFileInSession(access, "root", "Big.pdf", big);
    expect(item?.name).toBe("Big.pdf");
    expect(Buffer.from(drive.find(drive.rootId, "Big.pdf")!.bytes).equals(Buffer.from(big))).toBe(true);
    const start = fake.calls("POST", "/drives/drive-1/items/*")[0]!;
    expect(start.headers.authorization).toBe("Bearer fake-token-1");
    const fragments = fake.calls("PUT", FRAGMENTS);
    expect(fragments).toHaveLength(3);
    for (const fragment of fragments) expect(fragment.headers.authorization).toBeUndefined();
    expect(fragments.map((fragment) => fragment.headers["content-range"])).toEqual([
      "bytes 0-5242879/10485765",
      "bytes 5242880-10485759/10485765",
      "bytes 10485760-10485764/10485765",
    ]);
  });

  it("answers null for a file whose name is taken: the clash shows at the last fragment, and nothing is replaced", async () => {
    const { drive, fake } = installFakeDrive();
    drive.addFile(drive.rootId, "Big.pdf", bytes(5));
    expect(await uploadFileInSession(access, "root", "Big.pdf", bytes(6 * 1024 * 1024))).toBeNull();
    expect(fake.calls("PUT", FRAGMENTS)).toHaveLength(2);
    expect(drive.find(drive.rootId, "Big.pdf")?.bytes.byteLength).toBe(5);
    expect(fake.calls("DELETE", FRAGMENTS)).toHaveLength(1);
  });
});

describe("a large upload survives trouble on the way", () => {
  it("calls onProgress before every fragment, and stops the upload and cancels the session when it throws", async () => {
    const { drive, fake } = installFakeDrive();
    let calls = 0;
    await uploadFileInSession(access, "root", "Big.pdf", patterned(11 * 1024 * 1024), async () => void calls++);
    expect(calls).toBe(3);
    await expect(
      uploadFileInSession(access, "root", "Other.pdf", patterned(11 * 1024 * 1024), async () => {
        if (++calls > 4) throw new Error("lease lost");
      }),
    ).rejects.toThrow("lease lost");
    expect(fake.calls("DELETE", FRAGMENTS)).toHaveLength(1);
    expect(drive.find(drive.rootId, "Other.pdf")).toBeUndefined();
  });

  it("goes on from where the session stands after a fragment's answer was lost (the repeat gets 416)", async () => {
    const { drive, fake } = installFakeDrive();
    const big = patterned(12 * 1024 * 1024);
    let calls = 0;
    fake.on("PUT", FRAGMENTS, (request) => {
      const reply = fakeUploadFragment(drive, sessionOf(request.path), request);
      return ++calls === 2 && reply.status === 202 ? { status: 504 } : reply;
    });
    const item = await uploadFileInSession(access, "root", "Big.pdf", big);
    expect(item?.name).toBe("Big.pdf");
    expect(Buffer.from(drive.find(drive.rootId, "Big.pdf")!.bytes).equals(Buffer.from(big))).toBe(true);
    expect(fake.calls("POST", "/drives/drive-1/items/*")).toHaveLength(1);
    expect(fake.calls("GET", FRAGMENTS)).toHaveLength(1);
    expect(fake.calls("DELETE", FRAGMENTS)).toHaveLength(0);
  });

  it("asks the session where it stands after a lost connection, and sends on from there", async () => {
    const { drive, fake } = installFakeDrive();
    const big = patterned(7 * 1024 * 1024);
    let calls = 0;
    fake.on("PUT", FRAGMENTS, (request) => (++calls === 1 ? { networkError: true } : fakeUploadFragment(drive, sessionOf(request.path), request)));
    await uploadFileInSession(access, "root", "Big.pdf", big);
    expect(Buffer.from(drive.find(drive.rootId, "Big.pdf")!.bytes).equals(Buffer.from(big))).toBe(true);
    expect(fake.calls("GET", FRAGMENTS)).toHaveLength(1);
  });

  it("starts the whole upload over, once, when the session has vanished (404)", async () => {
    const { drive, fake } = installFakeDrive();
    const big = patterned(7 * 1024 * 1024);
    let calls = 0;
    fake.on("PUT", FRAGMENTS, (request) => {
      if (++calls === 2) drive.sessions.delete(sessionOf(request.path));
      return fakeUploadFragment(drive, sessionOf(request.path), request);
    });
    await uploadFileInSession(access, "root", "Big.pdf", big);
    expect(Buffer.from(drive.find(drive.rootId, "Big.pdf")!.bytes).equals(Buffer.from(big))).toBe(true);
    expect(fake.calls("POST", "/drives/drive-1/items/*")).toHaveLength(2);
  });

  it("cancels the session and fails when the fragments keep failing, leaving no file", async () => {
    const { drive, fake } = installFakeDrive();
    fake.on("PUT", FRAGMENTS, { status: 500 });
    await expect(uploadFileInSession(access, "root", "Big.pdf", bytes(6 * 1024 * 1024))).rejects.toMatchObject({ status: 500 });
    expect(fake.calls("DELETE", FRAGMENTS)).toHaveLength(1);
    expect(drive.sessions.size).toBe(0);
    expect(drive.find(drive.rootId, "Big.pdf")).toBeUndefined();
  });

  it("is refused, as by Graph, for a middle fragment that is not a multiple of 320 KiB and for one out of order", async () => {
    const { drive } = installFakeDrive();
    const session = { parentId: drive.rootId, name: "X.pdf", total: 0, received: [], receivedBytes: 0 };
    drive.sessions.set("manual", session);
    await expect(putUploadFragment(UPLOAD_HOST + "manual", { bytes: bytes(1000), start: 0, total: 5000 })).rejects.toMatchObject({ status: 400 });
    await expect(putUploadFragment(UPLOAD_HOST + "manual", { bytes: bytes(320 * 1024), start: 320 * 1024, total: 2 * 320 * 1024 })).rejects.toMatchObject({ status: 416 });
  });
});

describe("uploadNewFile", () => {
  it("gives a clashing name a suffix and leaves the old file as it was", async () => {
    const { drive } = installFakeDrive();
    drive.addFile(drive.rootId, "Deed (signed).pdf", bytes(10, 1));
    drive.addFile(drive.rootId, "Deed (signed) (2).pdf", bytes(10, 1));
    const done = await uploadNewFile(access, { parentId: "root", fileName: "Deed (signed).pdf", bytes: bytes(20, 2) });
    expect(done.name).toBe("Deed (signed) (3).pdf");
    expect(drive.find(drive.rootId, "Deed (signed).pdf")?.bytes.byteLength).toBe(10);
  });

  it("uses an upload session at every size, and never a simple PUT", async () => {
    const { fake } = installFakeDrive();
    await uploadNewFile(access, { parentId: "root", fileName: "Small.pdf", bytes: bytes(10) });
    await uploadNewFile(access, { parentId: "root", fileName: "Large.pdf", bytes: bytes(4 * 1024 * 1024 + 1) });
    expect(fake.calls("POST", "/drives/drive-1/items/*").filter((request) => request.path.endsWith("/createUploadSession"))).toHaveLength(2);
    expect(fake.calls("PUT", "/drives/drive-1/items/*")).toHaveLength(0);
  });

  it("looks at a name before using it, so a taken name costs no upload", async () => {
    const { drive, fake } = installFakeDrive();
    drive.addFile(drive.rootId, "A.pdf", bytes(5, 1));
    const done = await uploadNewFile(access, { parentId: "root", fileName: "A.pdf", bytes: bytes(5, 2) });
    expect(done.name).toBe("A (2).pdf");
    expect(fake.calls("POST", "/drives/drive-1/items/*").filter((request) => request.path.endsWith("/createUploadSession"))).toHaveLength(1);
  });

  it("skips a name another filing holds (reserveName says no)", async () => {
    installFakeDrive();
    const tried: string[] = [];
    const done = await uploadNewFile(access, { parentId: "root", fileName: "A.pdf", bytes: bytes(5), reserveName: async (name) => { tried.push(name); return name !== "A.pdf"; } });
    expect(tried).toEqual(["A.pdf", "A (2).pdf"]);
    expect(done.name).toBe("A (2).pdf");
  });

  it("takes its own earlier upload as done instead of filing a second copy", async () => {
    const { drive } = installFakeDrive();
    const earlier = drive.addFile(drive.rootId, "A.pdf", bytes(5), FAKE_APP_ID);
    const done = await uploadNewFile(access, {
      parentId: "root",
      fileName: "A.pdf",
      bytes: bytes(5),
      earlierName: "A.pdf",
      isOwnEarlierUpload: (item, name) => name === "A.pdf" && sameAs(bytes(5))(item) && item.createdBy?.application?.id === FAKE_APP_ID,
    });
    expect(done.item.id).toBe(earlier.id);
    expect(drive.children(drive.rootId)).toHaveLength(1);
  });

  it("does not take someone else's file of the same name and size as its own: another app, or the same app with other bytes", async () => {
    const { drive } = installFakeDrive();
    drive.addFile(drive.rootId, "A.pdf", bytes(5, 1), "another-app");
    drive.addFile(drive.rootId, "A (2).pdf", bytes(5, 3), FAKE_APP_ID);
    const done = await uploadNewFile(access, {
      parentId: "root",
      fileName: "A.pdf",
      bytes: bytes(5, 1),
      isOwnEarlierUpload: (item) => item.createdBy?.application?.id === FAKE_APP_ID && sameAs(bytes(5, 1))(item),
    });
    expect(done.name).toBe("A (3).pdf");
  });

  it("survives a lost answer: the write happened, the repeat finds the session gone and then gets 409, and the file is taken as its own", async () => {
    const { drive } = installFakeDrive();
    drive.loseReplyFor.add("A.pdf");
    const done = await uploadNewFile(access, {
      parentId: "root",
      fileName: "A.pdf",
      bytes: bytes(5),
      isOwnEarlierUpload: (item) => item.createdBy?.application?.id === FAKE_APP_ID && sameAs(bytes(5))(item),
    });
    expect(done.name).toBe("A.pdf");
    expect(drive.children(drive.rootId)).toHaveLength(1);
  });
});

describe("downloadDriveItem", () => {
  it("follows Graph's 302 to the download address without a token", async () => {
    const { drive, fake } = installFakeDrive();
    const file = drive.addFile(drive.rootId, "In.pdf", bytes(12, 4));
    const got = await downloadDriveItem(access, file.id, 1000);
    expect([...got]).toEqual([...bytes(12, 4)]);
    const download = fake.requests.find((request) => request.url.startsWith(DOWNLOAD_HOST))!;
    expect(download.headers.authorization).toBeUndefined();
  });

  it("refuses a file over the limit and a download address that is not https", async () => {
    const { drive, fake } = installFakeDrive();
    const file = drive.addFile(drive.rootId, "In.pdf", bytes(50));
    await expect(downloadDriveItem(access, file.id, 10)).rejects.toMatchObject({ status: 413 });
    fake.on("GET", "/drives/drive-1/items/odd/content", { status: 302, headers: { Location: "http://plain.example/x" } });
    await expect(downloadDriveItem(access, "odd", 1000)).rejects.toThrow(/not an https address/);
  });

  it("stops reading soon after the limit when the host sends no length", async () => {
    const { drive, fake } = installFakeDrive();
    const file = drive.addFile(drive.rootId, "In.pdf", bytes(5));
    const graphFetch = fake.fetch;
    let pulled = 0;
    const chunk = 1000;
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
      if (!String(input).startsWith(DOWNLOAD_HOST)) return graphFetch(input, init);
      // A stream of 100 pieces and no Content-Length: reading it all would pull 100 times.
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          pulled++;
          if (pulled > 100) controller.close();
          else controller.enqueue(new Uint8Array(chunk));
        },
      });
      return Promise.resolve(new Response(body, { status: 200 }));
    });
    await expect(downloadDriveItem(access, file.id, 2500)).rejects.toMatchObject({ status: 413 });
    expect(pulled).toBeLessThan(10);
  });
});

describe("inside the picker's root", () => {
  it("compares whole path segments, so a longer sibling name is outside", async () => {
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const mine = drive.addFolder(clients.id, "ZZ Test");
    const sibling = drive.addFolder(clients.id, "ZZ Test Two");
    const deep = drive.addFolder(mine.id, "Signed documents");
    const root = (await getDriveItem(access, mine.id))!;
    const rootPath = itemPathOf(root)!;
    expect(isInsideRoot((await getDriveItem(access, deep.id))!, root, rootPath)).toBe(true);
    expect(isInsideRoot((await getDriveItem(access, sibling.id))!, root, rootPath)).toBe(false);
    expect(isInsideRoot((await getDriveItem(access, clients.id))!, root, rootPath)).toBe(false);
    expect(await findChildItem(access, clients.id, "ZZ Test Two")).not.toBeNull();
  });
});
