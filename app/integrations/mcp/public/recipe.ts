import { array, nullable, number, object, optional, string } from "remix/data-schema";

const url = () => string().refine((value) => URL.canParse(value), "Expected a URL");

const recipeSchema = object({
  title: string(),
  slug: string(),
  ingredients: array(string()),
  calories: number(),
  notes: optional(nullable(string())),
  imageUrl: url(),
  sourceUrl: url().refine(
    (value) => /^https?:$/.test(new URL(value).protocol),
    "Expected a web URL",
  ),
});

export const cardResultSchema = object({ drinks: array(recipeSchema) });
