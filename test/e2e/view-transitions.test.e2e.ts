import { test } from "remix/test";
import { expect } from "remix/assert";
import type { Page } from "playwright";
import { createBrowserPage } from "#/test/e2e.ts";

async function openMojitoFromGallery(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
  await page.evaluate(() => {
    const startViewTransition = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = startViewTransition(update);
      window.viewTransitionPseudoElements = transition.ready.then(() =>
        document.documentElement.getAnimations({ subtree: true }).flatMap((animation) => {
          const effect = animation.effect;

          return effect instanceof KeyframeEffect && effect.pseudoElement
            ? [effect.pseudoElement]
            : [];
        }),
      );

      return transition;
    };
  });
  await page.getByRole("link", { name: "Test Mojito" }).click();
  await page.getByRole("heading", { level: 1, name: "Test Mojito" }).waitFor();

  return page.evaluate(() => window.viewTransitionPseudoElements ?? []);
}

test("opening a Drink morphs its gallery photo and title into the Drink's", async (testContext) => {
  const page = await createBrowserPage(testContext);
  const pseudoElements = await openMojitoFromGallery(page);

  expect(pseudoElements).toContain("::view-transition-group(drink-test-mojito)");
  expect(pseudoElements).toContain("::view-transition-group(drink-title-test-mojito)");
});

test("navigation skips view transitions for reduced motion", async (testContext) => {
  const page = await createBrowserPage(testContext);
  await page.emulateMedia({ reducedMotion: "reduce" });

  expect(await openMojitoFromGallery(page)).toEqual([]);
});
