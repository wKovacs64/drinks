import type {
  LATEST_PROTOCOL_VERSION,
  McpUiInitializedNotification,
  McpUiInitializeRequest,
  McpUiOpenLinkRequest,
  McpUiSizeChangedNotification,
} from "@modelcontextprotocol/ext-apps";
import {
  any,
  boolean,
  literal,
  number,
  object,
  optional,
  parseSafe,
  string,
  union,
  type InferOutput,
} from "remix/data-schema";

const protocolVersion = "2026-01-26" satisfies typeof LATEST_PROTOCOL_VERSION;
const methodNotFound = { code: -32601, message: "Method not found" };

const hostMessageSchema = object({
  jsonrpc: literal("2.0"),
  id: optional(union([string(), number()])),
  method: optional(string()),
  params: any(),
  result: any(),
  error: optional(object({ code: number(), message: string() })),
});

const toolResultSchema = object({ isError: optional(boolean()), _meta: any() });
const responseResultSchema = object({ isError: optional(boolean()) });

type ToolResult = InferOutput<typeof toolResultSchema>;

type ResponseResult = InferOutput<typeof responseResultSchema>;

type ViewRequest = McpUiInitializeRequest | McpUiOpenLinkRequest;

type ViewNotification = McpUiInitializedNotification | McpUiSizeChangedNotification;

type MessageId = string | number;

type ViewResponse = { id: MessageId } & (
  | { result: Record<string, never> }
  | { error: typeof methodNotFound }
);

const post = (message: ViewNotification | (ViewRequest & { id: MessageId }) | ViewResponse) =>
  window.parent.postMessage({ jsonrpc: "2.0", ...message }, "*");

/**
 * The part of the MCP Apps protocol the card uses, without the SDK's client and Zod schemas.
 *
 * @see https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx
 */
export function connectToHost(handlers: {
  toolResult: (result: ToolResult) => void;
  teardown: () => void;
}) {
  const pendingRequests = new Map<
    MessageId,
    { resolve: (result: ResponseResult) => void; reject: (error: Error) => void }
  >();

  let nextRequestId = 0;

  const request = (viewRequest: ViewRequest) =>
    new Promise<ResponseResult>((resolve, reject) => {
      const id = nextRequestId++;
      pendingRequests.set(id, { resolve, reject });
      post({ id, ...viewRequest });
    });

  function settleRequest({ id, result, error }: InferOutput<typeof hostMessageSchema>) {
    if (id === undefined) return;
    const pending = pendingRequests.get(id);

    if (!pending) return;
    const parsedResult = parseSafe(responseResultSchema, result);

    if (error) pending.reject(new Error(error.message));
    else if (parsedResult.success) pending.resolve(parsedResult.value);
    else return;
    pendingRequests.delete(id);
  }

  function answerRequest(id: MessageId, method: string) {
    if (method !== "ui/resource-teardown" && method !== "ping") {
      post({ id, error: methodNotFound });

      return;
    }

    if (method === "ui/resource-teardown") handlers.teardown();
    post({ id, result: {} });
  }

  window.addEventListener("message", ({ source, data }) => {
    if (source !== window.parent) return;
    const parsed = parseSafe(hostMessageSchema, data);

    if (!parsed.success) return;
    const { id, method, params } = parsed.value;

    if (method === undefined) settleRequest(parsed.value);
    else if (id !== undefined) answerRequest(id, method);
    else if (method === "ui/notifications/tool-result") {
      const result = parseSafe(toolResultSchema, params);

      if (result.success) handlers.toolResult(result.value);
    }
  });

  const initialized = request({
    method: "ui/initialize",
    params: {
      appInfo: { name: "drinks.fyi", version: "1.0.0" },
      appCapabilities: {},
      protocolVersion,
    },
  }).then(() => {
    post({ method: "ui/notifications/initialized" });
    reportSizeChanges((params) => post({ method: "ui/notifications/size-changed", params }));
  });

  return {
    async openLink(url: string) {
      await initialized;

      return request({ method: "ui/open-link", params: { url } });
    },
  };
}

function reportSizeChanges(report: (size: { width: number; height: number }) => void) {
  const { documentElement, body } = document;
  let reported = { width: 0, height: 0 };
  let measurementScheduled = false;

  function measureContentHeightEvenWhenFrameIsTaller() {
    const previousHeight = documentElement.style.height;
    documentElement.style.height = "max-content";
    const height = Math.ceil(documentElement.getBoundingClientRect().height);
    documentElement.style.height = previousHeight;

    return height;
  }

  function scheduleMeasurement() {
    if (measurementScheduled) return;
    measurementScheduled = true;
    requestAnimationFrame(() => {
      measurementScheduled = false;
      const width = Math.ceil(window.innerWidth);
      const height = measureContentHeightEvenWhenFrameIsTaller();

      if (width === reported.width && height === reported.height) return;
      reported = { width, height };
      report(reported);
    });
  }

  scheduleMeasurement();
  const observer = new ResizeObserver(scheduleMeasurement);
  observer.observe(documentElement);
  observer.observe(body);
}
