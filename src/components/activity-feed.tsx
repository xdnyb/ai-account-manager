import { db } from "@/lib/session";
import { employeeNumber } from "@/lib/employee-number";
import { requestUrl } from "@/lib/request-url";
import { WorkspaceLink } from "./workspace-link";

const reviews = ["发放资源", "拒绝申请"];
const handoffs = ["发起交接", "提交交接结果", "通过交接审核", "退回交接", "确认共用账号已改密"];
const actions = ["提交资源申请", ...reviews, ...handoffs];

export async function ActivityFeed({ user, full = false }: {
  user: { id: number; name: string; role: string };
  full?: boolean;
}) {
  const admin = user.role === "admin";
  const ownRequests = admin ? [] : await db.toolRequest.findMany({
    where: { employeeId: user.id }, select: { id: true },
  });
  const ownTasks = admin ? [] : await db.handoff.findMany({
    where: { employeeId: user.id }, select: { id: true },
  });
  const events = await db.auditEvent.findMany({
    where: {
      action: { in: actions },
      ...(admin ? {} : { OR: [
        { actor: user.name + " · " + employeeNumber(user.id) },
        ...ownTasks.map(({ id }) => ({ action: { in: handoffs }, detail: { endsWith: " · 交接 #" + id } })),
        ...ownRequests.map(({ id }) => ({
          action: { in: reviews }, detail: { startsWith: "#" + id + " · " },
        })),
      ] }),
    },
    orderBy: [{ created: "desc" }, { id: "desc" }],
    take: full ? undefined : 5,
  });
  function requestId(action: string, detail: string) {
    const match = action === "提交资源申请" ? / · #(\d+)$/.exec(detail)
      : reviews.includes(action) ? /^#(\d+) · /.exec(detail) : null;
    return match ? Number(match[1]) : 0;
  }
  const requestIds = [...new Set(events.map(event => requestId(event.action, event.detail)).filter(Boolean))];
  const requests = await db.toolRequest.findMany({
    where: { id: { in: requestIds }, ...(admin ? {} : { employeeId: user.id }) },
    select: { id: true, tool: true, applicant: { select: { name: true } } },
  });
  const byId = new Map(requests.map(r => [r.id, r]));
  const date = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", dateStyle: "medium", timeStyle: "short" });
  return <section className="activity-feed">
    <h2>{admin ? "申请与交接动态" : "我的申请与交接动态"}</h2>
    {!events.length && <p>暂无申请或交接记录。</p>}
    <ol>{events.map(event => {
      const request = byId.get(requestId(event.action, event.detail));
      const task = / · 交接 #(\d+)$/.exec(event.detail);
      const href = request ? requestUrl(admin, request.id) : task ? "/workspace?view=tasks&id=" + task[1] : null;
      let summary = event.action;
      if (request) {
        if (event.action === "提交资源申请") summary = "申请了" + request.tool;
        if (event.action === "发放资源") summary = "向" + request.applicant.name + "发放了" + request.tool;
        if (event.action === "拒绝申请") summary = "拒绝了" + request.applicant.name + "的" + request.tool + "申请";
      }
      const body = <><strong>{event.actor.split(" · ")[0]}</strong> {summary}
        <small>{request ? "申请 #" + request.id : event.detail}</small><time dateTime={event.created.toISOString()}>{date.format(event.created)}</time></>;
      return <li key={event.id}>{href ? <WorkspaceLink href={href}>{body}</WorkspaceLink> : <div>{body}</div>}</li>;
    })}</ol>
  </section>;
}
