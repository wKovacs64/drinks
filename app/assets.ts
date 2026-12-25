import { createAssetServer, type ScriptEntry } from "remix/assets";
import { loadConfig } from "remix/cli";
import { componentHmr } from "remix/component-hmr/assets";
import { getContext } from "remix/middleware/async-context";
import { createContextKey, type Middleware } from "remix/router";
import type { EntryComponent } from "remix/component";

const isDevelopment = process.env.NODE_ENV === "development";
const isHmr = isDevelopment && process.env.REMIX_NODE_HMR === "1";

const { assets: assetConfig } = await loadConfig();

if (!assetConfig) throw new Error("Missing Remix asset configuration");

export const hmrClientHref = isHmr ? `${assetConfig.basePath}/__remix_hmr/client.js` : undefined;

export const assets = createAssetServer({
  ...assetConfig,
  sourceMaps: process.env.NODE_ENV === "test" ? undefined : "external",
  watch: isDevelopment,
  minify: !isDevelopment,
  fingerprint: process.env.NODE_ENV === "production",
  hmr: isHmr
    ? {
        channel: async () => (await import("remix/node-hmr/runtime")).createBrowserHmrChannel(),
        moduleImporter: "remix/multiple-import-maps-polyfill",
      }
    : undefined,
  scripts: { loaders: isDevelopment ? [componentHmr()] : undefined },
  files: { extensions: [".woff2", ".jpg"] },
  onError: (error) => console.error("Remix asset compilation failed", error),
});

const scriptEntrySourceId = "app/actions/public/entry.ts";
const scriptEntryKey = createContextKey<ScriptEntry>();

// Resolved per request so watch and HMR pick up asset graph changes without a server restart.
export function loadScriptEntry(): Middleware<{ key: typeof scriptEntryKey; value: ScriptEntry }> {
  return async (context, next) => {
    context.set(scriptEntryKey, await assets.getScriptEntry(scriptEntrySourceId));

    return next();
  };
}

export function getScriptEntry() {
  return getContext().get(scriptEntryKey);
}

export const stylesheetHref = await assets.getHref("public/app.css");

export const lightFontHref = await assets.getHref(
  "public/fonts/source-sans-3-latin-300-normal.woff2",
);

export const preloadAfterPaintHref = await assets.getHref(
  "app/actions/public/preload-after-paint.ts",
);

const adminSourceUrl = new URL("actions/admin/", import.meta.url).href;

export const renderAssets: Pick<typeof assets, "getScriptEntry"> = {
  async getScriptEntry(sourceId) {
    const entry = await assets.getScriptEntry(sourceId);

    const keepsEagerHeadPreloads = sourceId.startsWith(adminSourceUrl);

    return keepsEagerHeadPreloads ? entry : { ...entry, preloads: [] };
  },
};

export function getModulePreloads(...entries: Pick<EntryComponent, "$entryId">[]) {
  return assets.getPreloads([
    scriptEntrySourceId,
    ...entries.map(({ $entryId }) => {
      const hashIndex = $entryId.lastIndexOf("#");

      return hashIndex === -1 ? $entryId : $entryId.slice(0, hashIndex);
    }),
  ]);
}
