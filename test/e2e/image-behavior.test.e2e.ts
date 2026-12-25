import { test } from "remix/test";
import { expect } from "remix/assert";
import { http } from "msw/http";
import { createBrowserPage } from "#/test/e2e.ts";
import { server as requestMocks } from "#/test/server.ts";

const candidateTransformations = (srcset: string | null) =>
  [...(srcset ?? "").matchAll(/https:\S+/g)].map(
    ([url]) => new URL(url).searchParams.get("tr")?.split(",") ?? [],
  );

test("images without a CDN render directly without fabricated format or resolution variants", async (testContext) => {
  const page = await createBrowserPage(testContext);
  await page.goto("/");
  const image = page.getByRole("img", { name: "Test Margarita", exact: true });
  await image.waitFor();
  expect(await image.getAttribute("src")).toMatch(/^data:image\/png;/);
  expect(await image.getAttribute("srcset")).toBeNull();
  expect(
    await page.getByRole("link", { name: "Test Margarita", exact: true }).locator("source").count(),
  ).toBe(0);
  await page.waitForFunction(
    (element) =>
      element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0,
    await image.elementHandle(),
  );
});

test("hosted images preserve format fallbacks and responsive selection at twice pixel density", async (testContext) => {
  const pageAsAdmin = await createBrowserPage(testContext, { admin: true });
  await pageAsAdmin.route("https://ik.imagekit.io/**", (route) =>
    route.fulfill({
      contentType: "image/jpeg",
      path: "app/assets/images/background-768.jpg",
    }),
  );
  await pageAsAdmin.goto("/admin/drinks/test-margarita/edit");
  await pageAsAdmin.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
  await pageAsAdmin
    .locator('input[type="file"]')
    .setInputFiles("app/assets/images/background-768.jpg");
  await pageAsAdmin.getByAltText("Crop preview").waitFor();
  await pageAsAdmin.getByRole("button", { name: "Update Drink" }).click();
  await pageAsAdmin.waitForURL("/admin/drinks");
  const startFreshDocumentSoReadinessMarkerCoversTable = () => pageAsAdmin.goto("/admin/drinks");

  await startFreshDocumentSoReadinessMarkerCoversTable();
  await pageAsAdmin.waitForFunction(() => document.documentElement.dataset.remixReady === "true");

  const thumbnail = pageAsAdmin
    .locator("tbody tr")
    .filter({ has: pageAsAdmin.getByRole("link", { name: "Test Margarita", exact: true }) })
    .locator("img");

  expect(await thumbnail.getAttribute("decoding")).toBe("async");
  expect(await thumbnail.getAttribute("loading")).toBe("lazy");
  expect(await thumbnail.getAttribute("srcset")).toMatch(/32w,[\s\S]*64w$/);
  const thumbnailCandidates = await thumbnail.getAttribute("srcset");
  await pageAsAdmin.getByRole("button", { name: "Title", exact: false }).click();
  expect(await thumbnail.getAttribute("srcset")).toBe(thumbnailCandidates);
  expect(
    await thumbnail.evaluate(
      (element, propertyName) => getComputedStyle(element).getPropertyValue(propertyName),
      "width",
    ),
  ).toBe("32px");

  await pageAsAdmin.goto("/");
  const drinkLink = pageAsAdmin.getByRole("link", { name: "Test Margarita", exact: true });
  const image = drinkLink.getByRole("img", { name: "Test Margarita", exact: true });
  const sources = drinkLink.locator("source");
  expect(await sources.count()).toBe(2);
  expect(await sources.nth(0).getAttribute("type")).toBe("image/avif");
  expect(await sources.nth(1).getAttribute("type")).toBe("image/webp");
  expect(await drinkLink.locator("source[background]").count()).toBe(0);
  expect(await image.evaluate((element) => getComputedStyle(element).backgroundImage)).toMatch(
    /^url\("data:image\//,
  );
  expect(await image.getAttribute("loading")).toBe("eager");
  expect(await image.getAttribute("fetchpriority")).toBe("high");
  const preload = pageAsAdmin.locator('head link[rel="preload"][as="image"]');
  expect(await preload.count()).toBe(1);
  expect(await preload.getAttribute("imagesrcset")).toBe(
    await sources.nth(0).getAttribute("srcset"),
  );
  expect(await preload.getAttribute("imagesizes")).toBe(await image.getAttribute("sizes"));

  const avifCandidates = candidateTransformations(await sources.nth(0).getAttribute("srcset"));
  const webpCandidates = candidateTransformations(await sources.nth(1).getAttribute("srcset"));
  const fallbackCandidates = candidateTransformations(await image.getAttribute("srcset"));
  expect(avifCandidates.length > 0).toBe(true);
  expect(avifCandidates.every((candidate) => candidate.includes("q-60"))).toBe(true);
  expect(
    [...webpCandidates, ...fallbackCandidates].some((candidate) =>
      candidate.some((transformation) => transformation.startsWith("q-")),
    ),
  ).toBe(false);

  for (const width of [390, 768, 1024, 1280, 1440]) {
    await pageAsAdmin.setViewportSize({ width, height: 900 });
    await pageAsAdmin.waitForFunction(
      (element) => {
        if (
          !(element instanceof HTMLImageElement) ||
          !element.complete ||
          element.naturalWidth === 0
        )
          return false;

        const transformations =
          new URL(element.currentSrc).searchParams.get("tr")?.split(",") ?? [];

        const selectedWidth = Number(
          transformations.find((value) => value.startsWith("w-"))?.slice(2),
        );

        return (
          transformations.includes("f-avif") &&
          selectedWidth >= element.getBoundingClientRect().width * window.devicePixelRatio
        );
      },
      await image.elementHandle(),
    );
  }

  await sources.nth(0).evaluate((element) => element.setAttribute("type", "image/unsupported"));
  await pageAsAdmin.waitForFunction(
    (element) =>
      element instanceof HTMLImageElement &&
      new URL(element.currentSrc).searchParams.get("tr")?.split(",").includes("f-webp"),
    await image.elementHandle(),
  );
  await sources.nth(1).evaluate((element) => element.setAttribute("type", "image/unsupported"));
  await pageAsAdmin.waitForFunction(
    (element) =>
      element instanceof HTMLImageElement &&
      element.complete &&
      element.naturalWidth > 0 &&
      new URL(element.currentSrc).searchParams
        .get("tr")
        ?.split(",")
        .some((value) => value.startsWith("f-")) !== true,
    await image.elementHandle(),
  );

  const invalidPreloadWarnings: string[] = [];
  pageAsAdmin.on("console", (message) => {
    if (/link rel=preload.*invalid.*href/.test(message.text()))
      invalidPreloadWarnings.push(message.text());
  });
  await drinkLink.click();
  await pageAsAdmin.waitForURL("/test-margarita");
  await pageAsAdmin.getByText("A classic test margarita").waitFor();
  expect(await pageAsAdmin.locator('head link[rel="preload"][as="font"]').count()).toBe(0);
  expect(await preload.getAttribute("imagesizes")).toBe(
    await pageAsAdmin
      .getByRole("img", { name: "Test Margarita", exact: true })
      .getAttribute("sizes"),
  );
  await pageAsAdmin.goBack();
  await pageAsAdmin.waitForURL("/");
  await drinkLink.waitFor();
  expect(await pageAsAdmin.locator('head link[rel="preload"][as="font"]').count()).toBe(1);
  expect(await preload.getAttribute("imagesizes")).toBe(await image.getAttribute("sizes"));
  expect(invalidPreloadWarnings).toEqual([]);
});

test("saved crops shrink to 2048 pixels and are never enlarged", async (testContext) => {
  const page = await createBrowserPage(testContext, { admin: true });
  await page.route("https://ik.imagekit.io/**", (route) => route.abort());

  const uploads: File[] = [];
  requestMocks.use(
    http.post("https://upload.imagekit.io/api/v1/files/upload", async ({ request }) => {
      const file = (await request.clone().formData()).get("file");

      if (file instanceof File) uploads.push(file);
    }),
  );

  async function saveCropOfSquarePhoto(size: number) {
    await page.goto("/admin/drinks/test-margarita/edit");
    await page.waitForFunction(() => document.documentElement.dataset.remixReady === "true");

    const photo = await page.evaluate((side) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = side;

      return canvas.toDataURL("image/jpeg").split(",")[1];
    }, size);

    await page.locator('input[type="file"]').setInputFiles({
      name: "photo.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from(photo, "base64"),
    });
    await page.getByRole("group", { name: "move the crop selection area" }).waitFor();
    await page.getByRole("button", { name: "Update Drink" }).click();
    await page.waitForURL("/admin/drinks");
    const upload = uploads.pop();

    if (!upload) throw new Error("The crop never reached ImageKit");
    const jpeg = Buffer.from(await upload.arrayBuffer()).toString("base64");

    return page.evaluate(async (source) => {
      const image = new Image();
      image.src = source;
      await image.decode();

      return { width: image.naturalWidth, height: image.naturalHeight };
    }, `data:image/jpeg;base64,${jpeg}`);
  }

  expect(await saveCropOfSquarePhoto(3000)).toEqual({ width: 2048, height: 2048 });
  const cropOf600PixelPhoto = await saveCropOfSquarePhoto(600);
  expect(cropOf600PixelPhoto.width).toBeGreaterThan(0);
  expect(cropOf600PixelPhoto.width).toBeLessThanOrEqual(600);
  expect(cropOf600PixelPhoto.height).toBe(cropOf600PixelPhoto.width);
});
