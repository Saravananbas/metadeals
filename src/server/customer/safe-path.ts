/** A path on this site only: it must start with a single "/" and never name another host ("//host", "/\\host"), a scheme, or contain control characters. */
export function safeLocalPath(wanted: string | null | undefined): string {
  const path = wanted ?? "/";
  return /^\/(?![/\\])[\w\-./?=&%#]*$/.test(path) && !path.includes("..") ? path : "/";
}
