import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import type { Resvg as ResvgType } from "@resvg/resvg-js"
import satori from "satori"
import type { OgNode } from "./template"

export const OG_WIDTH = 1200
export const OG_HEIGHT = 630

const require = createRequire(import.meta.url)

interface FontEntry {
  name: string
  data: Buffer
  weight: 400 | 700
  style: "normal"
}

let fontsPromise: Promise<FontEntry[]> | undefined

// Static (non-variable) woff files: satori supports neither woff2 nor variable
// fonts, hence @fontsource/inter here instead of @fontsource-variable/inter.
function loadFonts(): Promise<FontEntry[]> {
  fontsPromise ??= Promise.all([
    readFile(
      require.resolve("@fontsource/inter/files/inter-latin-400-normal.woff")
    ),
    readFile(
      require.resolve("@fontsource/inter/files/inter-latin-700-normal.woff")
    ),
  ]).then(([regular, bold]) => [
    {
      name: "Inter",
      data: regular,
      weight: 400 as const,
      style: "normal" as const,
    },
    {
      name: "Inter",
      data: bold,
      weight: 700 as const,
      style: "normal" as const,
    },
  ])
  return fontsPromise
}

export async function renderOgImage(node: OgNode): Promise<Response> {
  // @resvg/resvg-js ships a native .node addon that Astro's prerender bundle
  // cannot handle: a static import fails with Rollup parsing the binary
  // ("Unexpected character '�'") even with vite.ssr.external, because
  // Astro bundles all deps into the static entrypoints. Loading it via
  // createRequire keeps it out of the bundle and needs no Vite config.
  // satori is pure JS and bundles fine as a static import.
  const { Resvg } = require("@resvg/resvg-js") as { Resvg: typeof ResvgType }
  const svg = await satori(node as unknown as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: await loadFonts(),
  })
  const png = new Resvg(svg).render().asPng()
  // In static output only the body is written to disk; the headers matter
  // only if the endpoint is ever served on demand (server/hybrid output).
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
