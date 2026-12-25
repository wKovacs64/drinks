import { generate, transform, type ImageKitOperations } from "unpic/providers/imagekit";
import type { ImageFormat } from "unpic/types";

const maxCachedTransformations = 64;
const transformations = new Map<string, string>();

// A page builds every variant of one image before the next image's, so one entry is enough.
let lastSource: { url: string; transformationPrefix: string | undefined } | undefined;

export function isImageKitUrl(source: string): boolean {
  return source.startsWith("https://ik.imagekit.io/");
}

export function imagekitTransformer(source: string | URL, operations: ImageKitOperations): string {
  const sourceUrl = source.toString();

  if (!isImageKitUrl(sourceUrl)) return sourceUrl;

  if (lastSource?.url !== sourceUrl) {
    lastSource = { url: sourceUrl, transformationPrefix: getTransformationPrefix(sourceUrl) };
  }

  return lastSource.transformationPrefix === undefined
    ? transform(sourceUrl, operations)
    : lastSource.transformationPrefix + formatTransformation(operations);
}

/** Undefined when a transformation cannot simply be appended, so unpic must build the URL. */
function getTransformationPrefix(sourceUrl: string): string | undefined {
  const url = new URL(sourceUrl);
  const hasTransformation = url.searchParams.has("tr") || url.pathname.includes("/tr:");
  const hasFragment = url.href.includes("#");

  if (hasTransformation || hasFragment) return undefined;

  url.searchParams.set("tr", "");

  return url.toString();
}

// Formatting operations is most of unpic's cost, and a page repeats the same few for every image.
function formatTransformation(operations: ImageKitOperations): string {
  const key = JSON.stringify(operations);
  const cached = transformations.get(key);

  if (cached !== undefined) return cached;

  if (transformations.size >= maxCachedTransformations) transformations.clear();

  const transformation = generate("https://ik.imagekit.io/", { ...operations }).split("?tr=")[1];

  transformations.set(key, transformation);

  return transformation;
}

export function imageUrl(
  source: string,
  width: number,
  format?: ImageFormat,
  height = width,
  quality?: number,
): string {
  return imagekitTransformer(source, { width, height, format, quality });
}
