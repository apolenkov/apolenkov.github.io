#!/usr/bin/env node
// Old and new public addresses after the repository renames. Run after the coordinator renames
// ai-pdlc-learning and onec-ai-guide and creates portfolio-site:
//
//   node scripts/check-urls.ts
//
// Every row is a GET without following redirects. The stubs answer HTTP 200 with a meta refresh, so the
// expected code stays 200 and the target is read from the page. A deep old path answers with the custom
// 404 page, whose script keeps the suffix; the same mapping is checked locally before the request.
import { movedUrl } from "../404.js";

const ORIGIN = "https://apolenkov.github.io";
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const STATUS_WIDTH = 3;
const LABEL_WIDTH = 20;
const BODY_PREVIEW_LENGTH = 300;

interface Address {
  label: string;
  path: string;
  status: number;
  contains?: string;
  refresh?: string;
  canonical?: string;
  links?: string[];
  movedTo?: string;
}

const addresses: Address[] = [
  {
    label: "landing (root)",
    path: "/",
    status: HTTP_OK,
    contains: "<title>Александр Поленков. Сайты</title>",
    links: ["/portfolio-site/", "/ai-pdlc-learning-site/", "/onec-ai-guide-site/"],
  },
  {
    label: "deck (was the root)",
    path: "/portfolio-site/",
    status: HTTP_OK,
    contains: "staticrypt-form",
  },
  {
    label: "article (new)",
    path: "/portfolio-site/open-source/",
    status: HTTP_OK,
    contains: "<h1>Как я веду open source</h1>",
    canonical: `${ORIGIN}/portfolio-site/open-source/`,
  },
  {
    label: "article (old)",
    path: "/open-source/",
    status: HTTP_OK,
    refresh: `${ORIGIN}/portfolio-site/open-source/`,
    canonical: `${ORIGIN}/portfolio-site/open-source/`,
  },
  {
    label: "course (new)",
    path: "/ai-pdlc-learning-site/",
    status: HTTP_OK,
    contains: "<title>PDLC Map · AI PDLC Learning</title>",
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
    contains: "<title>ИИ в разработке 1С: обзор процесса и инструментов</title>",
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
    movedTo: "/ai-pdlc-learning-site/ru/",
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

const linkProblems = (address: Address, body: string): string[] =>
  (address.links ?? []).flatMap((link) =>
    new RegExp(`<a\\b[^>]*\\bhref="${escapeRegExp(link)}"`).test(body)
      ? []
      : [`missing card link ${link}`],
  );

const bodyProblems = (address: Address, response: Response, body: string): string[] =>
  [
    statusProblem(address, response),
    containsProblem(address, body),
    refreshProblem(address, body),
    canonicalProblem(address, body),
    movedProblem(address),
    ...linkProblems(address, body),
  ].filter((problem): problem is string => problem !== undefined);

const targetSuffix = (address: Address): string =>
  address.refresh === undefined ? "" : ` -> ${new URL(address.refresh).pathname}`;

const checkAddress = async (address: Address): Promise<string | undefined> => {
  const url = new URL(address.path, ORIGIN);
  let response: Response;
  try {
    response = await fetch(url, { redirect: "manual" });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.log(
      `FAIL ${String(address.status).padEnd(STATUS_WIDTH)} ${address.label.padEnd(LABEL_WIDTH)} ${url.href}`,
    );
    return `${address.label}: ${url.href} — ${message}`;
  }
  const body = await response.text();
  const problems = bodyProblems(address, response, body);
  if (problems.length > 0) {
    console.log(
      `FAIL ${String(response.status)}   ${address.label.padEnd(LABEL_WIDTH)} ${url.href} — ${problems.join("; ")}`,
    );
    console.log(body.slice(0, BODY_PREVIEW_LENGTH).replace(/\s+/g, " "));
    return `${address.label}: ${url.href} — ${problems.join("; ")}`;
  }
  console.log(
    `ok   ${String(response.status)}   ${address.label.padEnd(LABEL_WIDTH)} ${url.href}${targetSuffix(address)}`,
  );
  return undefined;
};

const failures: string[] = [];

for (const address of addresses) {
  const failure = await checkAddress(address);
  if (failure !== undefined) failures.push(failure);
}

console.log(
  `\n${String(addresses.length - failures.length)}/${String(addresses.length)} addresses are as expected`,
);
if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
}
