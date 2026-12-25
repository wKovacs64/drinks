import { test, describe } from "remix/test";
import { captureLoggedErrorLabels, createBrowserPage, freezeClock } from "#/test/e2e.ts";
import { expect } from "remix/assert";
import { http, HttpResponse } from "msw/http";
import { withRejectedDrinkWrite } from "#/test/database.ts";
import { server as requestMocks } from "#/test/server.ts";

describe("Delete Drink", () => {
  test("a document load consumes its deletion notification once", async (testContext) => {
    const page = await createBrowserPage(testContext, { admin: true });
    await freezeClock(page);
    await page.request.post("/admin/drinks/test-mojito/delete", { maxRedirects: 0 });
    await page.goto("/admin/drinks");
    await page.getByRole("status").filter({ hasText: "Drink deleted!" }).waitFor();
    expect(await page.getByRole("cell", { name: "Test Mojito", exact: true }).count()).toBe(0);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
    expect(await page.getByRole("status").count()).toBe(0);
  });

  test("can delete a drink with warnings after image cleanup and network purge failures", async (testContext) => {
    const loggedErrorLabels = captureLoggedErrorLabels(testContext);
    const pageAsAdmin = await createBrowserPage(testContext, { admin: true });
    await freezeClock(pageAsAdmin);
    requestMocks.use(
      http.delete(
        "https://api.imagekit.io/v1/files/:fileId",
        () => new HttpResponse("private image integration details", { status: 400 }),
      ),
      http.post("https://api.fastly.com/service/:serviceId/purge", () => HttpResponse.error()),
    );
    await pageAsAdmin.goto("/admin/drinks");
    await pageAsAdmin.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
    await pageAsAdmin.getByText("Test Old Fashioned").waitFor();

    pageAsAdmin.on("dialog", (dialog) => dialog.accept());

    const row = pageAsAdmin.getByRole("row").filter({ hasText: "Test Old Fashioned" });
    await row.getByRole("button", { name: "Delete" }).click();

    await pageAsAdmin.getByText("Test Old Fashioned").waitFor({ state: "hidden" });
    const notification = pageAsAdmin.getByRole("status");
    const expectedMessage = "Drink deleted, but old image cleanup failed and cache refresh failed";
    await notification.filter({ hasText: expectedMessage }).waitFor();
    expect(await notification.getAttribute("data-kind")).toBe("warning");
    expect(await notification.innerText()).toBe(expectedMessage);
    expect((await pageAsAdmin.request.get("/test-old-fashioned")).status()).toBe(404);
    expect(loggedErrorLabels().toSorted()).toEqual([
      "Failed to clean up old image after committed write:",
      "Failed to refresh cache after committed write:",
    ]);
  });

  test("a server error while deleting stays on the filtered list, reports the failure, and allows a retry", async (testContext) => {
    const loggedErrorLabels = captureLoggedErrorLabels(testContext);
    const page = await createBrowserPage(testContext, { admin: true });
    await page.goto("/admin/drinks");
    await page.waitForFunction(() => document.documentElement.dataset.remixReady === "true");
    const filter = page.getByRole("textbox", { name: "Filter drinks" });
    await filter.fill("Mojito");
    page.on("dialog", (dialog) => dialog.accept());

    await withRejectedDrinkWrite("DELETE", async () => {
      await page.getByRole("button", { name: "Delete" }).click();
      await page.getByRole("alert").filter({ hasText: "Unable to delete Test Mojito" }).waitFor();
    });
    await page.waitForURL("/admin/drinks");
    expect(await filter.inputValue()).toBe("Mojito");
    expect(loggedErrorLabels()).toEqual(["Route failed"]);

    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("status").filter({ hasText: "Drink deleted!" }).waitFor();
    expect(await page.getByRole("alert").count()).toBe(0);
  });
});
