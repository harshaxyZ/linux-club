/**
 * Returns `raw` only if it is a same-origin path, otherwise `fallback`.
 *
 * A prefix check (`startsWith('/') && !startsWith('//')`) is not enough: the
 * WHATWG URL parser treats `\` like `/` for http(s), so `/\evil.example`
 * resolves to `https://evil.example/`. Control characters (tab, newline) are
 * stripped by the parser too, so `/\t/evil.example` behaves the same way.
 * The value is therefore resolved against a dummy origin and accepted only if
 * it stays on that origin.
 */
export function safeRedirectPath(raw: string | null | undefined, fallback = '/'): string {
  const value = String(raw ?? '');
  if (!value.startsWith('/') || /[\\\u0000-\u001F\u007F]/.test(value)) return fallback;
  try {
    const base = 'https://same-origin.invalid';
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
