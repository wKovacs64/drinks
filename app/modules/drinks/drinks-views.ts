import type { DrinkSummaryView, DrinkView, SelectedDrinkView } from "./drinks-contract.ts";
import { generateBlurDataUrl } from "./drinks-images.ts";
import { markdownToAllowlistedHtml } from "./drinks-markdown.ts";
import type { Drink } from "./drinks-rows.ts";
import { toDrinkTagViews } from "./drinks-tags.ts";

export function toDrinkSummaryViews(drinks: Drink[]): Promise<DrinkSummaryView[]> {
  return Promise.all(drinks.map(toDrinkSummaryView));
}

export async function toDrinkView(drink: Drink): Promise<DrinkView> {
  return {
    ...(await toDrinkSummaryView(drink)),
    notesHtml: toNotesHtml(drink),
    tags: toDrinkTagViews(drink.tags),
  };
}

export function toSelectedDrinkView(
  drink: Drink,
  { includeNotes }: { includeNotes: boolean },
): SelectedDrinkView {
  return {
    title: drink.title,
    slug: drink.slug,
    imageUrl: drink.imageUrl,
    ingredients: drink.ingredients,
    calories: drink.calories,
    ...(includeNotes && { notesHtml: toNotesHtml(drink) }),
  };
}

function toNotesHtml(drink: Drink): string | null {
  return drink.notes && markdownToAllowlistedHtml(drink.notes);
}

async function toDrinkSummaryView(drink: Drink): Promise<DrinkSummaryView> {
  return {
    title: drink.title,
    slug: drink.slug,
    image: { url: drink.imageUrl, blurDataUrl: await generateBlurDataUrl(drink.imageUrl) },
    ingredients: drink.ingredients,
    calories: drink.calories,
  };
}
