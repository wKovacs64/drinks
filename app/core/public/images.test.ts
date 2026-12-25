import { expect } from "remix/assert";
import { describe, it } from "remix/test";
import { transform, type ImageKitOperations } from "unpic/providers/imagekit";
import { imagekitTransformer } from "./images.ts";

const folder = "https://ik.imagekit.io/drinks";

const imageKitSources = [
  `${folder}/margarita.jpg`,
  `${folder}/margarita.jpg?`,
  `${folder}/margarita.jpg?updatedAt=17&name=a%20b+c,d~e`,
  `${folder}/caf%C3%A9 au lait.jpg`,
  `${folder}/a%2Fb.jpg`,
  `${folder}/margarita.jpg?tr=w-100,r-90,f-png&updatedAt=17`,
  `${folder}/margarita.jpg?updatedAt=17&tr=&version=2`,
  `${folder}/margarita.jpg?%74r=r-90`,
  `${folder}/tr:w-100,r-90/margarita.jpg?updatedAt=17`,
  `${folder}/margarita.jpg#garnish`,
  `${folder}/margarita.jpg#`,
];

const operationSets: ImageKitOperations[] = [
  { width: 320, height: 320, format: "avif" },
  { width: 640, height: 640, format: "webp" },
  { width: 1280, height: 1280, format: undefined },
  { width: 1200, height: 630, format: "jpg", quality: 50 },
  { width: 10, height: 10, format: "webp", quality: 90 },
  { width: 319.6 },
];

describe("imagekitTransformer", () => {
  it("builds the URL unpic builds for every ImageKit source and operation", () => {
    for (const operations of operationSets) {
      for (const source of imageKitSources) {
        expect(imagekitTransformer(source, { ...operations })).toBe(
          transform(source, { ...operations }),
        );
      }
    }
  });

  it("returns sources outside ImageKit unchanged", () => {
    for (const source of ["/images/margarita.jpg", "https://example.com/margarita.jpg?tr=w-1"]) {
      expect(imagekitTransformer(source, { width: 320, height: 320 })).toBe(source);
    }
  });
});
