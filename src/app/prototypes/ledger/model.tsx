import { useState } from "react";
import {
  Boxes,
  ChevronRight,
  Layers,
  Laptop,
  Users,
  Wallet,
} from "lucide-react";
export type Entry = {
  id: string;
  name: string;
  sub: string;
  kind: string;
  links: string[];
  info: string;
};
const data: Entry[] = [
  {
    id: "GPT-01",
    name: "ChatGPT Team",
    sub: "¥200 / 月",
    kind: "账号",
    links: ["E0002", "E0004", "LT-018"],
    info: "12 月 15 日续费 · 公司付款",
  },
  {
    id: "CLD-01",
    name: "Claude Pro",
    sub: "¥120 / 月",
    kind: "账号",
    links: ["E0003", "LT-021"],
    info: "12 月 5 日续费 · 公司付款",
  },
  {
    id: "CDX-01",
    name: "Codex Team",
    sub: "¥200 / 月",
    kind: "账号",
    links: ["E0002", "LT-018"],
    info: "12 月 18 日续费 · 公司付款",
  },
  {
    id: "GPT-02",
    name: "ChatGPT Plus",
    sub: "¥140 / 月",
    kind: "账号",
    links: [],
    info: "待分配 · 12 月 22 日续费",
  },
  {
    id: "E0002",
    name: "林晓",
    sub: "研发 · 在职",
    kind: "人员",
    links: ["LT-018", "GPT-01", "CDX-01"],
    info: "负责 ChatGPT Team 和 Codex Team",
  },
  {
    id: "E0003",
    name: "周宁",
    sub: "设计 · 在职",
    kind: "人员",
    links: ["LT-021", "CLD-01"],
    info: "负责 Claude Pro",
  },
  {
    id: "E0004",
    name: "小白",
    sub: "产品 · 在职",
    kind: "人员",
    links: ["GPT-01"],
    info: "共用 ChatGPT Team",
  },
  {
    id: "LT-018",
    name: "MacBook Air",
    sub: "领用人 · 林晓",
    kind: "设备",
    links: ["E0002", "GPT-01", "CDX-01"],
    info: "关联 2 个账号",
  },
  {
    id: "LT-021",
    name: "ThinkPad X1",
    sub: "领用人 · 周宁",
    kind: "设备",
    links: ["E0003", "CLD-01"],
    info: "关联 1 个账号",
  },
  ...[
    ["ChatGPT", "340", "GPT-01", "GPT-02"],
    ["Codex", "200", "CDX-01"],
    ["Claude", "120", "CLD-01"],
  ].map(([name, fee, ...links]) => ({
    id: name,
    name,
    sub: "¥" + fee + " / 月",
    kind: "费用",
    links,
    info: "月费合计 · 按工具",
  })),
];
export function useBook() {
  const [kind, setKind] = useState("账号"),
    [query, setQuery] = useState(""),
    [path, setPath] = useState<string[]>([]),
    [done, setDone] = useState(false),
    [task, setTask] = useState(false);
  const [costMode, setCostMode] = useState("工具");
  const personCosts = [
    ["林晓", "400", "GPT-01", "CDX-01"],
    ["周宁", "120", "CLD-01"],
    [done ? "小白" : "待分配", "140", "GPT-02"],
  ].map(([name, fee, ...links]) => ({
    id: "费用-" + name,
    name,
    sub: "¥" + fee + " / 月",
    kind: "费用",
    links,
    info: "月费按主要负责人归集",
  }));
  const entries = [
    ...data.filter((e) => e.kind !== "费用" || costMode === "工具"),
    ...(costMode === "人员" ? personCosts : []),
  ].map((e) =>
    done && e.id === "GPT-02"
      ? { ...e, links: ["E0004"], info: "负责人 · 小白 · 12 月 22 日续费" }
      : done && e.id === "E0004"
        ? {
            ...e,
            links: [...e.links, "GPT-02"],
            info: "负责 ChatGPT Plus，共用 ChatGPT Team",
          }
        : e,
  );
  const get = (id: string) => entries.find((e) => e.id === id)!;
  const rows = entries.filter(
    (e) =>
      e.kind === kind &&
      (e.name + " " + e.id + " " + e.sub)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function open(id: string) {
    setPath((p) =>
      p.includes(id) ? p.slice(0, p.indexOf(id) + 1) : [...p, id],
    );
  }
  return {
    costMode,
    setCostMode,
    get,
    rows,
    kind,
    query,
    setQuery,
    path,
    setPath,
    open,
    done,
    setDone,
    task,
    setTask,
    switchKind(k: string) {
      setKind(k);
      setQuery("");
      setPath([]);
    },
  };
}
export type Book = ReturnType<typeof useBook>;
export function Icon({ kind }: { kind: string }) {
  const I =
    kind === "人员"
      ? Users
      : kind === "设备"
        ? Laptop
        : kind === "费用"
          ? Wallet
          : Boxes;
  return <I size={19} aria-hidden />;
}
export function Row({ e, onClick }: { e: Entry; onClick: () => void }) {
  return (
    <button className="lp-row" onClick={onClick}>
      <span className="lp-icon">
        <Icon kind={e.kind} />
      </span>
      <span>
        <b>{e.name}</b>
        <small>{e.id}</small>
      </span>
      <em>{e.sub}</em>
      <ChevronRight size={16} />
    </button>
  );
}
export function Info({ b, id }: { b: Book; id: string }) {
  const e = b.get(id);
  return (
    <div className="lp-info">
      <small>
        {e.kind}　/　{e.id}
      </small>
      <h2>{e.name}</h2>
      <b>{e.sub}</b>
      <p>{e.info}</p>
      {e.links.length > 0 && <h3>关联资源</h3>}
      {e.links.map((k) => (
        <Row key={k} e={b.get(k)} onClick={() => b.open(k)} />
      ))}
    </div>
  );
}
export function Controls({ b }: { b: Book }) {
  return (
    <div className="lp-controls">
      <div>
        {["账号", "人员", "设备", "费用"].map((k) => (
          <button
            key={k}
            aria-pressed={k === b.kind}
            onClick={() => b.switchKind(k)}
          >
            {k}
          </button>
        ))}
      </div>
      {b.kind === "费用" && (
        <select
          aria-label="费用汇总方式"
          value={b.costMode}
          onChange={(e) => {
            b.setCostMode(e.target.value);
            b.setPath([]);
          }}
        >
          <option>工具</option>
          <option>人员</option>
        </select>
      )}
      <input
        aria-label="搜索当前视图"
        placeholder={"搜索" + b.kind + "…"}
        value={b.query}
        onChange={(e) => {
          b.setQuery(e.target.value);
          b.setPath([]);
        }}
      />
    </div>
  );
}
export function Frame({ b, children }: { b: Book; children: React.ReactNode }) {
  return (
    <div className="lp">
      <div className="lp-bar">
        <strong>
          <Layers size={21} /> 账号管理中心
        </strong>
        <small>管理员 · 示例工作区</small>
      </div>
      <main>
        <h1>团队工作台</h1>
        <div className="lp-task">
          <button onClick={() => b.setTask(!b.task)} aria-expanded={b.task}>
            <b>待处理 · {b.done ? 0 : 1}</b>
            <span>
              {b.done ? "小白的账号申请已办结" : "小白申请 ChatGPT Plus"}
            </span>
            <ChevronRight size={16} />
          </button>
          {b.task && (
            <div>
              <p>
                {b.done
                  ? "GPT-02 已分配给小白，可在人员或账号视图查看。"
                  : "申请用途：撰写产品文档。可分配账号：GPT-02 · ChatGPT Plus。"}
              </p>
              {!b.done && (
                <button
                  onClick={() => {
                    b.setDone(true);
                    b.setPath([]);
                  }}
                >
                  分配 GPT-02
                </button>
              )}
            </div>
          )}
        </div>
        {children}
      </main>
    </div>
  );
}
export function List({ b }: { b: Book }) {
  return (
    <>
      {b.rows.map((e) => (
        <Row key={e.id} e={e} onClick={() => b.setPath([e.id])} />
      ))}
      {!b.rows.length && <p>没有匹配的记录</p>}
    </>
  );
}
