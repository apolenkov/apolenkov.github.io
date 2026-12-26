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

// Tokenize the original source; comments and raw text blocks never join fragments of a tag.
// An unrecognized opening bracket is a malformed token, rather than text that can be removed.
const MARKUP_TOKEN =
  /<!--[\s\S]*?(?:-->|$)|<!doctype html>|<(style|title)>[\s\S]*?<\/\1>|<\/?([a-z][a-z0-9-]*)\b[^<>]*>|</gi;

// The fixed landing uses explicit closing tags. Track the ancestors of the cards rather than
// rejecting unrelated markup (for example, a hidden footer or a quoted attribute value).
const VOID_TAGS = new Set(["meta", "link"]);
const CARD_TAGS = new Set(["ul", "li", "a"]);
const CARD_CONTAINER = '<ul class="cards">';
const BLOCKED_ATTRIBUTES = new Set(["hidden", "inert"]);
const ATTRIBUTE = /\s+([^\s=/"'<>]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;

interface Scope {
  readonly name: string;
  readonly cards: boolean;
  readonly blocked: boolean;
}

const blockedByAttribute = (tag: string, name: string): boolean => {
  const source = tag.slice(name.length + 1, -1);
  const attributes = [...source.matchAll(ATTRIBUTE)];
  return (
    attributes
      .map((attribute) => attribute[0])
      .join("")
      .trim() !== source.trim() ||
    attributes.some((attribute) => BLOCKED_ATTRIBUTES.has((attribute[1] ?? "").toLowerCase()))
  );
};

const enterScope = (scopes: Scope[], tag: string, name: string): boolean => {
  const parent = scopes.at(-1);
  const cards = tag === CARD_CONTAINER || parent?.cards === true;
  const blocked = parent?.blocked === true || blockedByAttribute(tag, name);
  scopes.push({ name, cards, blocked });
  return !(cards && blocked && CARD_TAGS.has(name));
};

const usableCardScopes = (tags: readonly RegExpMatchArray[]): boolean => {
  const scopes: Scope[] = [];
  const valid = tags.every((token) => {
    const tag = token[0];
    const name = (token[2] ?? "").toLowerCase();
    if (tag.startsWith("</")) return scopes.pop()?.name === name;
    if (VOID_TAGS.has(name)) return true;
    return enterScope(scopes, tag, name);
  });
  return valid && scopes.length === 0;
};

const acceptedMarkup = (
  tokens: readonly RegExpMatchArray[],
  tags: readonly RegExpMatchArray[],
): boolean =>
  !tokens.some((token) => token[0] === "<") &&
  tags.every((token) => LANDING_TAGS.has((token[2] ?? "").toLowerCase())) &&
  usableCardScopes(tags);

const cardLinks = (html: string): string[][] => {
  const tokens = [...html.matchAll(MARKUP_TOKEN)];
  const tags = tokens.filter((token) => token[2] !== undefined);
  if (!acceptedMarkup(tokens, tags)) return [];
  const markup = tags.map((token) => token[0]).join("\n");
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
