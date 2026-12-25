import { once } from "node:events";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { ImageKit, toFile } from "@imagekit/nodejs";
import { env } from "#/app/core/env.ts";

const localImagePrefix = "local:";

// Covers every attempt; the client's two retries back off for at most 1.5 s in total.
const deleteTimeoutMs = 5_000;

function getImageKit() {
  return new ImageKit({ privateKey: env.IMAGEKIT_PRIVATE_KEY });
}

export async function uploadImage(
  file: Buffer,
  fileName: string,
): Promise<{ url: string; fileId: string }> {
  const keepOutOfProductionImageKitLibrary = env.NODE_ENV === "development";

  if (keepOutOfProductionImageKitLibrary) {
    await mkdir("public/uploads", { recursive: true });
    const id = randomUUID();
    const filename = `${id}-${fileName}`;
    await writeFile(`public/uploads/${filename}`, file);

    return { url: `/uploads/${filename}`, fileId: `${localImagePrefix}${filename}` };
  }

  // Keeps the client's 60 s limit per attempt: a 5 MB image at 1 Mbps needs about 42 s, and an upload
  // abandoned here can still finish at ImageKit as an orphaned file.
  const response = await getImageKit().files.upload({
    file: await toFile(file, fileName),
    fileName,
    folder: "/drinks",
  });

  if (!response.url || !response.fileId)
    throw new Error("ImageKit upload failed: missing url or fileId");

  return { url: response.url, fileId: response.fileId };
}

export async function deleteImage(fileId: string): Promise<void> {
  if (fileId.startsWith(localImagePrefix)) {
    await unlink(`public/uploads/${fileId.slice(localImagePrefix.length)}`);

    return;
  }

  if (env.NODE_ENV === "development") return;

  const signal = AbortSignal.timeout(deleteTimeoutMs);

  // The client ignores its signal while it waits out a Retry-After header.
  const timedOut = once(signal, "abort").then(() => signal.throwIfAborted());

  await Promise.race([getImageKit().files.delete(fileId, { signal }), timedOut]);
}
