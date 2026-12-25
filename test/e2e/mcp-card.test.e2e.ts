import { build } from "esbuild";
import { z } from "zod";
import { test, type TestContext } from "remix/test";
import { expect } from "remix/assert";
import { createBrowserPage } from "#/test/e2e.ts";
import { getDb } from "#/app/db/client.ts";
import { drinks } from "#/app/db/schema.ts";
import { cardHtml } from "#/app/integrations/mcp/card-resource.ts";
import {
  Client,
  StreamableHTTPClientTransport,
  type CallToolResult,
} from "@modelcontextprotocol/client";
import { afterAwaitingCleanup } from "#/test/cleanup.ts";

type CardMessage = { id?: string | number; method?: string };

type HostMessage = CardMessage & {
  jsonrpc?: string;
  params?: Pick<CallToolResult, "isError"> | null;
  result?: {
    protocolVersion?: string;
    hostInfo?: { name: string; version: string };
    hostCapabilities?: { openLinks: Record<string, never> };
    hostContext?: Record<string, never>;
  };
};

const displayDrinks = (params: CallToolResult | null) => ({
  jsonrpc: "2.0",
  method: "ui/notifications/tool-result",
  params,
});

async function showDrinks(testContext: TestContext, slugs: string[]) {
  const page = await createBrowserPage(testContext);
  await getDb().update(drinks, "test-drink-1", {
    notes:
      "## Instructions\n\nShake with ice.\n\n## Variations\n\n- Garnish with **lime**.\n- Read [another Drink](/test-mojito).",
  });
  await page.goto("/");
  const client = new Client({ name: "card-test", version: "1.0.0" });
  afterAwaitingCleanup(testContext, () => client.close());
  await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", page.url())));

  const toolResult = await client.callTool({
    name: "show_drinks",
    arguments: { slugs, view: "recipe" },
  });

  const leaveWebsiteDocumentWhoseNonceCspFrameWouldInherit = () => page.goto("about:blank");

  await leaveWebsiteDocumentWhoseNonceCspFrameWouldInherit();
  await page.setViewportSize({ width: 390, height: 1000 });

  return { page, toolResult, card: page.frameLocator('iframe[title="Drink card"]') };
}

test("the card displays private recipe notes and opens links through the official MCP Apps host", async (testContext) => {
  const { page, toolResult, card } = await showDrinks(testContext, ["test-margarita"]);

  const { outputFiles } = await build({
    entryPoints: ["test/e2e/mcp-card-host.ts"],
    bundle: true,
    platform: "browser",
    format: "iife",
    write: false,
  });

  await page.addScriptTag({ content: outputFiles[0].text });

  const host = await page.evaluateHandle((content) => window.showCardInAppBridge(content), {
    html: cardHtml,
    toolResult,
  });

  await card.getByText("Shake with ice.", { exact: true }).waitFor();
  expect(await host.evaluate(({ app }) => app?.name)).toBe("drinks.fyi");
  expect(await card.getByRole("heading", { name: "Variations", exact: true }).count()).toBe(1);
  expect(await card.getByText("Garnish with lime.", { exact: true }).count()).toBe(1);
  expect(
    await card.getByRole("img", { name: "Test Margarita", exact: true }).getAttribute("src"),
  ).toMatch(/^data:image\/png;/);
  expect(await card.locator("a a").count()).toBe(0);

  const contentHeight = await card
    .locator("html")
    .evaluate((html) => Math.ceil(html.getBoundingClientRect().height));

  await page.waitForFunction(
    (height) => document.querySelector("iframe")?.clientHeight === height,
    contentHeight,
  );

  await card.getByRole("link", { name: "another Drink", exact: true }).click();
  await page.waitForFunction(({ openedLinks }) => openedLinks.length === 1, host);
  await card
    .getByRole("link", { name: "Test Margarita on drinks.fyi", exact: true })
    .press("Enter");
  await page.waitForFunction(({ openedLinks }) => openedLinks.length === 2, host);
  const openedLinks = await host.evaluate((shown) => shown.openedLinks);
  expect(openedLinks.map((link) => new URL(link).pathname)).toEqual([
    "/test-mojito",
    "/test-margarita",
  ]);

  expect(await host.evaluate((shown) => shown.ping())).toEqual({});
  expect(await host.evaluate((shown) => shown.teardown())).toEqual({});
  await card.locator("article").waitFor({ state: "detached" });
});

test("the card trusts only well-formed messages from its host window, in any order", async (testContext) => {
  const { page, toolResult, card } = await showDrinks(testContext, [
    "test-margarita",
    "test-mojito",
  ]);

  await page.setContent(
    '<iframe title="Drink card" sandbox="allow-scripts" style="width:100%;height:900px"></iframe><iframe name="stranger"></iframe>',
  );

  const host = await page.evaluateHandle((html) => {
    const iframe = document.querySelector("iframe");

    if (!iframe) throw new Error("Missing card frame");
    const received: CardMessage[] = [];
    window.addEventListener("message", ({ source, data }: MessageEvent<CardMessage>) => {
      if (source === iframe.contentWindow) received.push(data);
    });
    iframe.srcdoc = html;

    return {
      received,
      send: (message: HostMessage | string | null) =>
        iframe.contentWindow?.postMessage(message, "*"),
    };
  }, cardHtml);

  const send = (...messages: (HostMessage | string | null)[]) =>
    host.evaluate(({ send: post }, all) => all.forEach(post), messages);

  const receive = async (count: number) => {
    await page.waitForFunction(([{ received }, expected]) => received.length >= expected, [
      host,
      count,
    ] as const);

    return host.evaluate(({ received }) => received);
  };

  const [initialize] = await receive(1);
  expect(initialize).toMatchObject({
    jsonrpc: "2.0",
    method: "ui/initialize",
    params: { protocolVersion: "2026-01-26", appCapabilities: {} },
  });

  const stranger = page.frame("stranger");

  if (!stranger) throw new Error("Missing stranger frame");
  await stranger.evaluate(
    (message) => window.parent.frames[0].postMessage(message, "*"),
    displayDrinks(toolResult),
  );
  await send(
    null,
    "not a message",
    {},
    { ...displayDrinks(toolResult), jsonrpc: "1.0" },
    displayDrinks(null),
    { jsonrpc: "2.0", id: initialize.id },
    { jsonrpc: "2.0", id: 999, result: {} },
    { jsonrpc: "2.0", id: "unsupported", method: "tools/list" },
    { jsonrpc: "2.0", id: "early ping", method: "ping" },
  );
  expect((await receive(3)).slice(1)).toEqual([
    { jsonrpc: "2.0", id: "unsupported", error: { code: -32601, message: "Method not found" } },
    { jsonrpc: "2.0", id: "early ping", result: {} },
  ]);
  expect(await card.locator("article").count()).toBe(0);

  await send(displayDrinks(toolResult));
  await card.getByRole("link", { name: "Test Mojito on drinks.fyi", exact: true }).click();
  await send({ jsonrpc: "2.0", id: "after click", method: "ping" });
  expect((await receive(4)).slice(3)).toEqual([{ jsonrpc: "2.0", id: "after click", result: {} }]);

  await send({
    jsonrpc: "2.0",
    id: initialize.id,
    result: {
      protocolVersion: "2026-01-26",
      hostInfo: { name: "test-host", version: "1.0.0" },
      hostCapabilities: { openLinks: {} },
      hostContext: {},
    },
  });
  expect((await receive(7)).slice(4).map(({ method }) => method)).toEqual([
    "ui/notifications/initialized",
    "ui/open-link",
    "ui/notifications/size-changed",
  ]);

  const [margarita] = z
    .object({ drinks: z.array(z.looseObject({})) })
    .parse(toolResult["_meta"]).drinks;

  await send(
    displayDrinks({
      ...toolResult,
      _meta: { drinks: [{ ...margarita, sourceUrl: "javascript:alert(1)" }] },
    }),
  );
  await card.locator("article").first().waitFor({ state: "detached" });
});
