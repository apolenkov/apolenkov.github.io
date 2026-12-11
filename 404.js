// Old deep addresses of the moved sites. GitHub Pages serves this file through 404.html when a path
// is gone, so the full old path is still in location.pathname and the suffix can be kept.
const MOVED = [
  ['/ai-pdlc-learning', '/ai-pdlc-learning-site'],
  ['/onec-ai-guide', '/onec-ai-guide-site'],
  ['/open-source', '/portfolio-site/open-source'],
];

/** The new path for an old project path, or null when the path did not move. */
export function movedPath(pathname) {
  for (const [oldPrefix, newPrefix] of MOVED) {
    if (pathname === oldPrefix || pathname.startsWith(`${oldPrefix}/`)) {
      return `${newPrefix}${pathname.slice(oldPrefix.length)}`;
    }
  }
  return null;
}

/** The new address with the query string and fragment of the old one. */
export function movedUrl(pathname, search = '', hash = '') {
  const path = movedPath(pathname);
  return path === null ? null : `${path}${search}${hash}`;
}

if (typeof window !== 'undefined') {
  const target = movedUrl(window.location.pathname, window.location.search, window.location.hash);
  if (target !== null) window.location.replace(target);
}
