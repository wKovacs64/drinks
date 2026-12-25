import { AppBridge, PostMessageTransport } from "@modelcontextprotocol/ext-apps/app-bridge";
import type { McpUiToolResultNotification } from "@modelcontextprotocol/ext-apps";

async function showCardInAppBridge({
  html,
  toolResult,
}: {
  html: string;
  toolResult: McpUiToolResultNotification["params"];
}) {
  const iframe = document.createElement("iframe");
  iframe.title = "Drink card";
  iframe.style.cssText = "width:100%;border:0";
  iframe.setAttribute("sandbox", "allow-scripts");
  document.body.replaceChildren(iframe);

  if (!iframe.contentWindow) throw new Error("Missing card frame");
  const bridge = new AppBridge(null, { name: "test-host", version: "1.0.0" }, { openLinks: {} });
  const openedLinks: string[] = [];

  const initialized = new Promise((resolve) => {
    bridge.addEventListener("initialized", resolve);
  });

  bridge.addEventListener("sizechange", ({ height }) => {
    iframe.style.height = `${height}px`;
  });
  bridge.onopenlink = async ({ url }) => {
    openedLinks.push(url);

    return {};
  };

  await bridge.connect(new PostMessageTransport(iframe.contentWindow, iframe.contentWindow));
  iframe.srcdoc = html;
  await initialized;
  await bridge.sendToolResult(toolResult);

  return {
    app: bridge.getAppVersion(),
    openedLinks,
    ping: () => bridge.request({ method: "ping" }),
    teardown: () => bridge.teardownResource({}),
  };
}

window.showCardInAppBridge = showCardInAppBridge;

export type ShowCardInAppBridge = typeof showCardInAppBridge;
