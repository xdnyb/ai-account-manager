"use client";
import { useState } from "react";
import { getRegister } from "@/lib/workspace";

export function ModulePanel({
  view,
  employee,
}: {
  view: string;
  employee: boolean;
}) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("操作日志");
  const { columns, rows } = getRegister();
  const matches = rows.filter((row) =>
    row.join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <section>
      {view === "settings" && (
        <div className="tabs">
          {["操作日志", "系统设置"].map((item) => (
            <button
              key={item}
              aria-pressed={tab === item}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}
      {view === "settings" && tab === "系统设置" ? (
        <dl>
          <dt>工作空间名称</dt>
          <dd>账号管理中心</dd>
          <dt>工作空间角色</dt>
          <dd>管理员、普通员工</dd>
        </dl>
      ) : (
        <>
          <input
            className="search"
            aria-label="搜索当前列表"
            type="search"
            placeholder="搜索当前列表…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matches.map((row) => (
                  <tr key={row[0]}>
                    {row.map((v, i) => (
                      <td key={columns[i]}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!matches.length && (
            <p role="status">没有匹配的记录，请调整搜索词。</p>
          )}
        </>
      )}
    </section>
  );
}
