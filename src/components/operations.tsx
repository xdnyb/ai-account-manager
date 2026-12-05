import { DateField } from "./calendar";
import { resourceUrl } from "./relations";
import { Assignee } from "./account-detail";
import { CostBreakdown } from "./cost-breakdown";
import { ActionDialog } from "./action-dialog";
import { deviceDirectory } from "@/lib/devices";
import { relationUrl } from "./relations";
import { employeeNumber } from "@/lib/employee-number";
import {WorkspaceLink as Link} from "./workspace-link";
import { db } from "@/lib/session";
import { ledger } from "@/lib/ledger";
import { type Account, money } from "@/lib/mock";
import { today, dueSoon } from "@/lib/dates";
import {
  addStaff,
  changeAccount,
  offboard,
  assignStaffAccount,
} from "@/app/lifecycle";
import { Submit } from "./submit";

import { HandoffForm } from "./handoff-form";

export async function Staff({
  id,
  rows: accounts,
  error,
  receipt,
}: {
  id?: string;
  rows: Account[];
  error?: string;
  receipt?: string;
}) {
  const people = await db.employee.findMany({
    include: {
      shared: {
        include: { account: { select: { code: true, platform: true } } },
      },
      _count: { select: {
        accounts: true,
        requests: { where: { state: "待处理" } },
        assignments: { where: { state: { in: ["待处理", "已退回", "待审核"] } } },
      } },
      assignments: {
        where: {
          kind: { in: ["return", "rotation", "computerReturn"] },
          state: { in: ["待处理", "已退回", "待审核"] },
        },
        orderBy: { id: "asc" },
      },
    },
    orderBy: { id: "desc" },
  });
  const devices = await deviceDirectory(accounts);
  people.sort((a,b)=>Number(a.employment==="已离职")-Number(b.employment==="已离职"));
  const person =
    people.find((p) => employeeNumber(p.id) === id || p.email === id) ??
    (people.filter((p) => p.name === id).length === 1
      ? people.find((p) => p.name === id)
      : undefined);
  const url = (view: string, key: string) =>
    relationUrl("/workspace", view, key);
  if (id && !person)
    return (
      <section>
        <Link back href="/workspace?view=people">‹ 返回员工名册</Link>
        <p>没有找到这位员工。</p>
      </section>
    );
  return (
    <>
      <section>
        {!id && (
          <div className="flex items-baseline justify-between gap-4">
            <h2>员工名册</h2>
            <ActionDialog title="新增员工">
              <form action={addStaff} className="request-form mt-4">
                <label>
                  姓名
                  <input name="name" required maxLength={80} />
                </label>
                <fieldset>
                  <legend>入职需要分配的账号</legend>
                  {accounts
                    .filter(
                      (a) =>
                        a.billing !== "stopped" && !a.ownerId && !a.sharedCount,
                    )
                    .map((a) => (
                      <label key={a.id}>
                        <input
                          type="checkbox"
                          name="initialAccount"
                          value={a.dbId}
                        />{" "}
                        {a.name} · {a.plan} · {a.id}
                      </label>
                    ))}
                  {!accounts.some(
                    (a) =>
                      a.billing !== "stopped" && !a.ownerId && !a.sharedCount,
                  ) && <p>暂无闲置账号，可先建档后分配。</p>}
                </fieldset>
                <Submit>创建员工</Submit>
              </form>
            </ActionDialog>
          </div>
        )}
        {error && (
          <p role="alert">
            {error === "assignment"
              ? "分配未保存，请重新选择可用账号。"
              : error === "review"
                ? "审核未保存。退回时请填写原因，并确认交接仍待审核。"
                : error === "occupied"
                  ? "所选账号刚被占用，请重新选择。"
                  : "请输入 1 至 80 个字符的姓名。"}
          </p>
        )}
        <div className={id ? undefined : "directory-grid"}>
          {(person ? [person] : people).map((p) => {
            const identity = p.name + " · " + employeeNumber(p.id);
            const count = p._count.accounts;
            const event =
              receipt?.split("-")[1] === String(p.id)
                ? receipt.split("-")[0]
                : "";
            const message =
              event === "assigned"
                ? "账号已添加到使用中的账号。"
                : event === "created"
                  ? "已创建" + identity
                  : p.employment === "已离职"
                    ? identity + " 已完成离职，系统登录已停用。"
                    : event === "approved"
                      ? "本项已收回，还剩 " + count + " 个账号。"
                      : event === "returned"
                        ? "已退回，等待员工补充。"
                        : "已开始离职交接。";
            const assigned = accounts.filter(
              (a) =>
                a.ownerId === p.id ||
                p.shared.some((v) => v.accountId === a.dbId),
            );
            const equipment = devices.filter(
              (d) => d.holderId === p.id || d.users.includes(p.id),
            );
            if (!id) {
              const owned = assigned.filter(a => a.ownerId === p.id);
              const renewals = owned.filter(a => a.fee > 0 && dueSoon(a.renew));
              const attention = [
                p._count.requests && `待审批申请 · ${p._count.requests} 项`,
                p._count.assignments && `待交接 · ${p._count.assignments} 项`,
                renewals.length && `待续费 · ${renewals.map(a => a.id).join("、")}`,
              ].filter(Boolean);
              return (
                <Link
                  key={p.id}
                  className="directory-card"
                  href={url("people", employeeNumber(p.id))}
                >
                  <div className="directory-top">
                    <span className="directory-emoji" aria-hidden>
                      🧑‍💼
                    </span>
                    <small data-employment={p.employment}>{p.employment}</small>
                  </div>
                  <strong>{p.name}</strong>
                  <small>
                    {employeeNumber(p.id)}
                    {p.role === "admin" && " · 管理员"}
                  </small>
                  {attention.length ? <div className="staff-attention">
                    {attention.map(text=><span key={String(text)}>{text}</span>)}
                  </div> : <div className="staff-usage">
                    <span>负责账号月费 <b>{money(owned.reduce((sum,a)=>sum+a.fee,0))}</b></span>
                    <span>领用或使用 <b>{equipment.length} 台设备</b></span>
                  </div>}
                </Link>
              );
            }
            return (
              <article key={p.id}>
                <Link back className="text-action" href="/workspace?view=people">
                  ‹ 返回员工名册
                </Link>
                <div className="person-header">
                  <span className="directory-emoji" aria-hidden>
                    🧑‍💼
                  </span>
                  <div>
                    <h1>{p.name}</h1>
                    <small>
                      {employeeNumber(p.id)} ·{" "}
                      {p.role === "admin" ? "管理员" : "员工"} · <span data-employment={p.employment}>{p.employment}</span>
                    </small>
                  </div>
                  {p.role !== "admin" && p.employment === "在职" && (
                    <details className="person-menu">
                      <summary>更多操作</summary>
                      <div>
                        <ActionDialog title="办理离职">
                          <form className="request-form" action={offboard}>
                            <input
                              type="hidden"
                              name="employeeId"
                              value={p.id}
                            />
                            <p>
                              {identity} ·
                              系统将核对账号退回、共用账号改密和已发放电脑。全部处理后停用登录。
                            </p>
                            <fieldset>
                              <legend>补充未登记的共用账号</legend>
                              <p>
                                勾选需要改密的账号。每项由管理员确认后才能办结离职。
                              </p>
                              {accounts.map((a) => (
                                <label className="block" key={a.id}>
                                  <input
                                    type="checkbox"
                                    name="rotate"
                                    value={a.dbId}
                                  />{" "}
                                  {a.name} · {a.id}
                                </label>
                              ))}
                            </fieldset>
                            <Submit>
                              {count
                                ? "为" +
                                  p.name +
                                  "发起 " +
                                  count +
                                  " 项账号交接"
                                : "确认办理离职"}
                            </Submit>
                          </form>
                        </ActionDialog>
                      </div>
                    </details>
                  )}
                </div>
                <div
                  className={
                    "person-resources" +
                    (p.employment === "离职交接中" ? " review-desk" : "")
                  }
                >
                  {event && <p role="status">{message}</p>}
                  <div>
                    <div className="resource-heading">
                      <h3>使用中的账号</h3>
                      {p.employment === "在职" && (
                        <ActionDialog title="分配账号">
                          <form
                            action={assignStaffAccount}
                            className="request-form"
                          >
                            <input
                              type="hidden"
                              name="employeeId"
                              value={p.id}
                            />
                            <label>
                              为{p.name}选择账号
                              <select required name="selection" defaultValue="">
                                <option value="" disabled>
                                  选择分配方式及账号
                                </option>
                                <optgroup label="分配专属账号">
                                  {accounts
                                    .filter(
                                      (a) =>
                                        a.billing !== "stopped" &&
                                        !a.ownerId &&
                                        !a.sharedCount,
                                    )
                                    .map((a) => (
                                      <option
                                        key={a.id}
                                        value={"primary:" + a.dbId}
                                      >
                                        {a.name} {a.plan} · {a.id}
                                      </option>
                                    ))}
                                </optgroup>
                                <optgroup label="加入共用账号">
                                  {accounts
                                    .filter(
                                      (a) =>
                                        a.billing !== "stopped" &&
                                        a.ownerId &&
                                        !assigned.includes(a),
                                    )
                                    .map((a) => (
                                      <option
                                        key={a.id}
                                        value={"shared:" + a.dbId}
                                      >
                                        {a.name} {a.plan} · {a.id}（{a.owner}
                                        负责）
                                      </option>
                                    ))}
                                </optgroup>
                              </select>
                            </label>
                            {accounts.some(
                              (a) =>
                                (a.billing !== "stopped" &&
                                  !a.ownerId &&
                                  !a.sharedCount) ||
                                (a.billing !== "stopped" &&
                                  a.ownerId &&
                                  !assigned.includes(a)),
                            ) ? (
                              <Submit>确认分配</Submit>
                            ) : (
                              <p>暂无可分配的账号。</p>
                            )}
                          </form>
                        </ActionDialog>
                      )}
                    </div>
                    {assigned.map((a) => (
                      <Link
                        className="resource-row"
                        key={a.id}
                        href={resourceUrl("账号", a.id)}
                      >
                        <span>
                          <strong>
                            {a.name} {a.plan}
                          </strong>
                          <small>{a.id}</small>
                        </span>
                        <span>
                          {a.ownerId === p.id
                            ? a.sharedCount
                              ? "主要负责人"
                              : "专属"
                            : "共用"}
                          　›
                        </span>
                      </Link>
                    ))}
                    {!assigned.length && <p>暂无账号</p>}
                  </div>
                  <div>
                    <div className="resource-heading">
                      <h3>领用与使用的设备</h3>
                    </div>
                    {equipment.map((d) => (
                      <Link
                        className="resource-row"
                        key={d.id}
                        href={resourceUrl("设备", d.id)}
                      >
                        <strong>{d.label}</strong>
                        <span>
                          {d.holderId === p.id ? "已领用" : "账号使用设备"}　›
                        </span>
                      </Link>
                    ))}
                    {!equipment.length && <p>暂无设备</p>}
                  </div>
                  {p.employment === "离职交接中" && (
                    <div id="person-handoff">
                      <h3>离职交接 · {p.assignments.length} 项待处理</h3>
                      {p.assignments.map((task) => (
                        <div
                          key={task.id}
                          id={"handoff-" + task.id}
                          className="review-entry"
                        >
                          <b>
                            {task.kind === "rotation"
                              ? "共用账号改密"
                              : task.kind === "computerReturn"
                                ? "电脑归还"
                                : "账号退回"}{" "}
                            · {task.account}
                          </b>
                          <p>
                            {task.state === "待处理"
                              ? "等待员工提交退回结果"
                              : task.state === "待审核"
                                ? "待管理员审核"
                                : "待员工补充"}
                          </p>
                          {task.result && <p>员工处理结果：{task.result}</p>}
                          {task.review && <p>上次审核意见：{task.review}</p>}
                          {task.state === "待审核" && (
                            <HandoffForm
                              task={task}
                              admin
                              staff
                              recipients={people
                                .filter(
                                  (v) =>
                                    v.id !== p.id && v.employment === "在职",
                                )
                                .map(({ id, name }) => ({ id, name }))}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
export function AccountOperations({ error }: { error?: string }) {
  return (
    <>
      {error && <p role="alert">未保存，请检查账号信息。</p>}
      <ActionDialog title="新建 AI 账号">
        <form className="request-form mt-4" action={changeAccount}>
          <label>
            工具名称
            <input name="platform" required maxLength={80} />
          </label>
          <label>
            订阅方案
            <input name="plan" required maxLength={80} />
          </label>
          <label>
            月费（元）
            <input name="fee" type="number" min="0" step=".01" required />
          </label>
          <DateField name="due" label="下次到期日" />
          <label>
            注册名义
            <input name="registrant" required maxLength={160} />
          </label>
          <label>
            付款方
            <input name="payer" required maxLength={160} />
          </label>
          <Assignee />
          <Submit operation="new">登记账号</Submit>
        </form>
      </ActionDialog>
    </>
  );
}
export async function Costs({
  month,
  dimension,
}: {
  month: string;
  dimension?: string;
}) {
  const selected = /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ? month
    : today().slice(0, 7);
  const [payments, rows] = await Promise.all([
    db.payment.findMany({
      where: { paidOn: { startsWith: selected } },
      orderBy: { paidOn: "desc" },
    }),
    ledger(),
  ]);
  const labels = ["按工具", "按员工", "按账号"];
  const label = dimension && labels.includes(dimension) ? dimension : labels[0];
  const items = rows.map((a) => ({
    code: a.id,
    tool: a.name,
    plan: a.plan,
    owner: a.ownerId ? a.owner + " · " + a.ownerNumber : "未分配负责人",
    cents: Math.round(a.fee * 100),
  }));
  const total = items.reduce((sum, a) => sum + a.cents, 0) / 100;
  const idle =
    rows
      .filter((a) => a.billing !== "stopped" && !a.ownerId && !a.sharedCount)
      .reduce((sum, a) => sum + Math.round(a.fee * 100), 0) / 100;
  return (
    <>
      <section>
        <div className="cost-summary">
          <div>
            <small>当前每月订阅</small>
            <strong>{money(total)}</strong>
          </div>
          <span>其中 {money(idle)} 来自闲置账号</span>
        </div>
        <nav aria-label="费用统计维度" className="filters">
          {labels.map((item) => (
            <Link
              key={item}
              className="rounded px-3 py-2 aria-[current=page]:bg-indigo-100"
              aria-current={label === item ? "page" : undefined}
              href={
                "/workspace?view=costs&filter=" +
                selected +
                "&id=" +
                encodeURIComponent(item)
              }
            >
              {item}
            </Link>
          ))}
        </nav>
        {label === "按员工" && <p>共用账号的月费全额计入主要负责人。</p>}
        <CostBreakdown key={label} rows={items} dimension={label} />
      </section>
      <section>
        <div className="resource-heading">
          <h2>实际付款</h2>
          <form className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="view" value="costs" />
            <input type="hidden" name="id" value={label} />
            <DateField label="付款月份" name="filter" months initial={selected} />
            <button className="text-action">查看</button>
          </form>
        </div>
        <p>
          {selected} 实付{" "}
          <strong>
            {money(payments.reduce((sum, p) => sum + p.cents, 0) / 100)}
          </strong>
        </p>
        {payments.map((p) => (
          <div className="resource-row" key={p.id}>
            <span>
              <strong>
                {p.tool} · {p.code}
              </strong>
              <small>
                {p.paidOn} · {p.owner}
                {p.employeeId ? " · " + employeeNumber(p.employeeId) : ""}
              </small>
            </span>
            <strong>{money(p.cents / 100)}</strong>
          </div>
        ))}
        {!payments.length && <p>本月暂无付款记录。</p>}
      </section>
    </>
  );
}
