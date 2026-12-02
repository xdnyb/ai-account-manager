import type { ledger } from "./ledger";
import { dueSoon } from "./dates";
export type Account = Awaited<ReturnType<typeof ledger>>[number];
export const monthly = (rows: Account[]) =>
  rows.reduce((sum, a) => sum + a.fee, 0);
export const money = (amount: number) => "¥" + amount.toLocaleString("zh-CN");
export function byTool(rows: Account[]) {
  return [...new Set(rows.map((a) => a.name))].map((name) => {
    const items = rows.filter((a) => a.name === name);
    return { name, items, total: monthly(items) };
  });
}
export const status = (a: Account) =>
  !a.owner ? "闲置" : dueSoon(a.renew) ? "即将续费" : "使用中";
