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
  a.billing === "stopped"
    ? "已停订"
    : !a.ownerId && !a.sharedCount
      ? "闲置"
      : dueSoon(a.renew)
        ? "即将续费"
        : "使用中";

export function billingIssues(account: Account, rows: Account[]) {
  if (!account.fee) return [];
  const reasons: string[] = [];
  if (!account.ownerId && !account.sharedCount)
    reasons.push("无人使用，仍有月费");
  if (account.departurePayment) reasons.push(account.departurePayment);
  if (account.billing === "review") reasons.push("账号已收回，续订待确认");
  const users = new Set(
    [account.ownerId, ...account.members.map((m) => m.id)].filter(Boolean),
  );
  const overlap = rows.filter(
    (other) =>
      other.dbId !== account.dbId &&
      other.fee > 0 &&
      other.name.toLowerCase() === account.name.toLowerCase() &&
      [other.ownerId, ...other.members.map((m) => m.id)].some(
        (id) => id && users.has(id),
      ),
  );
  if (overlap.length)
    reasons.push("同一使用人另有 " + overlap.map((o) => o.id).join("、"));
  return reasons;
}
export function issueKey(a: Account, reasons: string[]) {
  return JSON.stringify([
    a.fee,
    a.renew,
    a.ownerId,
    a.members.map((m) => m.id).sort(),
    reasons,
  ]);
}
