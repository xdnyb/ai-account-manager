"use client";
import { today, dueSoon } from "@/lib/dates";
import { relationUrl } from "./relations";
import { useSearchParams } from "next/navigation";
import { rememberList } from "./workspace-link";
import { SpendingChart } from "./spending-chart";
import { useState } from "react";
import { WorkspaceLink as Link } from "./workspace-link";
import { ChevronRight, Search } from "lucide-react";
import { byTool, monthly, money, status, type Account } from "@/lib/mock";

export function Spend({ rows }: { rows: Account[] }) {
  const groups = byTool(rows).filter(g => g.total > 0).sort((a,b) => b.total-a.total);
  const total = monthly(rows);
  return <section className="subscription-summary">
    <div><h2>月度订阅费用</h2><strong className="subscription-total">{money(total)}</strong><small>{today().slice(0,7)} · 人民币 / 月</small></div>
    <SpendingChart groups={groups.map(g => ({ ...g, accounts: g.items.map(a => ({ code: a.id, plan: a.plan, fee: a.fee, href: relationUrl("/workspace", "accounts", a.id) })) }))} />
  </section>;
}
export function Subscriptions({
  employee,
  rows,
  base,
  initialFilter,
}: {
  employee: boolean;
  rows: Account[];
  base: string;
  initialFilter: string;
}) {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || ""),
    [filter, setFilter] = useState(params.get("tab") || initialFilter);
  const matches = rows.filter(
    (a) =>
      (filter === "全部" ||
        (filter === "即将续费" ? dueSoon(a.renew) : status(a) === filter)) &&
      [a.name, a.plan, a.owner, a.id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <Spend rows={rows} />
      <section>
        <div className="register-head">
          <h2>账号订阅明细</h2>
          <label>
            <Search size={17} />
            <input
              aria-label="搜索账号"
              placeholder="搜索账号、工具或使用人"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                rememberList({ q: e.target.value });
              }}
            />
          </label>
        </div>
        <div className="filters">
          {["全部", "使用中", "即将续费", "闲置"].map((f) => (
            <button
              key={f}
              data-subscription={f}
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                rememberList({ tab: f });
              }}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="platform-board">
          {byTool(matches).map((group) => (
            <article className="platform-column" key={group.name}>
              <div className="platform-heading">
                <h3>{group.name}</h3>
                <small>{group.items.length} 个账号</small>
              </div>
              {[...new Set(group.items.map((a) => a.plan))].map((plan) => (
                <div className="plan-group" key={plan}>
                  <h4>{plan || "未登记套餐"}</h4>
                  {group.items
                    .filter((a) => a.plan === plan)
                    .map((a) => (
                      <div key={a.id} className="account-line">
                        <div>
                          <h3>
                            <Link
                              className="account-primary"
                              href={relationUrl(base, "accounts", a.id)}
                            >
                              {a.id}
                            </Link>
                          </h3>
                          <small>
                            {a.owner && !employee ? (
                              <Link
                                href={relationUrl(
                                  base,
                                  "people",
                                  a.ownerNumber,
                                )}
                              >
                                {a.owner}
                              </Link>
                            ) : (
                              a.owner || "待分配"
                            )}{" "}
                            ·{" "}
                            {a.device ? (
                              <Link
                                href={
                                  new Set(a.logins.map((l) => l.label)).size ===
                                  1
                                    ? relationUrl(base, "devices", a.device)
                                    : relationUrl(base, "accounts", a.id)
                                }
                              >
                                {new Set(a.logins.map((l) => l.label)).size}{" "}
                                台设备 ›
                              </Link>
                            ) : (
                              "0 台设备"
                            )}
                          </small>
                        </div>
                        <div>
                          <em data-subscription={status(a)}>{status(a)}</em>
                          <small>{a.renew || "未登记"} 续费</small>
                        </div>
                        <strong>
                          {money(a.fee)}
                          <small>/ 月</small>
                        </strong>
                        <ChevronRight size={16} aria-hidden />
                      </div>
                    ))}
                </div>
              ))}
            </article>
          ))}
        </div>
        {!matches.length && <p role="status">没有匹配的账号。</p>}
      </section>
    </>
  );
}
