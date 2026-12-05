import { RenewalCalendar } from "./calendar";
import { ActivityFeed } from "./activity-feed";
import { RestorePosition, WorkspaceLink } from "./workspace-link";
import { employeeNumber } from "@/lib/employee-number";
import Link from "next/link";
import { requestUrl } from "@/lib/request-url";
import { money, monthly } from "@/lib/mock";
import styles from "./admin-home.module.css";
import {
  Bell,
  Inbox,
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
import { AccountDetail } from "./account-detail";
import { Subscriptions } from "./subscriptions";
import { status, billingIssues, issueKey } from "@/lib/mock";
import { Brand } from "./brand";
import { ledger } from "@/lib/ledger";
import { today, dueSoon } from "@/lib/dates";
import { AccountOperations, Staff, Costs } from "./operations";
import { adminViews, employeeViews } from "@/lib/workspace";
import { ModulePanel } from "./module-panel";
const icons = {
  inbox: Inbox,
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
  category = "全部",
}: {
  view?: string;
  id?: string;
  error?: string;
  receipt?: string;
  filter?: string;
  category?: string;
}) {
  const user = await currentUser();
  const employee = user.role !== "admin";
  const views = employee ? employeeViews : adminViews;
  const links = Object.entries(views);
  const resourceViews = ["accounts", "people", "devices", "costs"];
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
  const openTasks = await db.handoff.findMany({
    where: {
      ...(employee ? { employeeId: user.id } : {}),
    },
    include: { assignee: { select: { name: true, employment: true } } },
    orderBy: { id: "desc" },
  });
  const requests = await db.toolRequest.findMany({
    where: employee ? {employeeId:user.id} : {},
    include: {applicant:{select:{name:true}}}, orderBy:{id:"desc"},
  });
  const pending = openTasks.filter(t => (t.employeeId === user.id && ["待处理","已退回"].includes(t.state)) || (!employee && t.state === "待审核"));
  const checks = employee
    ? []
    : rows
        .map((a) => ({ a, reasons: billingIssues(a, rows) }))
        .filter(
          ({ a, reasons }) =>
            reasons.length && a.reviewKey !== issueKey(a, reasons),
        );
  const reminders = rows
    .map((a) => ({
      a,
      reasons: [
        ...(checks.find((c) => c.a.dbId === a.dbId)?.reasons ?? []),
        ...(dueSoon(a.renew) ? [a.renew + " 续费"] : []),
      ],
    }))
    .filter((c) => c.reasons.length);
  const totalPending = pending.length + requests.filter(r => !employee && r.state === "待处理").length;
  const count = totalPending + reminders.length;
  const selected = rows.find(a => a.id === id);
  const role = employee ? "普通员工" : "管理员";
  const mail = ["inbox","tasks"].includes(view);
  const dashboard = !employee && (view === "overview" || resourceViews.includes(view));
  const kinds = ["账号","人员","设备","费用"];
  const activeKind = view === "overview" ? "总览" : kinds[resourceViews.indexOf(view)];
  const mailUrl = (folder:string, tab:string) => href("inbox") + "&" + new URLSearchParams({filter:folder, category:tab});
  const folder = filter === "pending" ? "pending" : "received";
  const messages = [
    ...requests.map(r => ({key:"r"+r.id, category:"资源申请", who:r.applicant.name, title:r.tool+"申请", state:r.state, pending:!employee && r.state === "待处理", date:r.created.toISOString(), href:requestUrl(!employee,r.id)})),
    ...openTasks.map(t => ({key:"t"+t.id,category:"交接任务",who:t.assignee.name,title:t.title,state:t.state,pending:pending.some(p=>p.id===t.id),date:t.created.toISOString(),href:href("tasks")+"&id="+t.id})),
    ...reminders.map(({a,reasons}) => ({key:"a"+a.dbId,category:"订阅提醒",who:a.id,title:a.name+" · "+reasons.join(" · "),state:"待核对",pending:true,date:"",href:href("accounts")+"&id="+encodeURIComponent(a.id)})),
  ].sort((a,b)=>b.date.localeCompare(a.date));
  const visible = messages.filter(m=>(folder !== "pending" || m.pending) && (category === "全部" || category === m.category));
  const due = rows.filter(a=>dueSoon(a.renew)).sort((a,b)=>a.renew.localeCompare(b.renew));
  const renewalCalendar = <RenewalCalendar day={today()} items={rows.filter(a=>a.renew).map(a=>({id:a.id,name:a.name,due:a.renew,fee:a.fee}))}/>;
  const peopleCount = dashboard && activeKind === "总览" ? await db.employee.count() : 0;
  return (
    <div className={"shell" + (mail || dashboard ? " double-shell" : "")}>
      <header>
        <Brand />
        <span className="workspace-location">
          工作空间 <ChevronRight size={14} /> {!employee && (view === "overview" || resourceViews.includes(view)) ? "工作台" : current[1]}
        </span>
        <Link className="inbox-bell" href={mailUrl("pending","全部")} aria-label={`事务中心，${totalPending + reminders.length} 项待处理`} aria-current={view === "inbox" ? "page" : undefined}>
          <Bell size={20} />
          {totalPending + reminders.length > 0 && <span>{totalPending + reminders.length}</span>}
        </Link>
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
            .filter(([key]) => key !== "tasks" && (employee ? key !== "people" : !resourceViews.includes(key)))
            .map(([key, label]) => {
              const Icon = icons[key as keyof typeof icons];
              return (
                <Link
                  href={href(key)}
                  key={key}
                  aria-current={current[0] === key || (key === "inbox" && view === "tasks") || (!employee && key === "overview" && resourceViews.includes(view)) ? "page" : undefined}
                >
                  <Icon />
                  {!employee && key === "overview" ? "工作台" : label}
                </Link>
              );
            })}
        </nav>
      </aside>
      {(mail || dashboard) && <aside className="secondary-sidebar">
        <small>{mail ? "事务中心" : "工作台"}</small>
        <nav aria-label={mail ? "邮箱文件夹" : "工作台视图"}>
          {mail ? <>
            <Link href={mailUrl("received","全部")} aria-current={folder==="received" && filter!=="activity" ? "page":undefined}><Inbox/>收到的</Link>
            <Link href={mailUrl("pending","全部")} aria-current={folder==="pending" ? "page":undefined}><span aria-hidden>☆</span>待处理 <b>{count}</b></Link>
            <Link href={href("inbox")+"&filter=activity"} aria-current={filter==="activity"?"page":undefined}>处理记录</Link>
          </> : ["总览",...kinds].map(k=><Link key={k} href={k==="总览"?base:href(resourceViews[kinds.indexOf(k)])} aria-current={activeKind===k?"page":undefined}>{k}</Link>)}
        </nav>
      </aside>}
      <main key={[current[0], id, filter].join("/")} id="overview">
        <RestorePosition />
        <div
          className={
            current[0] === "overview"
              ? `content workbench-home ${styles.home}`
              : "content"
          }
        >
          {current[0] !== "overview" ? (
            <>
              {!(id && ["people", "devices", "accounts"].includes(view)) && (
                <div className="heading mb-6">
                  <h1>{current[1]}</h1>
                  {!employee && view === "accounts" && !selected ? (
                    <AccountOperations error={error} />
                  ) : view === "inbox" ? null : (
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
              {mail && filter !== "activity" && <nav className="mail-categories" aria-label="事务类型">
                {["全部","资源申请","交接任务","订阅提醒"].map(tab=><Link key={tab} href={mailUrl(folder,tab)} aria-current={(view==="tasks" ? filter==="requests"?"资源申请":"交接任务" : category)===tab?"page":undefined}>{tab}</Link>)}
              </nav>}
              {view === "inbox" ? (
                filter === "activity" ? <ActivityFeed user={user} full /> : <section className="message-list">
                  {!employee && category==="交接任务" && <Link className="text-action" href={href("tasks")}>管理交接任务 ›</Link>}
                  {visible.map(m=><WorkspaceLink className="message-row" data-complete={["已发放","已拒绝","已归还","已完成"].includes(m.state)} key={m.key} href={m.href}><span aria-label={m.pending?"待处理":"已跟进"}>{m.pending?"★":"·"}</span><b>{m.who}</b><strong>{m.title}</strong><small>{m.state}</small></WorkspaceLink>)}
                  {!visible.length && <p>这里没有{folder==="pending"?"待处理的":""}事务。</p>}
                </section>
              ) : view === "costs" ? (
                <><Costs month={filter} dimension={id} />{renewalCalendar}</>
              ) : view === "people" ? (
                <Staff rows={rows} id={id} error={error} receipt={receipt} />
              ) : current[0] === "request" ? (
                <ToolRequests user={user} error={error} receipt={id} />
              ) : view === "tasks" ? (
                <>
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
                  error={error}
                  reasons={
                    checks.find((c) => c.a.dbId === selected.dbId)?.reasons ??
                    []
                  }
                  returnId={
                    openTasks.find(
                      (t) => t.assetId === selected.dbId && t.kind === "return",
                    )?.id
                  }
                />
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
                  <div>
                    <h1>{activeKind === "总览" ? "工作总览" : activeKind}</h1>
                  </div>
                )}
                {employee && <Link className={styles.primary} href={href("request")}>
                  申请账号或电脑 <ChevronRight size={16} />
                </Link>}
              </div>
              <div className="team-workbench">
                {employee ? (
                  <ActivityFeed user={user} />
                ) : (<>
                  <div className="overview-metrics">
                    {[[mailUrl("pending","全部"),"待处理事务",count],[href("people"),"员工总数",peopleCount],[mailUrl("pending","订阅提醒"),"已到期及近七天续费",due.length],[base+"?view=costs","每月订阅费用",money(monthly(rows))]].map(([url,label,value])=><Link href={String(url)} key={label}><small>{label}</small><strong>{value}</strong></Link>)}
                  </div>
                  {renewalCalendar}
                  <ActivityFeed user={user}/>
                </>)}{" "}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
