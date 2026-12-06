/** Collapse whitespace and cap length. Uses an ellipsis when truncated. */
export function collapse(value: string, max = 180): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}
