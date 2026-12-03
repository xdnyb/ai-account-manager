import { CostBreakdown } from "./cost-breakdown";
import { ActionDialog } from "./action-dialog";
import { deviceDirectory } from "@/lib/devices";
import { relationUrl } from "./relations";
import { employeeNumber } from "@/lib/employee-number";
import Link from "next/link";
import { db } from "@/lib/session";
import { ledger } from "@/lib/ledger";
import { type Account, money } from "@/lib/mock";
import { today } from "@/lib/dates";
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
      _count: { select: { accounts: true } },
      assignments: {
        where: {
          kind: { in: ["return", "rotation"] },
          state: { in: ["待处理", "已退回", "待审核"] },
        },
        orderBy: { id: "asc" },
      },
    },
    orderBy: { id: "desc" },
  });
  const devices = await deviceDirectory(accounts);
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
        <Link href="/workspace?view=people">‹ 返回员工名册</Link>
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
                    .filter((a) => !a.ownerId)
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
                  {!accounts.some((a) => !a.ownerId) && (
                    <p>暂无闲置账号，可先建档后分配。</p>
                  )}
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
              (d) =>
                d.holderId === p.id ||
                d.accounts.some((a) => a.ownerId === p.id),
            );
            if (!id)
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
                    <small>{p.employment}</small>
                  </div>
                  <strong>{p.name}</strong>
                  <small>
                    {employeeNumber(p.id)}
                    {p.role === "admin" && " · 管理员"}
                  </small>
                  <span>
                    套餐 ·{" "}
                    {[
                      ...new Set(assigned.map((a) => a.name + " " + a.plan)),
                    ].join("、") || "暂无"}
                  </span>
                  <span>
                    设备 · {equipment.map((d) => d.label).join("、") || "暂无"}
                  </span>
                </Link>
              );
            return (
              <article key={p.id}>
                <Link className="text-action" href="/workspace?view=people">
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
                      {p.role === "admin" ? "管理员" : "员工"} · {p.employment}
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
                              {p._count.accounts
                                ? "将为名下账号发起退回任务，全部审核完成后停用登录。"
                                : "已登记的共用账号会自动生成改密任务。若无待办将立即停用登录。"}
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
                                    .filter((a) => !a.ownerId && !a.sharedCount)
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
                                      (a) => a.ownerId && !assigned.includes(a),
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
                                (!a.ownerId && !a.sharedCount) ||
                                (a.ownerId && !assigned.includes(a)),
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
                        href={url("accounts", a.id)}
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
                        href={url("devices", d.id)}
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
export async function AccountOperations({
  account: a,
  error,
}: {
  account?: Account;
  error?: string;
}) {
  const people = await db.employee.findMany({
    where: { employment: "在职" },
    select: { id: true, name: true, email: true },
  });
  const assignee = (
    <label>
      使用员工
      <select required={!!a} name="employeeId">
        <option value="">{a ? "选择员工" : "暂不分配"}</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {employeeNumber(p.id)}
          </option>
        ))}
      </select>
    </label>
  );
  const identity = a && (
    <>
      <input type="hidden" name="assetId" value={a.dbId} />
      <input type="hidden" name="code" value={a.id} />
    </>
  );
  return (
    <div className="flex flex-wrap items-center gap-3">
      {error && <p role="alert">未保存。请检查金额、日期和当前分配状态。</p>}
      {!a ? (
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
            <label>
              下次到期日
              <input name="due" type="date" required />
            </label>
            {assignee}
            <Submit operation="new">登记账号</Submit>
          </form>
        </ActionDialog>
      ) : (
        <>
          <ActionDialog title={a.owner ? "退回账号" : "分配账号"}>
            <form className="request-form mt-4" action={changeAccount}>
              {identity}
              {a.owner ? (
                <p>向 {a.owner} 发起退回请求，管理员审核通过后释放账号。</p>
              ) : (
                assignee
              )}
              <Submit operation={a.owner ? "return" : "assign"}>
                {a.owner ? "发起退回任务" : "确认分配"}
              </Submit>
            </form>
          </ActionDialog>
          <ActionDialog title="登记续费付款">
            <form className="request-form mt-4" action={changeAccount}>
              {identity}
              <input type="hidden" name="cycle" value={a.renew} />
              <label>
                实付金额（元）
                <input
                  name="fee"
                  type="number"
                  defaultValue={a.fee}
                  min="0"
                  step=".01"
                  required
                />
              </label>
              <label>
                付款日期
                <input
                  name="paidOn"
                  type="date"
                  defaultValue={today()}
                  max={today()}
                  required
                />
              </label>
              <label>
                新的到期日
                <input name="due" type="date" required />
              </label>
              <Submit operation="renew">保存付款并更新到期日</Submit>
            </form>
          </ActionDialog>
        </>
      )}
    </div>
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
      .filter((a) => !a.ownerId && !a.sharedCount)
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
            <input
              aria-label="付款月份"
              type="month"
              name="filter"
              defaultValue={selected}
              required
            />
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
