import { handleOakcloudUpload } from "@/server/migration-import/upload/handle-oakcloud-upload";

// Streams one Oakcloud backup (.oakbackup) to STORAGE_PATH/imports. Excluded from the middleware matcher, because a
// matching middleware would buffer a copy of the body. The handler does its own checks before it reads the body.
export async function POST(request: Request): Promise<Response> {
  return handleOakcloudUpload(request);
}
