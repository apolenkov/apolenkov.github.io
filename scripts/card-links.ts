// The landing is a small fixed HTML page, not arbitrary HTML. Accept its declared card markup
// and fail closed for other shapes, rather than treating text or comment markers as links.
export const visibleMarkup = (html: string): string => html.replace(/<!--[\s\S]*?(?:-->|$)/g, "");

const linksInCard = (card: string): string[] => {
  const links = [...card.matchAll(/<a href="([^"]+)"(?: aria-label="[^"]*")?>/g)];
  const starts = [...card.matchAll(/<a\b/gi)];
  const ends = [...card.matchAll(/<\/a>/gi)];
  return links.length === starts.length && links.length === ends.length
    ? links.map((match) => match[1] ?? "")
    : [];
};

// Only ordinary tags used by the landing are accepted. Raw or inert markup cannot hide cards.
const LANDING_TAGS = new Set([
  "html",
  "head",
  "meta",
  "link",
  "body",
  "main",
  "p",
  "h1",
  "h2",
  "ul",
  "li",
  "span",
  "a",
  "footer",
]);

const cardLinks = (html: string): string[][] => {
  const markup = visibleMarkup(html).replace(/<(style|title)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const tags = [...markup.matchAll(/<\/?([a-z][a-z0-9-]*)\b/gi)];
  if (!tags.every((tag) => LANDING_TAGS.has((tag[1] ?? "").toLowerCase()))) return [];
  const lists = [...markup.matchAll(/<ul class="cards">([\s\S]*?)<\/ul>/g)];
  if (lists.length !== 1) return [];
  const list = lists[0]?.[1] ?? "";
  const cards = [...list.matchAll(/<li class="card">([\s\S]*?)<\/li>/g)];
  const starts = [...markup.matchAll(/<li\b/gi)];
  const ends = [...markup.matchAll(/<\/li>/gi)];
  return cards.length === starts.length && cards.length === ends.length
    ? cards.map((match) => linksInCard(match[1] ?? ""))
    : [];
};

/** Check the number and order of actual cards, with one real link in each card. */
export const cardLinkProblems = (html: string, expected: readonly string[]): string[] => {
  const actual = cardLinks(html);
  const found = actual.flat();
  const exact =
    actual.length === expected.length &&
    actual.every((links, index) => links.length === 1 && links[0] === expected[index]);
  return [
    ...expected.filter((link) => !found.includes(link)).map((link) => `missing card link ${link}`),
    ...(exact ? [] : [`expected exactly these cards in order: ${expected.join(", ")}`]),
  ];
};
