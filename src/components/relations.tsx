export function relationUrl(base: string, kind: string, value: string) {
  return base + "?view=" + kind + "&id=" + encodeURIComponent(value);
}

export const resourceView = new Map([
  ["账号", "accounts"], ["人员", "people"], ["设备", "devices"], ["费用", "costs"],
]);

export function resourceUrl(kind: string, id: string) {
  return relationUrl("/workspace", resourceView.get(kind)!, id);
}
