export function requestUrl(admin: boolean, id?: number) {
  const base = admin
    ? "/workspace?view=tasks&filter=requests"
    : "/workspace?view=request";
  return id ? base + "&id=" + id : base;
}
