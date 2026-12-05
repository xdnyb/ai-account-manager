"use client";
import { SpendingChart } from "./spending-chart";
import { useState } from "react";
import { resourceUrl } from "./relations";
import {WorkspaceLink as Link} from "./workspace-link";
import { ChevronDown } from "lucide-react";
import { money } from "@/lib/mock";

type Item = {
  code: string;
  tool: string;
  plan: string;
  owner: string;
  cents: number;
};

export function CostBreakdown({
  rows,
  dimension,
}: {
  rows: Item[];
  dimension: string;
}) {
  const [expanded, expand] = useState("");
  const groups = new Map<string, Item[]>();
  for (const row of rows) {
    const key =
      dimension === "按工具"
        ? row.tool
        : dimension === "按员工"
          ? row.owner
          : row.code;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  const ranking = Array.from(groups, ([name, items]) => ({
    name,
    items,
    cents: items.reduce((sum, item) => sum + item.cents, 0),
  })).sort(
    (a, b) => b.cents - a.cents || a.name.localeCompare(b.name, "zh-CN"),
  );
  if (!ranking.length) return <p>暂无订阅账号。</p>;
  if (dimension === "按工具" && ranking.some(g => g.cents > 0)) {
    return <SpendingChart groups={ranking.map(g => ({
      name: g.name, total: g.cents / 100,
      accounts: g.items.map(item => ({ code: item.code, plan: item.plan, fee: item.cents / 100, href: resourceUrl("账号", item.code) })),
    }))} />;
  }
  return (
    <div className="cost-ranking">
      {ranking.map(({ name, items, cents }) => (
        <div key={name}>
          <button
            type="button"
            className="cost-bar-row"
            aria-expanded={expanded === name}
            onClick={() => expand(expanded === name ? "" : name)}
          >
            <span>{name}</span>
            <b>{money(cents / 100)}</b>
            <ChevronDown size={16} />
          </button>
          {expanded === name && (
            <div className="cost-items">
              {items.map((item) => (
                <Link
                  className="resource-row"
                  key={item.code}
                  href={
                    resourceUrl("账号", item.code)
                  }
                >
                  <span>
                    <strong>
                      {item.tool} {item.plan}
                    </strong>
                    <small>
                      {item.code} · {item.owner}
                    </small>
                  </span>
                  <span>{money(item.cents / 100)} / 月 ›</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
