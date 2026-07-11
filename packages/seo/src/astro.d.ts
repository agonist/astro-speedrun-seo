// Plain tsc cannot parse .astro files imported by the behavior tests. The
// Astro language server provides richer editor types; the component factory is
// sufficient for this package's TypeScript gate.
declare module "*.astro" {
  import type { AstroComponentFactory } from "astro/runtime/server/index.js"
  const component: AstroComponentFactory
  export default component
}
