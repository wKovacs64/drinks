import { defaultResolveFrame, run } from "remix/component";
import type * as MultipleImportMapsPolyfill from "remix/multiple-import-maps-polyfill";
import { supportsMultipleImportMaps } from "./import-map-support.ts";

type ModuleNamespace = Awaited<ReturnType<typeof MultipleImportMapsPolyfill.importModule>>;

type Component = (...args: never[]) => void;

function isModuleNamespace(value: unknown): value is ModuleNamespace {
  return typeof value === "object" && value !== null;
}

function isComponent(value: unknown): value is Component {
  return typeof value === "function";
}

async function fetchShowingServerErrorPages(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  const isPageRequest = init.method?.toLowerCase() !== "post" || response.redirected;

  // A failed POST stays with the form that sent it: a GET of its action would lose the form's state.
  if (response.status >= 500 && isPageRequest) window.location.assign(response.url);

  return response;
}

const app = run({
  resolveFrame: (src, options) =>
    defaultResolveFrame(src, options, { fetch: fetchShowingServerErrorPages }),
  async loadModule(moduleUrl, exportName) {
    const module: unknown = (await supportsMultipleImportMaps)
      ? await import(moduleUrl)
      : await (await import("remix/multiple-import-maps-polyfill")).importModule(moduleUrl);

    if (!isModuleNamespace(module)) throw new Error(`Unknown module: ${moduleUrl}`);

    const component = module[exportName];

    if (!isComponent(component)) throw new Error(`Unknown component: ${moduleUrl}#${exportName}`);

    return component;
  },
  async processClientEntryPreloads(preloads) {
    if (await supportsMultipleImportMaps) return preloads;
    const polyfill = await import("remix/multiple-import-maps-polyfill");

    if (await polyfill.detectMultipleImportMapSupport()) return preloads;
    await polyfill.preloadShim(preloads);

    return [];
  },
});

app.addEventListener("error", (event) => {
  console.error("Remix browser runtime failed", event.error);
});

await app.ready();

document.documentElement.dataset.remixReady = "true";
