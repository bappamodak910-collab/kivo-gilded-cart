export const POST_LOGIN_KEY = "post_login_redirect";

/** Same-origin path only, never /login, so a stored value can't send people off-site. */
export function safePath(p: string | null): string | null {
  return p && p.startsWith("/") && !p.startsWith("//") && !p.startsWith("/login") ? p : null;
}

export function setPostLoginRedirect(path: string) {
  if (safePath(path)) localStorage.setItem(POST_LOGIN_KEY, path);
}

/** Reads and clears the saved destination. */
export function takePostLoginRedirect(): string | null {
  const p = safePath(localStorage.getItem(POST_LOGIN_KEY));
  localStorage.removeItem(POST_LOGIN_KEY);
  return p;
}
