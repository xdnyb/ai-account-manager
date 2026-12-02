import Link from "next/link";
import { AdminStatement } from "./admin-statement";
import styles from "./admin-home.module.css";
import {
  LayoutDashboard,
  Boxes,
  Users,
  Monitor,
  Wallet,
  ClipboardList,
  Settings,
  LogOut,
  KeyRound,
  ChevronRight,
  CalendarDays,
} from "lucide-react";
import { Spend, Subscriptions, AccountDetail } from "./subscriptions";
import { status } from "@/lib/mock";
import { Brand } from "./brand";
import { ledger } from "@/lib/ledger";
import { today, dueSoon } from "@/lib/dates";
import { AccountOperations, Staff, Costs } from "./operations";
import { adminViews, employeeViews } from "@/lib/workspace";
import { ModulePanel } from "./module-panel";
const icons = {
  overview: LayoutDashboard,
  accounts: KeyRound,
  people: Users,
  devices: Monitor,
  costs: Wallet,
  tasks: ClipboardList,
  settings: Settings,
  request: Boxes,
  tools: Boxes,
};
import { currentUser, db } from "@/lib/session";
import { logout } from "@/app/actions";
import { redirect } from "next/navigation";
import { Relation } from "./relations";
import { ToolRequests } from "./tool-requests";
import { Handoffs } from "./handoffs";
export async function Dashboard({
  view = "overview",
  id,
  error,
  filter = "全部",
}: {
  view?: string;
  id?: string;
  error?: string;
  filter?: string;
}) {
  const user = await currentUser();
  const employee = user.role !== "admin";
  const views = employee ? employeeViews : adminViews;
  const links = Object.entries(views);
  const current = links.find(([key]) => key === view);
  const base = "/workspace";
  if (employee && view === "people") redirect(base + "?view=accounts");
  if (!current) redirect(base);
  const href = (key: string) =>
    key === "overview" ? base : base + "?view=" + key;
  const rows = await ledger(employee ? user.id : undefined);
  const pending = await db.handoff.findMany({
    where: {
      ...(employee ? { employeeId: user.id } : {}),
      state: {
        in: employee ? ["已退回", "待处理"] : ["待处理", "待审核", "已退回"],
      },
    },
    include: { assignee: { select: { name: true } } },
    orderBy: { id: "desc" },
  });
  const selected = rows.find((a) => a.id === id);
  const role = employee ? "普通员工" : "管理员";
  return (
    <div className="shell">
      <header>
        <Brand />
        <span className="workspace-location">
          工作空间 <ChevronRight size={14} /> {current[1]}
        </span>
        <details className="identity-menu">
          <summary>
            {user.name === role ? role : user.name + " · " + role}
            <span aria-hidden>▾</span>
          </summary>
          <form action={logout}>
            <button>
              <LogOut size={15} />
              退出登录
            </button>
          </form>
        </details>
      </header>
      <aside>
        <small>工作空间</small>
        <nav aria-label="工作空间">
          {links
            .filter(([key]) => !employee || key !== "people")
            .map(([key, label]) => {
              const Icon = icons[key as keyof typeof icons];
              return (
                <Link
                  href={href(key)}
                  key={key}
                  aria-current={current[0] === key ? "page" : undefined}
                >
                  <Icon />
                  {label}
                </Link>
              );
            })}
        </nav>
      </aside>
      <main key={[current[0], id, filter].join("/")} id="overview">
        <div
          className={
            current[0] === "overview" && !employee
              ? `content ${styles.home}`
              : "content"
          }
        >
          {current[0] !== "overview" ? (
            <>
              <div className="heading mb-6">
                <h1>{current[1]}</h1>
                <small>
                  {["request", "tasks"].includes(view)
                    ? "工作记录"
                    : view === "settings"
                      ? "示例台账"
                      : "团队台账"}
                </small>
              </div>
              {!employee && view === "accounts" && (
                <AccountOperations account={selected} error={error} />
              )}
              {view === "costs" ? (
                <Costs month={filter} />
              ) : view === "people" && !id ? (
                <Staff error={error} />
              ) : current[0] === "request" ? (
                <ToolRequests user={user} error={error} receipt={id} />
              ) : view === "tasks" ? (
                <Handoffs user={user} id={id} error={error} />
              ) : ["devices", "people"].includes(view) ? (
                <Relation
                  employee={employee}
                  rows={rows}
                  base={base}
                  view={view}
                  id={id}
                />
              ) : current[0] === "accounts" && selected ? (
                <AccountDetail
                  employee={employee}
                  account={selected}
                  base={base}
                />
              ) : ["accounts", "tools"].includes(current[0]) ? (
                <Subscriptions
                  employee={employee}
                  key={current[0] + filter}
                  rows={rows}
                  base={base}
                  tools={current[0] === "tools"}
                  initialFilter={filter}
                />
              ) : (
                <ModulePanel
                  key={current[0]}
                  view={current[0]}
                  employee={employee}
                />
              )}
            </>
          ) : (
            <>
              <div className="heading">
                <div>
                  <h1>{employee ? "员工工作台" : "管理员工作台"}</h1>
                  <p>
                    {employee
                      ? "查看分配给你的工具账号与待办事项。"
                      : "查看团队 AI 账号、费用与待处理事项。"}
                  </p>
                </div>
                <small>
                  <CalendarDays size={15} /> 团队台账
                </small>
              </div>
              {employee ? (
                <Spend rows={rows} />
              ) : (
                <AdminStatement rows={rows} />
              )}
              <div className="overview-grid">
                <section>
                  <h2>工作空间概况</h2>
                  <div className="counts">
                    {[
                      [
                        employee ? "我的账号" : "团队账号",
                        rows.length,
                        "accounts",
                      ],
                      [
                        employee ? "工具平台" : "已分配员工",
                        employee
                          ? new Set(rows.map((a) => a.name)).size
                          : new Set(rows.map((a) => a.ownerId).filter(Boolean))
                              .size,
                        employee ? "accounts" : "people",
                      ],
                      ["待处理任务", pending.length, "tasks"],
                    ].map(([label, value, target]) => (
                      <Link href={href(String(target))} key={label}>
                        <small>{label}</small>
                        <b>{value}</b>
                      </Link>
                    ))}
                  </div>
                </section>
                <section>
                  <h2>需要关注</h2>
                  {["即将续费", "闲置"].map((f) => (
                    <Link
                      className="attention"
                      key={f}
                      href={
                        href("accounts") + "&filter=" + encodeURIComponent(f)
                      }
                    >
                      {f === "即将续费" ? "7 天内到期及已到期" : f + "账号"}
                      <b>
                        {
                          rows.filter((a) =>
                            f === "即将续费" ? dueSoon(a.renew) : !a.owner,
                          ).length
                        }{" "}
                        项 ›
                      </b>
                    </Link>
                  ))}
                  {rows
                    .filter((a) => dueSoon(a.renew))
                    .sort((a, b) => a.renew.localeCompare(b.renew))
                    .map((a) => (
                      <Link
                        className="attention"
                        key={a.id}
                        href={
                          href("accounts") + "&id=" + encodeURIComponent(a.id)
                        }
                      >
                        {a.name} · {a.id}
                        <b>
                          {a.renew} {a.renew < today() ? "已到期" : "到期"} ›
                        </b>
                      </Link>
                    ))}
                </section>
              </div>
              <section>
                <h2>
                  待处理事项 <sup>{pending.length}</sup>
                </h2>
                {!pending.length && <p>暂无待处理事项。</p>}
                {pending.map((t) => (
                  <Link
                    className="task"
                    key={t.id}
                    href={href("tasks") + "&id=" + t.id}
                  >
                    <ClipboardList size={18} />
                    <div>
                      {t.title}
                      <small>负责人 · {t.assignee.name}</small>
                    </div>
                    <small data-review={!employee && t.state === "待审核"}>
                      {!employee && t.state === "待审核" ? "待我审核" : t.state}
                    </small>
                  </Link>
                ))}
              </section>
              {employee && (
                <section id="request">
                  <h2>申请 AI 工具</h2>
                  <Link className="text-action" href={href("request")}>
                    填写工具申请
                  </Link>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
