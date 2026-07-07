export type OgChild = OgNode | string | Array<OgNode | string>;

export interface OgNode {
  type: string;
  props: Record<string, unknown> & {
    style?: Record<string, unknown>;
    children?: OgChild;
  };
}

export function el(
  type: string,
  style: Record<string, unknown>,
  children?: OgChild,
): OgNode {
  return { type, props: { style, children } };
}

const PAGE_STYLE = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: "72px 80px",
  backgroundColor: "#09090b",
  backgroundImage: "radial-gradient(circle at 20% 0%, #27272a 0%, #09090b 55%)",
  color: "#fafafa",
  fontFamily: "Inter",
} as const;

export interface SiteCardProps {
  siteName: string;
  tagline: string;
  url: string;
}

/** Default site-wide card: brand name, tagline, URL footer. */
export function siteCard({ siteName, tagline, url }: SiteCardProps): OgNode {
  return el("div", PAGE_STYLE, [
    el(
      "div",
      { display: "flex", flexDirection: "column", gap: "24px", marginTop: "60px" },
      [
        el(
          "div",
          { fontSize: "84px", fontWeight: 700, letterSpacing: "-0.03em" },
          siteName,
        ),
        el(
          "div",
          { fontSize: "36px", color: "#a1a1aa", lineHeight: 1.35 },
          tagline,
        ),
      ],
    ),
    el("div", { fontSize: "28px", color: "#71717a" }, url.replace(/^https?:\/\//, "")),
  ]);
}

export interface ArticleCardProps {
  kicker: string;
  title: string;
  meta: string;
  siteName: string;
}

/** Article/term card: kicker label, big title, meta line, brand footer. */
export function articleCard({ kicker, title, meta, siteName }: ArticleCardProps): OgNode {
  return el("div", PAGE_STYLE, [
    el("div", { display: "flex", flexDirection: "column", gap: "28px" }, [
      el(
        "div",
        {
          fontSize: "26px",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.14em",
          color: "#818cf8",
        },
        kicker,
      ),
      el(
        "div",
        {
          fontSize: title.length > 60 ? "56px" : "68px",
          fontWeight: 700,
          letterSpacing: "-0.02em",
          lineHeight: 1.12,
        },
        title,
      ),
      el("div", { fontSize: "30px", color: "#a1a1aa" }, meta),
    ]),
    el(
      "div",
      { display: "flex", justifyContent: "space-between", fontSize: "28px", color: "#71717a" },
      [el("div", { fontWeight: 700, color: "#fafafa" }, siteName), el("div", {}, "")],
    ),
  ]);
}
