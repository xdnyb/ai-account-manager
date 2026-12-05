"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { WorkspaceLink } from "./workspace-link";
import styles from "./spending-chart.module.css";
import { money } from "@/lib/mock";

const brands: Record<string,[string,string]> = {
  ChatGPT:["#10a37f","openai"], Claude:["#d97757","claude"], Codex:["#796bff","codex"],
  DeepSeek:["#4d6bfe","deepseek"], MiniMax:["#e2167e","minimax"], Seedance:["#00b9c9","bytedance"],
};
type Group = {
  name: string;
  total: number;
  accounts?: { code: string; plan: string; fee: number; href: string }[];
};

export function SpendingChart({ groups }: { groups: Group[] }) {
  const chart = useRef<SVGSVGElement>(null);
  const [selection, select] = useState("");
  const values = groups.filter(group => group.total > 0);
  const total = values.reduce((sum, group) => sum + group.total, 0);
  const active = values.find(group => group.name === selection);
  const percent = (amount: number) => (amount / total * 100).toLocaleString("zh-CN", { maximumFractionDigits: 1 }) + "%";
  let offset = 0;
  const slices = values.map((group, i) => {
    const start = offset;
    const share = group.total / total;
    offset += share;
    const angle = Number(((start + share / 2) * 360 - 90).toFixed(4));
    const [color, logo] = brands[group.name] || [`hsl(${(208 + i * 137.5) % 360} 68% 46%)`, ""];
    return { ...group, start, share, color, logo, angle };
  });

  useLayoutEffect(() => {
    if (!chart.current || !total || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem("subscription-ring-seen")) return;
      sessionStorage.setItem("subscription-ring-seen", "1");
    } catch { return; }
    chart.current.querySelectorAll<SVGCircleElement>("circle[pathLength]").forEach(arc => {
      arc.animate([{ strokeDasharray: "0 100" }, { strokeDasharray: arc.getAttribute("stroke-dasharray")! }], { duration: 240, easing: "ease-out" });
    });
  }, [total]);

  if (!total) return <p>暂无付费订阅。</p>;
  return <div className={styles.chart} onKeyDown={event => { if (event.key === "Escape") select(""); }}>
    <svg ref={chart} viewBox="0 0 200 200" role="img" aria-label="各工具月费占比">
      {slices.map(slice => <g key={slice.name}
        onPointerEnter={() => select(slice.name)} onClick={() => select(slice.name)}>
        <circle cx="100" cy="100" r="72" fill="none" stroke={slice.color} strokeWidth="33"
          pathLength="100" strokeDasharray={`${slice.share * 100} ${100 - slice.share * 100}`}
          strokeDashoffset={-slice.start * 100} transform="rotate(-90 100 100)" />
        {slice.logo && slice.share > .045 && <g pointerEvents="none" transform={`translate(100 100) rotate(${slice.angle}) translate(72 0) rotate(${-slice.angle})`}>
          <circle cx="0" cy="0" r="9" fill="white" />
          <image href={"/tool-icons/" + slice.logo + ".svg"} x="-6" y="-6" width="12" height="12" />
        </g>}
      </g>)}
      <text x="100" y="94" textAnchor="middle">{active?.name || "每月合计"}</text>
      <text className={styles.amount} x="100" y="116" textAnchor="middle">{money(active?.total ?? total)}</text>
    </svg>
    <div className={styles.key}>{slices.map(slice =>
      <button key={slice.name} type="button" aria-pressed={active?.name === slice.name}
        onFocus={() => select(slice.name)} onPointerEnter={() => select(slice.name)} onClick={() => select(slice.name)}>
        <i style={{ background: slice.color }} /><strong>{slice.name}</strong><span>{percent(slice.total)}</span><b>{money(slice.total)}</b>
      </button>)}</div>
    {active?.accounts && <div className={styles.details} aria-label={active.name + "费用明细"}>
      <header><strong>{active.name} · {active.accounts.length} 个账号</strong>
        <button type="button" aria-label="关闭费用明细" onClick={() => select("")}>×</button></header>
      {active.accounts.map(a => <WorkspaceLink key={a.code} href={a.href}>
        <span>{a.code} · {a.plan}</span><b>{money(a.fee)}</b>
      </WorkspaceLink>)}
    </div>}
  </div>;
}
