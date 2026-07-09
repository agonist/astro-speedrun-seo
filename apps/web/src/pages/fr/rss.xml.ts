import type { APIContext } from "astro"
import { localeFeed } from "../../lib/feed"

export function GET(context: APIContext) {
  return localeFeed("fr", context)
}
