/**
 * Trailing-slash aware pathname helpers.
 *
 * Static export builds use `trailingSlash: true`, so `usePathname()` returns
 * `/login/` (or the browser may load `/login` before Apache redirects it).
 * Route checks must ignore trailing slashes or they will silently fail.
 */
export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function isLoginPath(pathname: string | null | undefined): boolean {
  return normalizePathname(pathname) === "/login";
}
