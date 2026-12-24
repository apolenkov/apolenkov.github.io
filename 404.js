// @ts-check
// Old deep addresses of the moved sites. GitHub Pages serves this file through 404.html when a path
// is gone, so the full old path is still in location.pathname and the suffix can be kept.
/** @type {ReadonlyArray<readonly [string, string]>} */
const MOVED = [
  ["/ai-pdlc-learning", "/ai-pdlc-learning-site"],
  ["/onec-ai-guide", "/onec-ai-guide-site"],
  ["/open-source", "/portfolio-site/open-source"],
];

/**
 * The new path for an old project path, or null when the path did not move.
 * @param {string} pathname The old path.
 * @returns {string | null} The new path.
 */
export function movedPath(pathname) {
  for (const [oldPrefix, newPrefix] of MOVED) {
    if (pathname === oldPrefix || pathname.startsWith(`${oldPrefix}/`)) {
      return `${newPrefix}${pathname.slice(oldPrefix.length)}`;
    }
  }
  return null;
}

/**
 * The new address with the query string and fragment of the old one.
 * @param {string} pathname The old path.
 * @param {string} [search] The query string with its question mark.
 * @param {string} [hash] The fragment with its number sign.
 * @returns {string | null} The new address.
 */
export function movedUrl(pathname, search = "", hash = "") {
  const path = movedPath(pathname);
  return path === null ? null : `${path}${search}${hash}`;
}

/**
 * Replace the browser location when the path moved.
 * @param {{ pathname: string, search: string, hash: string }} location The current location parts.
 * @param {(target: string) => void} replace Replaces the current browser location.
 * @returns {string | null} The target passed to replace, or null when the path did not move.
 */
export function redirectLocation(location, replace) {
  const target = movedUrl(location.pathname, location.search, location.hash);
  if (target !== null) replace(target);
  return target;
}

if (typeof window !== "undefined") {
  redirectLocation(window.location, (target) => window.location.replace(target));
}
