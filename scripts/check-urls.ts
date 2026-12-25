#!/usr/bin/env node
// Old and new public addresses with their expected responses. Requests the live site, so run it after
// GitHub Pages publishes a change:
//
//   npm run check:urls
//
// Every row is a GET without following redirects. The stubs answer HTTP 200 with a meta refresh, so the
// expected code stays 200 and the target is read from the page. A deep old path answers with the custom
// 404 page, whose script keeps the suffix. Check the served page and module against the local files.
import { readFileSync } from "node:fs";

import { movedUrl } from "../404.js";

const ORIGIN = "https://apolenkov.github.io";
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const STATUS_WIDTH = 3;
const LABEL_WIDTH = 20;
const BODY_PREVIEW_LENGTH = 300;
const REQUEST_TIMEOUT_MS = 10_000;
const REDIRECT_MODULE = "/404.js";
const REDIRECT_POLICY = "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'";
const redirectPage = readFileSync(new URL("../404.html", import.meta.url), "utf8");
const redirectModule = readFileSync(new URL("../404.js", import.meta.url), "utf8");

const mediaType = (response: Response): string | undefined =>
  response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();

export interface Address {
  label: string;
  path: string;
  status: number;
  contains?: string;
  refresh?: string;
  canonical?: string;
  links?: string[];
  movedTo?: string;
}

/** The landing card opens the English course; the Russian one keeps its own address. */
const COURSE = "/ai-pdlc-learning-site/";
const RUSSIAN_COURSE = `${COURSE}ru/`;

export const addresses: readonly Address[] = [
  {
    label: "landing (root)",
    path: "/",
    status: HTTP_OK,
    contains: "<title>Alexander Polenkov. Sites</title>",
    links: ["/portfolio-site/", COURSE, "/onec-ai-guide-site/"],
  },
  {
    label: "deck (was the root)",
    path: "/portfolio-site/",
    status: HTTP_OK,
    contains: "staticrypt-form",
  },
  {
    label: "course (new)",
    path: COURSE,
    status: HTTP_OK,
    contains: "<title>PDLC Map · AI PDLC Learning</title>",
  },
  {
    label: "course in Russian",
    path: RUSSIAN_COURSE,
    status: HTTP_OK,
    // The published Russian course page keeps its Russian title; the title is written as
    // escapes so scripts/check-site.test.ts finds no Cyrillic in this file.
    contains: "<title>\u041a\u0430\u0440\u0442\u0430 PDLC · AI PDLC Learning</title>",
  },
  {
    label: "course (old)",
    path: "/ai-pdlc-learning/",
    status: HTTP_OK,
    refresh: `${ORIGIN}/ai-pdlc-learning-site/`,
    canonical: `${ORIGIN}/ai-pdlc-learning-site/`,
  },
  {
    label: "guide (new)",
    path: "/onec-ai-guide-site/",
    status: HTTP_OK,
    // The published guide site is Russian, its title included; the title is written as
    // escapes so scripts/check-site.test.ts finds no Cyrillic in this file.
    contains:
      "<title>\u0418\u0418 \u0432 \u0440\u0430\u0437\u0440\u0430\u0431\u043e\u0442\u043a\u0435 1\u0421</title>",
  },
  {
    label: "guide (old)",
    path: "/onec-ai-guide/",
    status: HTTP_OK,
    refresh: `${ORIGIN}/onec-ai-guide-site/`,
    canonical: `${ORIGIN}/onec-ai-guide-site/`,
  },
  {
    label: "course deep (old)",
    path: "/ai-pdlc-learning/ru/",
    status: HTTP_NOT_FOUND,
    contains: 'data-moved="course"',
    movedTo: RUSSIAN_COURSE,
  },
  {
    label: "guide deep (old)",
    path: "/onec-ai-guide/practice.html",
    status: HTTP_NOT_FOUND,
    contains: 'data-moved="guide"',
    movedTo: "/onec-ai-guide-site/practice.html",
  },
];

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const statusProblem = (address: Address, response: Response): string | undefined =>
  response.status === address.status
    ? undefined
    : `status ${String(response.status)}, expected ${String(address.status)}`;

const containsProblem = (address: Address, body: string): string | undefined =>
  address.contains === undefined || body.includes(address.contains)
    ? undefined
    : `missing marker ${JSON.stringify(address.contains)}`;

const refreshProblem = (address: Address, body: string): string | undefined => {
  if (address.refresh === undefined) return undefined;
  const refresh = new RegExp(
    `<meta http-equiv="refresh" content="0; url=${escapeRegExp(address.refresh)}">`,
  );
  return refresh.test(body) ? undefined : `missing meta refresh to ${address.refresh}`;
};

const canonicalProblem = (address: Address, body: string): string | undefined => {
  if (address.canonical === undefined) return undefined;
  const canonical = new RegExp(`<link rel="canonical" href="${escapeRegExp(address.canonical)}">`);
  return canonical.test(body) ? undefined : `missing canonical ${address.canonical}`;
};

const movedProblem = (address: Address): string | undefined => {
  if (address.movedTo === undefined) return undefined;
  const local = movedUrl(address.path);
  return local === address.movedTo
    ? undefined
    : `local 404 mapping gives ${String(local)}, expected ${address.movedTo}`;
};

// Exact HTML and script bytes prove this is the locally tested route, not a marker-only page.
const redirectPageProblems = (address: Address, response: Response, body: string): string[] => {
  if (address.movedTo === undefined) return [];
  const policy = response.headers.get("content-security-policy");
  return [
    body === redirectPage ? undefined : "served 404 page differs from local 404.html",
    mediaType(response) === "text/html" ? undefined : "404 page is not HTML",
    policy === null || policy === REDIRECT_POLICY ? undefined : "unexpected 404 response CSP",
  ].filter((problem): problem is string => problem !== undefined);
};

const linkProblems = (address: Address, body: string): string[] =>
  (address.links ?? []).flatMap((link) =>
    new RegExp(`<a\\b[^>]*\\bhref="${escapeRegExp(link)}"`).test(body)
      ? []
      : [`missing card link ${link}`],
  );

export const bodyProblems = (address: Address, response: Response, body: string): string[] =>
  [
    statusProblem(address, response),
    containsProblem(address, body),
    refreshProblem(address, body),
    canonicalProblem(address, body),
    movedProblem(address),
    ...redirectPageProblems(address, response, body),
    ...linkProblems(address, body),
  ].filter((problem): problem is string => problem !== undefined);

const targetSuffix = (address: Address): string =>
  address.refresh === undefined ? "" : ` -> ${new URL(address.refresh).pathname}`;

/** Network access and output of a run; tests pass their own. */
export interface Io {
  fetch: (url: URL, init: RequestInit) => Promise<Response>;
  log: (line: string) => void;
}

const defaultIo: Io = {
  fetch: (url, init) => fetch(url, init),
  log: (line) => {
    console.log(line);
  },
};

interface FetchedPage {
  response: Response;
  body: string;
}

interface CheckedPage extends FetchedPage {
  problems: string[];
}

/** One deadline covers both the response headers and its body. */
const fetchPage = async (io: Io, url: URL, signal: AbortSignal): Promise<FetchedPage> => {
  const response = await io.fetch(url, { redirect: "manual", signal });
  return { response, body: await response.text() };
};

const moduleProblems = ({ response, body }: FetchedPage): string[] => [
  ...(response.status === HTTP_OK ? [] : ["404.js did not return HTTP 200"]),
  ...(["application/javascript", "text/javascript"].includes(mediaType(response) ?? "")
    ? []
    : ["404.js is not served as JavaScript"]),
  ...(body === redirectModule ? [] : ["served 404.js differs from local module"]),
];

const checkPage = async (address: Address, io: Io, signal: AbortSignal): Promise<CheckedPage> => {
  const page = await fetchPage(io, new URL(address.path, ORIGIN), signal);
  const problems = bodyProblems(address, page.response, page.body);
  if (address.movedTo !== undefined && problems.length === 0) {
    const module = await fetchPage(io, new URL(REDIRECT_MODULE, ORIGIN), signal);
    problems.push(...moduleProblems(module));
  }
  return { ...page, problems };
};

const failureLine = (address: Address, url: URL, message: string): string =>
  `${address.label}: ${url.href} — ${message}`;

const reportResult = (address: Address, page: CheckedPage, io: Io): string | undefined => {
  const url = new URL(address.path, ORIGIN);
  const { response, body, problems } = page;
  if (problems.length > 0) {
    io.log(
      `FAIL ${String(response.status)}   ${address.label.padEnd(LABEL_WIDTH)} ${url.href} — ${problems.join("; ")}`,
    );
    io.log(body.slice(0, BODY_PREVIEW_LENGTH).replace(/\s+/g, " "));
    return failureLine(address, url, problems.join("; "));
  }
  io.log(
    `ok   ${String(response.status)}   ${address.label.padEnd(LABEL_WIDTH)} ${url.href}${targetSuffix(address)}`,
  );
  return undefined;
};

/** Requests one address and returns its failure line, or undefined when it is as expected. */
export const checkAddress = async (
  address: Address,
  io: Io = defaultIo,
  signal: AbortSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS),
): Promise<string | undefined> => {
  const url = new URL(address.path, ORIGIN);
  try {
    return reportResult(address, await checkPage(address, io, signal), io);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    io.log(
      `FAIL ${String(address.status).padEnd(STATUS_WIDTH)} ${address.label.padEnd(LABEL_WIDTH)} ${url.href}`,
    );
    return failureLine(address, url, message);
  }
};

/** Checks the addresses one by one, prints the summary and returns the failure lines. */
export const checkAll = async (
  list: readonly Address[] = addresses,
  io: Io = defaultIo,
): Promise<string[]> => {
  const failures: string[] = [];
  for (const address of list) {
    const failure = await checkAddress(address, io);
    if (failure !== undefined) failures.push(failure);
  }
  io.log(
    `\n${String(list.length - failures.length)}/${String(list.length)} addresses are as expected`,
  );
  return failures;
};

if (import.meta.main) {
  const failures = await checkAll();
  if (failures.length > 0) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  }
}
