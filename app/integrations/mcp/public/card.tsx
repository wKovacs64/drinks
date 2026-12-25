import { createRoot, on, unsafeHTML } from "remix/component";
import { parseSafe } from "remix/data-schema";
import { DrinkSummary } from "#/app/ui/drinks/drink-summary.tsx";
import { connectToHost } from "#/app/integrations/mcp/public/host-bridge.ts";
import { cardResultSchema } from "#/app/integrations/mcp/public/recipe.ts";

const container = document.getElementById("card");

if (!container) throw new Error("Missing Drink card container");

const root = createRoot(container);

const host = connectToHost({ toolResult: renderDrinks, teardown: () => root.dispose() });

function renderDrinks(result: { isError?: boolean; _meta?: unknown }) {
  const parsed = parseSafe(cardResultSchema, result["_meta"]);

  if (result.isError === true || !parsed.success) {
    root.render(null);

    return;
  }

  root.render(
    parsed.value.drinks.map((drink, index) => (
      <article
        key={drink.slug}
        className="border-burnt-orange text-maroon border-4 border-double bg-gray-100 wrap-break-word"
        mix={on("click", async (event) => {
          const link = event.target instanceof Element ? event.target.closest("a[href]") : null;

          if (!(link instanceof HTMLAnchorElement)) return;
          const href = link.getAttribute("href");

          if (href === null) return;
          event.preventDefault();

          const navigation = await host.openLink(new URL(href, drink.sourceUrl).href);

          if (navigation.isError === true) console.error("Host declined Drink link");
        })}
      >
        <a
          className="focus-visible:outline-maroon block focus-visible:outline-3 focus-visible:outline-offset-2 active:bg-gray-200"
          href={drink.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${drink.title} on drinks.fyi`}
        >
          <DrinkSummary
            drink={{ ...drink, image: { url: drink.imageUrl, blurDataUrl: "" } }}
            variant="compact"
            priority={index === 0}
          />
        </a>
        {drink.notes ? (
          <div
            className="border-burnt-orange [&_a]:active:text-burnt-orange border-bs border-dotted p-4 text-base leading-normal [&_a]:underline [&_a]:focus-visible:outline-3 [&_a]:focus-visible:outline-offset-2 [&_h2]:text-xl [&_h3]:text-lg [&_li+li]:mbs-2 [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5 [&>*]:my-0 [&>*+*]:mbs-4"
            innerHTML={unsafeHTML(drink.notes)}
          />
        ) : null}
      </article>
    )),
  );
}
