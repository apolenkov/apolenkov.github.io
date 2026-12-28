// Unit tests of the address check: expected pages pass, every kind of mismatch is reported.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  type Address,
  addresses,
  bodyProblems,
  checkAddress,
  checkAll,
  type Io,
} from "./check-urls.ts";

const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const HTTP_MOVED = 301;
const actualRedirectPage = readFileSync(new URL("../404.html", import.meta.url), "utf8");
const actualRedirectModule = readFileSync(new URL("../404.js", import.meta.url), "utf8");

const cardsFor = (links: readonly string[]): string =>
  `<ul class="cards">${links.map((link) => `<li class="card"><a href="${link}">card</a></li>`).join("")}</ul>`;

/** A page body that carries every marker the address expects. */
const ordinaryBody = (address: Address): string =>
  [
    address.contains ?? "",
    address.refresh === undefined
      ? ""
      : `<meta http-equiv="refresh" content="0; url=${address.refresh}">`,
    address.canonical === undefined ? "" : `<link rel="canonical" href="${address.canonical}">`,
    ...(address.links === undefined ? [] : [cardsFor(address.links)]),
  ].join("\n");

const bodyFor = (address: Address): string =>
  address.movedTo !== undefined ? actualRedirectPage : ordinaryBody(address);

const pageFor = (address: Address): Response =>
  new Response(bodyFor(address), {
    status: address.status,
    headers: { "Content-Type": "text/html" },
  });

/** An Io that answers from a table of paths and keeps the printed lines. */
const fakeIo = (pages: Map<string, () => Response>): Io & { lines: string[] } => {
  const lines: string[] = [];
  return {
    lines,
    fetch: (url) => {
      const page = pages.get(url.pathname);
      return page === undefined
        ? Promise.reject(new Error(`no page for ${url.pathname}`))
        : Promise.resolve(page());
    },
    log: (line) => {
      lines.push(line);
    },
  };
};

const sitePages = (): Map<string, () => Response> => {
  const pages = new Map(addresses.map((address) => [address.path, () => pageFor(address)]));
  pages.set(
    "/404.js",
    () => new Response(actualRedirectModule, { headers: { "Content-Type": "text/javascript" } }),
  );
  return pages;
};

const find = (label: string): Address => {
  const address = addresses.find((item) => item.label === label);
  assert.ok(address, `address ${label} exists`);
  return address;
};

test("every address finds no problem in the page it expects", () => {
  for (const address of addresses) {
    assert.deepEqual(bodyProblems(address, pageFor(address), bodyFor(address)), [], address.label);
  }
});

test("a wrong status code is reported with both codes", () => {
  const address = find("landing (root)");
  const response = new Response("", { status: HTTP_MOVED });
  assert.ok(bodyProblems(address, response, bodyFor(address)).includes("status 301, expected 200"));
});

test("a missing marker, refresh, canonical link and card link are each reported", () => {
  const landing = find("landing (root)");
  const stub = find("course (old)");
  const ok = new Response("", { status: HTTP_OK });
  assert.deepEqual(bodyProblems(landing, ok, ""), [
    `missing marker ${JSON.stringify(landing.contains)}`,
    "missing card link /portfolio-site/",
    "missing card link /ai-pdlc-learning-site/",
    "missing card link /onec-ai-guide-site/",
    "expected exactly these cards in order: /portfolio-site/, /ai-pdlc-learning-site/, /onec-ai-guide-site/",
  ]);
  assert.deepEqual(bodyProblems(stub, ok, ""), [
    `missing meta refresh to ${String(stub.refresh)}`,
    `missing canonical ${String(stub.canonical)}`,
  ]);
});

test("a refresh to another address does not pass as the expected one", () => {
  const stub = find("guide (old)");
  const body = bodyFor(stub).replace("onec-ai-guide-site/", "elsewhere/");
  const problems = bodyProblems(stub, pageFor(stub), body);
  assert.ok(problems.includes(`missing meta refresh to ${String(stub.refresh)}`));
});

test("deep old paths map to the new site the same way as the 404 page", () => {
  const deep = addresses.filter((address) => address.movedTo !== undefined);
  assert.equal(deep.length, 2);
  for (const address of deep) {
    assert.equal(address.status, HTTP_NOT_FOUND);
    assert.deepEqual(bodyProblems(address, pageFor(address), bodyFor(address)), []);
  }
  const wrong: Address = { ...find("course deep (old)"), movedTo: "/somewhere/" };
  assert.deepEqual(bodyProblems(wrong, pageFor(wrong), bodyFor(wrong)), [
    "local 404 mapping gives /ai-pdlc-learning-site/ru/, expected /somewhere/",
  ]);
});

test("checkAll passes every address of a site that serves the expected pages", async () => {
  const io = fakeIo(sitePages());
  assert.deepEqual(await checkAll(addresses, io), []);
  assert.equal(
    io.lines.at(-1),
    `\n${String(addresses.length)}/${String(addresses.length)} addresses are as expected`,
  );
  assert.ok(io.lines.some((line) => line.includes("-> /ai-pdlc-learning-site/")));
});

test("checkAll returns one failure line per broken address", async () => {
  const pages = sitePages();
  pages.set("/", () => new Response("", { status: HTTP_NOT_FOUND }));
  pages.delete("/onec-ai-guide/");
  const io = fakeIo(pages);
  const failures = await checkAll(addresses, io);
  assert.equal(failures.length, 2);
  assert.ok(
    (failures[0] ?? "").startsWith("landing (root): https://apolenkov.github.io/ — status 404"),
  );
  assert.match(failures[1] ?? "", /^guide \(old\): .* — no page for \/onec-ai-guide\/$/);
});

test("a fetch that fails gives a failure line with its message", async () => {
  const io: Io = {
    fetch: () => Promise.reject(new Error("offline")),
    log: () => undefined,
  };
  const failure = await checkAddress(find("deck (was the root)"), io);
  assert.equal(
    failure,
    "deck (was the root): https://apolenkov.github.io/portfolio-site/ — offline",
  );
});

test("a response body failure is reported and the next address is still checked", async () => {
  const pages = sitePages();
  pages.set(
    "/",
    () =>
      new Response(
        new ReadableStream({
          start: (controller) => {
            controller.error(new Error("broken body"));
          },
        }),
      ),
  );
  const io = fakeIo(pages);
  const list = addresses.slice(0, 2);
  const failures = await checkAll(list, io);
  assert.equal(failures.length, 1);
  assert.match(failures[0] ?? "", /broken body/);
  assert.match(io.lines.at(-1) ?? "", /1\/2 addresses are as expected/);
});

test("the same abort signal covers the body after the headers arrive", async () => {
  const controller = new AbortController();
  const io: Io = {
    fetch: (_url, init) => {
      assert.equal(init.signal, controller.signal);
      const body = new ReadableStream({
        start: (stream) => {
          controller.signal.addEventListener("abort", () => {
            stream.error(new Error("body deadline"));
          });
        },
      });
      controller.abort();
      return Promise.resolve(new Response(body));
    },
    log: () => undefined,
  };
  const failure = await checkAddress(find("landing (root)"), io, controller.signal);
  assert.match(failure ?? "", /body deadline/);
});

test("a deep path with only the expected marker and no script is not verified", () => {
  const address = find("course deep (old)");
  const marker = '<a data-moved="course">Course</a>';
  assert.ok(
    bodyProblems(address, pageFor(address), marker).includes(
      "served 404 page differs from local 404.html",
    ),
  );
});

test("a matching 404 page must be HTML and allow the known module under the response policy", () => {
  const address = find("course deep (old)");
  const response = new Response(actualRedirectPage, {
    status: HTTP_NOT_FOUND,
    headers: { "Content-Type": "text/plain", "Content-Security-Policy": "script-src 'none'" },
  });
  assert.deepEqual(bodyProblems(address, response, actualRedirectPage), [
    "404 page is not HTML",
    "unexpected 404 response CSP",
  ]);
});

test("a deep path cannot pass if the attached module is missing, different, or not JavaScript", async () => {
  const address = find("course deep (old)");
  const pages = sitePages();
  const broken = [
    {
      response: new Response(actualRedirectModule, {
        status: HTTP_NOT_FOUND,
        headers: { "Content-Type": "text/javascript" },
      }),
      message: "404.js did not return HTTP 200",
    },
    {
      response: new Response("export {};", { headers: { "Content-Type": "text/javascript" } }),
      message: "served 404.js differs from local module",
    },
    { response: new Response(actualRedirectModule), message: "404.js is not served as JavaScript" },
  ];
  for (const { response, message } of broken) {
    pages.set("/404.js", () => response);
    assert.ok(((await checkAddress(address, fakeIo(pages))) ?? "").includes(message));
  }
});

test("the landing rejects fourth, duplicate and empty cards", () => {
  const address = find("landing (root)");
  const body = bodyFor(address);
  const extras = [
    '<li class="card"><a href="/elsewhere/">Other</a></li>',
    '<li class="card"><a href="/portfolio-site/">Duplicate</a></li>',
    '<li class="card">Empty</li>',
  ];
  for (const extra of extras) {
    const changed = body.replace("</ul>", `${extra}</ul>`);
    assert.ok(
      bodyProblems(address, pageFor(address), changed).some((problem) =>
        problem.startsWith("expected exactly these cards"),
      ),
    );
  }
});

test("commented links and titles cannot verify a landing", () => {
  const address = find("landing (root)");
  const problems = bodyProblems(address, pageFor(address), `<!-- ${bodyFor(address)} -->`);
  assert.ok(problems.some((problem) => problem.startsWith("missing marker")));
  assert.ok(problems.includes("missing card link /portfolio-site/"));
});

test("a commented additional card is not a fourth visible card", () => {
  const address = find("landing (root)");
  const body = bodyFor(address).replace(
    "</ul>",
    '<!-- <li class="card"><a href="/elsewhere/">Hidden</a></li> --></ul>',
  );
  assert.deepEqual(bodyProblems(address, pageFor(address), body), []);
});

test("unsupported or inert card markup cannot masquerade as a real link", () => {
  const address = find("landing (root)");
  const body = bodyFor(address);
  const variants = [
    body.replace(
      '<a href="/portfolio-site/">card</a>',
      '<template><a href="/portfolio-site/">card</a></template>',
    ),
    body.replace('<a href="/portfolio-site/">card</a>', '<a data-href="/portfolio-site/">card</a>'),
    body.replace('<li class="card">', "<li>"),
    body.replace("</li>", ""),
  ];
  for (const variant of variants) {
    assert.ok(
      bodyProblems(address, pageFor(address), variant).includes(
        "missing card link /portfolio-site/",
      ),
    );
  }
});

test("discarded blocks cannot join fragments into a valid card link", () => {
  const address = find("landing (root)");
  const body = bodyFor(address);
  for (const block of ["<style></style>", "<title>Hidden</title>", "<!-- hidden -->"]) {
    const broken = body.replace(
      '<a href="/portfolio-site/">',
      `<a hr${block}ef="/portfolio-site/">`,
    );
    assert.ok(
      bodyProblems(address, pageFor(address), broken).includes(
        "missing card link /portfolio-site/",
      ),
    );
  }
});

test("a deep old path must return 404 even when the served page bytes match", () => {
  const address = find("course deep (old)");
  const response = new Response(actualRedirectPage, {
    status: HTTP_OK,
    headers: { "Content-Type": "text/html" },
  });
  assert.deepEqual(bodyProblems(address, response, actualRedirectPage), [
    "status 200, expected 404",
  ]);
});

test("a delayed refresh is not the immediate redirect the old path promises", () => {
  const address = find("course (old)");
  const delayed = bodyFor(address).replace('content="0; url=', 'content="30; url=');
  assert.notEqual(delayed, bodyFor(address));
  assert.deepEqual(bodyProblems(address, pageFor(address), delayed), [
    `missing meta refresh to ${String(address.refresh)}`,
  ]);
});

test("the correct refresh cannot compensate for a missing or wrong canonical address", () => {
  const address = find("guide (old)");
  const original = bodyFor(address);
  const canonical = `<link rel="canonical" href="${String(address.canonical)}">`;
  assert.ok(original.includes(canonical));
  for (const replacement of ["", '<link rel="canonical" href="https://example.invalid/other/">']) {
    const changed = original.replace(canonical, replacement);
    assert.deepEqual(bodyProblems(address, pageFor(address), changed), [
      `missing canonical ${String(address.canonical)}`,
    ]);
  }
});

test("the correct three cards in a different order do not verify the landing", () => {
  const address = find("landing (root)");
  const links = address.links ?? [];
  assert.equal(links.length, 3);
  const changed = bodyFor(address).replace(cardsFor(links), cardsFor(links.toReversed()));
  assert.notEqual(changed, bodyFor(address));
  assert.deepEqual(bodyProblems(address, pageFor(address), changed), [
    `expected exactly these cards in order: ${links.join(", ")}`,
  ]);
});

test("a redirecting endpoint is not verified by silently following it to a correct page", async () => {
  const address = find("landing (root)");
  const io: Io = {
    fetch: (_url, init) =>
      Promise.resolve(
        init.redirect === "manual"
          ? new Response("", { status: HTTP_MOVED, headers: { Location: "/other/" } })
          : pageFor(address),
      ),
    log: () => undefined,
  };
  assert.match((await checkAddress(address, io)) ?? "", /status 301, expected 200/);
});

test("the attached published module must match the local bytes including whitespace", async () => {
  const address = find("course deep (old)");
  const pages = sitePages();
  pages.set(
    "/404.js",
    () =>
      new Response(actualRedirectModule + "\n", { headers: { "Content-Type": "text/javascript" } }),
  );
  assert.match(
    (await checkAddress(address, fakeIo(pages))) ?? "",
    /served 404.js differs from local module/,
  );
});
