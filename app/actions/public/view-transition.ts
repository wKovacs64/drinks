import { defaultResolveFrame, type ResolveFrame } from "remix/component";

/**
 * How long the old page stays frozen while the destination's photo decodes. A photo that misses it
 * shows its blurred placeholder after the morph until it loads.
 */
const imageDecodeTimeoutMs = 500;

/**
 * Wraps top-frame navigations in a same-document view transition, so elements sharing a
 * `view-transition-name` (such as a Drink's photo) morph between pages. Reloads and reduced-motion
 * users commit immediately. See the "Wrapping Frame Commits" section of the Remix component README.
 */
export const resolveFrameWithViewTransition: ResolveFrame = (src, options) => {
  const animate =
    !options?.target &&
    options?.navigationType !== undefined &&
    options.navigationType !== "reload";

  return defaultResolveFrame(src, options, {
    async commit(commitFrame, { signal }) {
      if (
        !animate ||
        !("startViewTransition" in document) ||
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        signal.aborted
      ) {
        return commitFrame();
      }

      const viewTransition = document.startViewTransition(async () => {
        await commitFrame();

        if (signal.aborted) return;
        await decodeViewTransitionImages();
      });

      const skip = () => viewTransition.skipTransition();

      signal.addEventListener("abort", skip, { once: true });
      void viewTransition.ready.catch(() => undefined);

      try {
        await viewTransition.finished;
      } finally {
        signal.removeEventListener("abort", skip);
      }
    },
  });
};

function decodeViewTransitionImages() {
  const images = document.querySelectorAll<HTMLImageElement>("[data-view-transition-image] img");

  return Promise.race([
    Promise.allSettled(Array.from(images, (image) => image.decode())),
    new Promise((resolve) => setTimeout(resolve, imageDecodeTimeoutMs)),
  ]);
}
