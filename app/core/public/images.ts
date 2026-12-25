import { transform, type ImageKitOperations } from "unpic/providers/imagekit";
import type { ImageFormat } from "unpic/types";

const avifQuality = 60;

export function isImageKitUrl(source: string): boolean {
  return source.startsWith("https://ik.imagekit.io/");
}

export function imagekitTransformer(source: string | URL, operations: ImageKitOperations): string {
  const sourceUrl = source.toString();

  if (!isImageKitUrl(sourceUrl)) return sourceUrl;

  const quality = operations.quality ?? (operations.format === "avif" ? avifQuality : undefined);

  return transform(sourceUrl, { ...operations, quality });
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
