export function relationUrl(base: string, kind: string, value: string) {
  return base + "?view=" + kind + "&id=" + encodeURIComponent(value);
}
