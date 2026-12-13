#!/usr/bin/env node
// Old and new public addresses after the repository renames. Run after the coordinator renames
// ai-pdlc-learning and onec-ai-guide and creates portfolio-site:
//
//   node scripts/check-urls.ts
//
// Every row is a GET without following redirects. The stubs answer HTTP 200 with a meta refresh, so the
// expected code stays 200 and the target is read from the page. A deep old path answers with the custom
// 404 page, whose script keeps the suffix; the same mapping is checked locally before the request.
const ORIGIN = 'https://apolenkov.github.io';

import { movedUrl } from '../404.js';

type Address = {
  label: string;
  path: string;
  status: number;
  contains?: string;
  refresh?: string;
  canonical?: string;
  links?: string[];
  movedTo?: string;
};

const addresses: Address[] = [
  {
    label: 'landing (root)',
    path: '/',
    status: 200,
    contains: '<title>Александр Поленков. Сайты</title>',
    links: ['/portfolio-site/', '/ai-pdlc-learning-site/', '/onec-ai-guide-site/'],
  },
  {
    label: 'deck (was the root)',
    path: '/portfolio-site/',
    status: 200,
    contains: 'staticrypt-form',
  },
  {
    label: 'article (new)',
    path: '/portfolio-site/open-source/',
    status: 200,
    contains: '<h1>Как я веду open source</h1>',
    canonical: `${ORIGIN}/portfolio-site/open-source/`,
  },
  {
    label: 'article (old)',
    path: '/open-source/',
    status: 200,
    refresh: `${ORIGIN}/portfolio-site/open-source/`,
    canonical: `${ORIGIN}/portfolio-site/open-source/`,
  },
  {
    label: 'course (new)',
    path: '/ai-pdlc-learning-site/',
    status: 200,
    contains: '<title>PDLC Map · AI PDLC Learning</title>',
  },
  {
    label: 'course (old)',
    path: '/ai-pdlc-learning/',
    status: 200,
    refresh: `${ORIGIN}/ai-pdlc-learning-site/`,
    canonical: `${ORIGIN}/ai-pdlc-learning-site/`,
  },
  {
    label: 'guide (new)',
    path: '/onec-ai-guide-site/',
    status: 200,
    contains: '<title>ИИ в разработке 1С: обзор процесса и инструментов</title>',
  },
  {
    label: 'guide (old)',
    path: '/onec-ai-guide/',
    status: 200,
    refresh: `${ORIGIN}/onec-ai-guide-site/`,
    canonical: `${ORIGIN}/onec-ai-guide-site/`,
  },
  {
    label: 'course deep (old)',
    path: '/ai-pdlc-learning/ru/',
    status: 404,
    contains: 'data-moved="course"',
    movedTo: '/ai-pdlc-learning-site/ru/',
  },
  {
    label: 'guide deep (old)',
    path: '/onec-ai-guide/practice.html',
    status: 404,
    contains: 'data-moved="guide"',
    movedTo: '/onec-ai-guide-site/practice.html',
  },
];

const failures: string[] = [];

for (const address of addresses) {
  const url = new URL(address.path, ORIGIN);
  let response: Response;
  try {
    response = await fetch(url, { redirect: 'manual' });
  } catch (error) {
    failures.push(`${address.label}: ${url} — ${error instanceof Error ? error.message : error}`);
    console.log(`FAIL ${String(address.status).padEnd(3)} ${address.label.padEnd(20)} ${url}`);
    continue;
  }
  const body = await response.text();
  const problems: string[] = [];
  if (response.status !== address.status)
    problems.push(`status ${response.status}, expected ${address.status}`);
  if (address.contains && !body.includes(address.contains))
    problems.push(`missing marker ${JSON.stringify(address.contains)}`);
  if (address.refresh) {
    const refresh = new RegExp(
      `<meta http-equiv="refresh" content="0; url=${address.refresh.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`,
    );
    if (!refresh.test(body)) problems.push(`missing meta refresh to ${address.refresh}`);
  }
  if (address.canonical) {
    const canonical = new RegExp(
      `<link rel="canonical" href="${address.canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`,
    );
    if (!canonical.test(body)) problems.push(`missing canonical ${address.canonical}`);
  }
  if (address.movedTo && movedUrl(address.path) !== address.movedTo)
    problems.push(`local 404 mapping gives ${movedUrl(address.path)}, expected ${address.movedTo}`);
  for (const link of address.links ?? [])
    if (!new RegExp(`<a\\b[^>]*\\bhref="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(body))
      problems.push(`missing card link ${link}`);
  if (problems.length) {
    failures.push(`${address.label}: ${url} — ${problems.join('; ')}`);
    console.log(`FAIL ${response.status}   ${address.label.padEnd(20)} ${url} — ${problems.join('; ')}`);
    console.log(body.slice(0, 300).replace(/\s+/g, ' '));
  } else {
    const target = address.refresh ? ` -> ${new URL(address.refresh).pathname}` : '';
    console.log(`ok   ${response.status}   ${address.label.padEnd(20)} ${url}${target}`);
  }
}

console.log(`\n${addresses.length - failures.length}/${addresses.length} addresses are as expected`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
