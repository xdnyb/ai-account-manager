"use client";
import { today, dueSoon } from "@/lib/dates";
import { relationUrl } from "./relations";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Search, WalletCards } from "lucide-react";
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
  tools,
  base,
  initialFilter,
}: {
  employee: boolean;
  rows: Account[];
  tools: boolean;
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
      {tools ? (
        <div className="tool-grid">
          {byTool(rows).map((g) => (
            <section key={g.name}>
              <small>{g.items[0].provider}</small>
              <h2>{g.name}</h2>
              <p>月度费用 · {g.items.length} 个账号</p>
              <strong>{money(g.total)}</strong>
              {g.items.map((a) => (
                <Link
                  className="tool-entry"
                  href={base + "?view=accounts&id=" + a.id}
                  key={a.id}
                >
                  {a.id} · {a.plan}
                  <b>{money(a.fee)}</b>
                  <ChevronRight size={14} />
                </Link>
              ))}
            </section>
          ))}
        </div>
      ) : (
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
          {matches.map((a) => (
            <div key={a.id} className="account-line">
              <div>
                <small>{a.id}</small>
                <h3>
                  <Link
                    className="account-primary"
                    href={relationUrl(base, "accounts", a.id)}
                  >
                    {a.name} {a.plan}
                  </Link>
                </h3>
                <small>
                  {a.owner && !employee ? (
                    <Link href={relationUrl(base, "people", a.ownerNumber)}>
                      {a.owner}
                    </Link>
                  ) : (
                    a.owner || "待分配"
                  )}{" "}
                  ·{" "}
                  {a.device ? (
                    <Link href={relationUrl(base, "devices", a.device)}>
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
          {!matches.length && <p role="status">没有匹配的账号。</p>}
        </section>
      )}
    </>
  );
}
export function AccountDetail({
  employee,
  account: a,
  base,
}: {
  employee: boolean;
  account: Account;
  base: string;
}) {
  return (
    <>
      <Link className="text-action mb-4" href={base + "?view=accounts"}>
        ‹ 返回账号列表
      </Link>
      <section className="detail">
        <small>
          {a.provider} · {a.id}
        </small>
        <h2>
          {a.name} {a.plan}
        </h2>
        <div className="detail-metrics">
          <div>
            月度费用<strong>{money(a.fee)}</strong>
          </div>
          <div>
            下次续费<strong>{a.renew || "未登记"}</strong>
          </div>
        </div>
        {[
          ["基本信息", "公司订阅 · 公司付款", status(a)],
          ["使用人员", a.owner || "待分配", ""],
          ["登记设备", a.device || "暂无登记设备", ""],
        ].map(([title, value, note]) => (
          <div className="detail-line" key={title}>
            <b>{title}</b>
            {title === "使用人员" && !employee && a.owner ? (
              <Link href={relationUrl(base, "people", a.ownerNumber)}>
                {value} ›
              </Link>
            ) : title === "登记设备" && a.device ? (
              <Link href={relationUrl(base, "devices", a.device)}>
                {value} ›
              </Link>
            ) : (
              <span>{value}</span>
            )}
            <small>{note}</small>
          </div>
        ))}
      </section>
    </>
  );
}
