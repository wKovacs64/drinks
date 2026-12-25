import "#/test/setup.ts";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { http } from "msw/http";
import { passthrough } from "msw/utils/passthrough";
import { expect } from "remix/assert";
import { number, object, parse } from "remix/data-schema";
import { test, type TestContext } from "remix/test";
import { afterAwaitingCleanup } from "#/test/cleanup.ts";
import { server as requestMocks } from "#/test/server.ts";

async function findFreePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = parse(object({ port: number() }), server.address());
  server.close();
  await once(server, "close");

  return port;
}

async function startProductionServer(testContext: TestContext) {
  const port = await findFreePort();

  const server = spawn(
    process.execPath,
    ["--import", "remix/node-tsx", "test/lighthouse/server.ts"],
    {
      env: { ...process.env, NODE_ENV: "production", HOST: "127.0.0.1", PORT: String(port) },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );

  const exited = once(server, "exit");
  afterAwaitingCleanup(testContext, async () => {
    server.kill("SIGKILL");
    await exited;
  });

  const ready = new Promise<void>((resolve) => {
    createInterface({ input: server.stdout }).on("line", (line) => {
      if (line.includes("is running at")) resolve();
    });
  });

  await Promise.race([
    ready,
    exited.then(() => {
      throw new Error("The production server exited before listening");
    }),
  ]);

  const baseUrl = `http://127.0.0.1:${port}`;
  requestMocks.use(http.all(`${baseUrl}/*`, () => passthrough()));

  return baseUrl;
}

test("production varies every compressible response on Accept-Encoding", async (testContext) => {
  const baseUrl = await startProductionServer(testContext);

  const request = (path: string, acceptEncoding: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    headers.set("Accept-Encoding", acceptEncoding);

    return fetch(new URL(path, baseUrl), { ...init, headers });
  };

  const html = await (await request("/", "identity")).text();
  const stylesheetPath = html.match(/\/assets\/public\/app\.@[^"]+\.css/)?.[0];

  if (!stylesheetPath) throw new Error("Expected the home page to link the hashed stylesheet");
  const tinyStaticScriptPath = "/sw.js";

  for (const path of ["/", stylesheetPath, tinyStaticScriptPath]) {
    const uncompressed = await request(path, "identity");
    expect(uncompressed.headers.get("Content-Encoding")).toBe(null);
    expect(uncompressed.headers.get("Vary")).toBe("Accept-Encoding");
    const uncompressedLength = (await uncompressed.text()).length;

    for (const [acceptEncoding, contentEncoding] of [
      ["gzip, deflate, br, zstd", "br"],
      ["gzip", "gzip"],
    ]) {
      const compressed = await request(path, acceptEncoding);
      expect(compressed.headers.get("Content-Encoding")).toBe(contentEncoding);
      expect(compressed.headers.get("Vary")).toBe("Accept-Encoding");
      expect((await compressed.text()).length).toBe(uncompressedLength);

      const head = await request(path, acceptEncoding, { method: "HEAD" });
      expect(head.headers.get("Content-Encoding")).toBe(contentEncoding);
      expect(head.headers.get("Vary")).toBe("Accept-Encoding");
    }
  }

  const eventStream = await request("/mcp", "br", {
    method: "POST",
    headers: {
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });

  expect(eventStream.headers.get("Content-Type")).toBe("text/event-stream");
  expect(eventStream.headers.get("Content-Encoding")).toBe(null);
  expect(await eventStream.text()).toContain("search_drinks");
});
