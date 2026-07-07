import type { APIRoute } from "astro";
import { renderOgImage } from "./render";
import type { OgNode } from "./template";

export interface OgPath<P> {
  params: Record<string, string | undefined>;
  props: P;
}

export interface OgEndpointOptions<P> {
  /** Enumerate every image to prerender (same shape as getStaticPaths results). */
  paths: () => Array<OgPath<P>> | Promise<Array<OgPath<P>>>;
  /** Build the satori node tree for one image. */
  template: (props: P) => OgNode;
}

/**
 * Factory for statically prerendered OG image endpoints.
 * Usage in a route file like `src/pages/og/blog/[...id].png.ts`:
 *   export const { getStaticPaths, GET } = createOgImageEndpoint({ paths, template });
 * In `server`/`hybrid` output, also add `export const prerender = true;` (implicit in static output).
 */
export function createOgImageEndpoint<P>(options: OgEndpointOptions<P>): {
  getStaticPaths: () => Array<OgPath<P>> | Promise<Array<OgPath<P>>>;
  GET: APIRoute;
} {
  return {
    getStaticPaths: () => options.paths(),
    GET: ({ props }) => renderOgImage(options.template(props as P)),
  };
}
