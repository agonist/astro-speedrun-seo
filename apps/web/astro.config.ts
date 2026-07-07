import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { SITE } from "./src/site.config";

export default defineConfig({
  site: SITE.url,
  i18n: {
    defaultLocale: "en",
    locales: ["en", "fr"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    react(),
    mdx(),
    sitemap({
      i18n: {
        defaultLocale: "en",
        locales: { en: "en", fr: "fr" },
      },
    }),
  ],
  vite: {
    plugins: [
      tailwindcss(),
      {
        // Prevent Rollup/Vite from trying to parse native .node binaries.
        name: "native-addon-stub",
        enforce: "pre",
        load(id) {
          if (id.endsWith(".node")) {
            // Return a stub that uses dynamic require at runtime.
            return `
import { createRequire } from 'node:module';
const _require = createRequire(import.meta.url);
const _mod = _require(${JSON.stringify(id)});
export default _mod;
`;
          }
          return null;
        },
      },
    ],
    ssr: {
      external: ["@resvg/resvg-js", "satori"],
    },
    optimizeDeps: {
      exclude: ["@resvg/resvg-js", "satori"],
    },
  },
});
