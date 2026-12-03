import { employeeNumber } from "@/lib/employee-number";
import Link from "next/link";
import { requestUrl } from "@/lib/request-url";
import { money, monthly } from "@/lib/mock";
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
} from "lucide-react";
import { Subscriptions, AccountDetail } from "./subscriptions";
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
};
import { currentUser, db } from "@/lib/session";
import { logout } from "@/app/actions";
import { redirect } from "next/navigation";
import { Devices } from "./devices";
import { ToolRequests } from "./tool-requests";
import { Handoffs } from "./handoffs";
export async function Dashboard({
  view = "overview",
  id,
  error,
  receipt,
  filter = "全部",
}: {
  view?: string;
  id?: string;
  error?: string;
  receipt?: string;
  filter?: string;
}) {
  const user = await currentUser();
  const employee = user.role !== "admin";
  const views = employee ? employeeViews : adminViews;
  const links = Object.entries(views);
  const current = links.find(([key]) => key === view);
  const base = "/workspace";
  if (employee && view === "people") redirect(base + "?view=accounts");
  if (!employee && view === "tools") redirect(base + "?view=accounts");
  if (!employee && view === "request")
    redirect(base + "?view=tasks&filter=requests");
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
    include: { assignee: { select: { name: true, employment: true } } },
    orderBy: { id: "desc" },
  });
  const requests =
    !employee && view === "overview"
      ? await db.toolRequest.findMany({
          where: { state: "待处理" },
          include: { applicant: { select: { name: true } } },
          orderBy: { id: "desc" },
        })
      : [];
  const roster =
    !employee && view === "overview"
      ? await db.employee.findMany({
          where: { employment: { not: "已离职" } },
          select: { id: true, name: true, employment: true },
          orderBy: [{ employment: "desc" }, { id: "asc" }],
          take: 5,
        })
      : [];
  const totalPending = pending.length + requests.length;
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
            current[0] === "overview" ? `content ${styles.home}` : "content"
          }
        >
          {current[0] !== "overview" ? (
            <>
              {!(id && ["people", "devices", "accounts"].includes(view)) && (
                <div className="heading mb-6">
                  <h1>{current[1]}</h1>
                  {!employee && view === "accounts" && !selected ? (
                    <AccountOperations error={error} />
                  ) : (
                    <small>
                      {["request", "tasks"].includes(view)
                        ? "工作记录"
                        : view === "settings"
                          ? "操作留痕"
                          : employee
                            ? "仅本人可见"
                            : "团队台账"}
                    </small>
                  )}
                </div>
              )}
              {view === "costs" ? (
                <Costs month={filter} dimension={id} />
              ) : view === "people" ? (
                <Staff rows={rows} id={id} error={error} receipt={receipt} />
              ) : current[0] === "request" ? (
                <ToolRequests user={user} error={error} receipt={id} />
              ) : view === "tasks" ? (
                <>
                  {!employee && !id && (
                    <nav aria-label="任务分类" className="filters">
                      <Link
                        className="px-3 py-2 aria-[current=page]:font-bold"
                        aria-current={
                          filter !== "requests" ? "page" : undefined
                        }
                        href={href("tasks")}
                      >
                        交接任务
                      </Link>
                      <Link
                        className="px-3 py-2 aria-[current=page]:font-bold"
                        aria-current={
                          filter === "requests" ? "page" : undefined
                        }
                        href={href("tasks") + "&filter=requests"}
                      >
                        资源申请
                      </Link>
                    </nav>
                  )}
                  {!employee && filter === "requests" ? (
                    <ToolRequests user={user} receipt={id} error={error} />
                  ) : (
                    <Handoffs user={user} id={id} error={error} />
                  )}
                </>
              ) : view === "devices" ? (
                <Devices
                  rows={rows}
                  id={id}
                  employeeId={employee ? user.id : undefined}
                />
              ) : current[0] === "accounts" && selected ? (
                <AccountDetail
                  employee={employee}
                  account={selected}
                  base={base}
                >
                  {!employee && (
                    <AccountOperations account={selected} error={error} />
                  )}
                </AccountDetail>
              ) : current[0] === "accounts" ? (
                <Subscriptions
                  employee={employee}
                  key={current[0] + filter}
                  rows={rows}
                  base={base}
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
              <div className={styles.welcome}>
                {employee ? (
                  <div className={styles.profile}>
                    <span aria-hidden="true">{user.name.slice(0, 1)}</span>
                    <div>
                      <small>欢迎回来，{user.name}</small>
                      <h1>{employee ? "员工工作台" : "管理员工作台"}</h1>
                    </div>
                  </div>
                ) : (
                  <h1>工作台</h1>
                )}
                <Link
                  className={styles.primary}
                  href={employee ? href("request") : requestUrl(true)}
                >
                  {employee ? "申请账号或电脑" : "处理资源申请"}{" "}
                  <ChevronRight size={16} />
                </Link>
              </div>
              <nav
                className={employee ? styles.metrics : styles.summaryStrip}
                aria-label="工作空间概况"
              >
                {[
                  {
                    label: employee ? "我的账号" : "团队账号",
                    value: rows.length,
                    target: "accounts",
                    Icon: KeyRound,
                  },
                  {
                    label: employee ? "工具平台" : "已分配员工",
                    value: employee
                      ? new Set(rows.map((a) => a.name)).size
                      : new Set(rows.map((a) => a.ownerId).filter(Boolean))
                          .size,
                    target: employee ? "accounts" : "people",
                    Icon: employee ? Boxes : Users,
                  },
                  {
                    label: "月度订阅费用",
                    value: money(monthly(rows)),
                    target: employee ? "accounts" : "costs",
                    Icon: Wallet,
                  },
                ].map(({ label, value, target, Icon }) => (
                  <Link key={label} href={href(target)}>
                    <div>
                      <small>{label}</small>
                      <strong>{value}</strong>
                    </div>
                    <Icon size={20} />
                  </Link>
                ))}
              </nav>
              <div className={styles.columns}>
                <section>
                  <h2>
                    待处理事项 <sup>{totalPending}</sup>
                  </h2>
                  {!totalPending && <p>暂无待处理事项。</p>}
                  {requests.map((r) => (
                    <Link
                      className="task"
                      key={"request-" + r.id}
                      href={requestUrl(true, r.id)}
                    >
                      <ClipboardList size={18} />
                      <div>
                        {r.tool}申请<small>申请人 · {r.applicant.name}</small>
                      </div>
                      <small data-review>待我处理 ›</small>
                    </Link>
                  ))}
                  {(employee
                    ? pending
                    : [...pending].sort(
                        (a, b) =>
                          Number(b.state === "待审核") -
                          Number(a.state === "待审核"),
                      )
                  ).map((t) => (
                    <a
                      className="task"
                      key={t.id}
                      href={
                        !employee &&
                        t.assignee.employment === "离职交接中" &&
                        ["return", "rotation"].includes(t.kind)
                          ? href("people") +
                            "&id=" +
                            employeeNumber(t.employeeId) +
                            "#handoff-" +
                            t.id
                          : href("tasks") + "&id=" + t.id
                      }
                    >
                      <ClipboardList size={18} />
                      <div>
                        {t.title}
                        <small>负责人 · {t.assignee.name}</small>
                      </div>
                      <small data-review={!employee && t.state === "待审核"}>
                        {!employee && t.state === "待审核"
                          ? "待我审核"
                          : t.state}
                      </small>
                    </a>
                  ))}
                </section>
                <div>
                  {!employee && (
                    <section>
                      <h2>员工索引</h2>
                      {roster.map((p) => (
                        <Link
                          key={p.id}
                          className="attention"
                          href={href("people") + "&id=" + employeeNumber(p.id)}
                        >
                          {p.name}
                          <small>
                            {p.employment}　{employeeNumber(p.id)} ›
                          </small>
                        </Link>
                      ))}
                      <Link className="text-action" href={href("people")}>
                        查看员工名册 ›
                      </Link>
                    </section>
                  )}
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
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
