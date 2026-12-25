import slugify from "@sindresorhus/slugify";
import type { DrinkTagView } from "./drinks-contract.ts";

const MAX_CACHED_TAG_SLUGS = 1000;
const tagSlugs = new Map<string, string>();

export function toDrinkTagViews(tags: string[]): DrinkTagView[] {
  const tagViewsBySlug = new Map<string, DrinkTagView>();

  for (const tag of tags) {
    const slug = toTagSlug(tag);

    if (!slug || tagViewsBySlug.has(slug)) {
      continue;
    }

    tagViewsBySlug.set(slug, { displayName: slug.replaceAll("-", " "), slug });
  }

  return Array.from(tagViewsBySlug.values());
}

// slugify rebuilds its replacement table and patterns on every call, and gallery reads repeat Tags.
function toTagSlug(tag: string): string {
  const cachedSlug = tagSlugs.get(tag);

  if (cachedSlug !== undefined) return cachedSlug;

  if (tagSlugs.size >= MAX_CACHED_TAG_SLUGS) {
    const oldestTag = tagSlugs.keys().next().value;

    if (oldestTag !== undefined) tagSlugs.delete(oldestTag);
  }

  const slug = slugify(tag);

  tagSlugs.set(tag, slug);

  return slug;
}
