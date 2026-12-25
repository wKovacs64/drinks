import type { Route } from "playwright";
import { test, type TestContext } from "remix/test";
import { expect } from "remix/assert";
import { DataTableDatabaseError, rawSql } from "remix/data-table";
import { ValidationError } from "remix/data-schema";
import { getDb } from "#/app/db/client.ts";
import { createBrowserPage } from "#/test/e2e.ts";

function captureRouteErrors(testContext: TestContext) {
  const logError = testContext.mock.method(console, "error", () => undefined);

  return (errorType: typeof ValidationError | typeof DataTableDatabaseError) => {
    expect(logError).toHaveBeenCalled();

    for (const call of logError.mock.calls) {
      expect(call.arguments.length).toBe(2);
      expect(call.arguments[0]).toBe("Route failed");
      expect(call.arguments[1]).toBeInstanceOf(errorType);
    }
  };
}

test("every public not-found page keeps the site header and footer without breadcrumbs", async (testContext) => {
  const page = await createBrowserPage(testContext);

  for (const path of ["/unknown/deep/path", "/missing-drink", "/tags/missing-tag"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    expect(await page.locator("header").count()).toBe(1);
    expect(await page.locator("footer").count()).toBe(1);
    expect(await page.getByRole("navigation").count()).toBe(0);
  }

  await page.getByRole("link", { name: "Back to Drinks" }).click();
  await page.getByRole("heading", { name: "Test Margarita", exact: true }).waitFor();
});

test("an unmatched path is not found for every method", async (testContext) => {
  const page = await createBrowserPage(testContext);

  for (const method of ["HEAD", "POST", "DELETE"]) {
    const response = await page.request.fetch("/unknown/deep/path", { method });
    expect(response.status()).toBe(404);
    expect(response.headers()["cache-control"]).toBe(
      method === "HEAD" ? "public, max-age=30, s-maxage=60, must-revalidate" : "no-store",
    );
  }
});

test("a missing admin drink shows the public not-found page", async (testContext) => {
  const page = await createBrowserPage(testContext, { admin: true });
  const response = await page.goto("/admin/drinks/missing/edit");
  expect(response?.status()).toBe(404);
  await page.getByRole("heading", { name: "Not Found", level: 1 }).waitFor();
});

test("a public route failure displays the exception page and a working recovery link", async (testContext) => {
  const page = await createBrowserPage(testContext);
  const expectLoggedError = captureRouteErrors(testContext);
  await getDb().exec(
    rawSql("UPDATE drinks SET ingredients = 'invalid-json' WHERE slug = 'test-margarita'"),
  );
  const response = await page.goto("/test-margarita");
  expect(response?.status()).toBe(500);
  await page.getByRole("heading", { name: "Unhandled Exception" }).waitFor();
  await getDb().exec(rawSql("DELETE FROM drinks WHERE slug = 'test-margarita'"));
  await page.getByRole("link", { name: "Try Starting Over" }).click();
  await page.getByRole("heading", { name: "Test Mojito", exact: true }).waitFor();
  expectLoggedError(ValidationError);
});

test("an admin route failure displays the asset-independent server error document", async (testContext) => {
  const page = await createBrowserPage(testContext, { admin: true });
  const expectLoggedError = captureRouteErrors(testContext);
  await getDb().exec(
    rawSql("UPDATE drinks SET created_at = 9999999999999999 WHERE slug = 'test-margarita'"),
  );

  const response = await page.goto("/admin/drinks");
  expect(response?.status()).toBe(500);
  expect(response?.headers()["cache-control"]).toBe("private, no-store");
  await page.getByRole("heading", { name: "Server error", exact: true }).waitFor();
  expect(await page.locator("header").count()).toBe(0);
  expectLoggedError(DataTableDatabaseError);
});

test("a failed search displays its exception document at the searched URL", async (testContext) => {
  const page = await createBrowserPage(testContext);
  const expectLoggedError = captureRouteErrors(testContext);
  await page.goto("/search");
  await page.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
  await getDb().exec(
    rawSql("UPDATE drinks SET ingredients = 'invalid-json' WHERE slug = 'test-margarita'"),
  );
  const input = page.getByRole("textbox", { name: "Search Term" });
  await input.fill("tequila");
  await input.press("Enter");
  await page.getByRole("heading", { name: "Unhandled Exception" }).waitFor();
  const url = new URL(page.url());
  expect(url.pathname + url.search).toBe("/search?q=tequila");
  expect(await page.locator("header").count()).toBe(0);
  expectLoggedError(ValidationError);
});

const bypassBrowserCacheSoPrefetchedSuccessCannotHideFailure = (route: Route) => route.continue();

test("a failed drink navigation displays its exception document instead of retaining the gallery", async (testContext) => {
  const page = await createBrowserPage(testContext);
  const expectLoggedError = captureRouteErrors(testContext);
  await page.route("**/test-margarita", bypassBrowserCacheSoPrefetchedSuccessCannotHideFailure);
  await page.goto("/");
  await page.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
  await getDb().exec(
    rawSql("UPDATE drinks SET ingredients = 'invalid-json' WHERE slug = 'test-margarita'"),
  );
  await page.getByRole("link", { name: "Test Margarita", exact: true }).click();
  await page.getByRole("heading", { name: "Unhandled Exception" }).waitFor();
  expect(new URL(page.url()).pathname).toBe("/test-margarita");
  expect(await page.locator("header").count()).toBe(0);
  expectLoggedError(ValidationError);
});

test("a committed save whose drinks list fails displays the list's error document", async (testContext) => {
  const page = await createBrowserPage(testContext, { admin: true });
  const expectLoggedError = captureRouteErrors(testContext);
  await page.goto("/admin/drinks/test-margarita/edit");
  await page.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
  await getDb().exec(
    rawSql("UPDATE drinks SET created_at = 9999999999999999 WHERE slug = 'test-mojito'"),
  );
  await page.getByRole("button", { name: "Update Drink" }).click();
  await page.getByRole("heading", { name: "Server error", exact: true }).waitFor();
  expect(new URL(page.url()).pathname).toBe("/admin/drinks");
  expectLoggedError(DataTableDatabaseError);
});

test("a failed sign-out displays the server's error response", async (testContext) => {
  const page = await createBrowserPage(testContext, { admin: true });
  await page.goto("/admin/drinks");
  await page.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
  await page.route("**/logout", (route) =>
    route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" }),
  );
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByText("Internal Server Error").waitFor();
});
