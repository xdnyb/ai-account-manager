"use client";
import { today, dueSoon } from "@/lib/dates";
import { relationUrl } from "./relations";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Search, WalletCards, UserRound, Laptop } from "lucide-react";
import { byTool, monthly, money, status, type Account } from "@/lib/mock";

export function Spend({ rows }: { rows: Account[] }) {
  const groups = byTool(rows),
    total = monthly(rows);
  return (
    <section className="spend">
      <div>
        <span>
          <WalletCards size={18} />
          月度订阅费用
        </span>
        <strong>{money(total)}</strong>
        <small>{today().slice(0, 7)} · 人民币</small>
      </div>
      <div className="mix">
        <h2>工具费用构成</h2>
        <div className="segments" aria-hidden>
          {groups.map((g, i) => (
            <b key={g.name} className={"tone" + i} style={{ flex: g.total }} />
          ))}
        </div>
        <div className="legend">
          {groups.map((g, i) => (
            <div key={g.name}>
              <span>
                <i className={"tone" + i} />
                {g.name}
              </span>
              <b>{money(g.total)}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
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
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState(initialFilter);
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
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="filters">
          {["全部", "使用中", "即将续费", "闲置"].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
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
                                href={relationUrl(base, "devices", a.device)}
                              >
                                1 台设备 ›
                              </Link>
                            ) : (
                              "0 台设备"
                            )}
                          </small>
                        </div>
                        <div>
                          <em>{status(a)}</em>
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
export function AccountDetail({
  employee, account: a, base, children,
}: {
  employee: boolean;
  account: Account;
  base: string;
  children?: React.ReactNode;
}) {
  const resources = [
    { label: "使用人员", value: a.owner || "待分配", Icon: UserRound,
      href: !employee && a.owner ? relationUrl(base, "people", a.ownerNumber) : undefined },
    { label: "关联设备", value: a.device || "暂无关联设备", Icon: Laptop,
      href: a.device ? relationUrl(base, "devices", a.device) : undefined },
  ];
  return <>
    <Link className="text-action mb-4" href={base + "?view=accounts"}>‹ 返回账号列表</Link>
    <section className="account-profile">
      <div className="account-overview">
        <div className="account-identity">
          <small>{[a.provider, a.id].filter(Boolean).join(" · ")}</small>
          <h1>{a.name} {a.plan}</h1>
          <span className="account-state">{status(a)}</span>
        </div>
        <div className="account-billing">
          <small>公司订阅 · 公司付款</small>
          <dl><div><dt>月度费用</dt><dd>{money(a.fee)}</dd></div>
          <div><dt>下次续费</dt><dd>{a.renew || "未登记"}</dd></div></dl>
        </div>
      </div>
      {children && <div className="account-controls">{children}</div>}
    </section>
    <div className="account-resources">
      {resources.map(({label,value,Icon,href}) => {
        const content = <><Icon size={22} aria-hidden/><span><small>{label}</small><strong>{value}</strong></span>{href && <ChevronRight size={18} aria-hidden/>}</>;
        return href ? <Link key={label} href={href}>{content}</Link> : <div key={label}>{content}</div>;
      })}
    </div>
  </>;
}
