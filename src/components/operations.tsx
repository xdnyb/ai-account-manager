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
  grantShared,
} from "@/app/lifecycle";
import { Submit } from "./submit";

import { HandoffForm } from "./handoff-form";

export async function Staff({
  error,
  receipt,
}: {
  error?: string;
  receipt?: string;
}) {
  const people = await db.employee.findMany({
    where: { role: "employee" },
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
  const accounts = await ledger();
  return (
    <>
      <section>
        <div className="flex items-baseline justify-between gap-4">
          <h2>员工名册</h2>
          <a className="text-action" href="#add-person">
            新增员工
          </a>
        </div>

        {people.map((p) => {
          const identity = p.name + " · " + employeeNumber(p.id);
          const count = p._count.accounts;
          const event =
            receipt?.split("-")[1] === String(p.id)
              ? receipt.split("-")[0]
              : "";
          const message =
            event === "created"
              ? "已创建" + identity
              : p.employment === "已离职"
                ? identity + " 已完成离职，系统登录已停用。"
                : event === "approved"
                  ? "本项已收回，还剩 " + count + " 个账号。"
                  : event === "returned"
                    ? "已退回，等待员工补充。"
                    : "已开始离职交接。";
          return (
            <details
              className="border-t"
              key={p.id + event}
              open={Boolean(event) || p.employment === "离职交接中"}
            >
              <summary
                id={"staff-" + p.id}
                autoFocus={Boolean(event)}
                className="cursor-pointer rounded py-4 px-2 hover:bg-slate-50 focus-visible:outline-2"
              >
                <strong>{p.name}</strong> · {employeeNumber(p.id)}　
                {p.employment} · {count} 个账号
              </summary>
              <div className="grid gap-3 px-3 pb-4">
                {event && (
                  <p role="status" className="font-medium">
                    {message}
                  </p>
                )}
                {count ? (
                  <Link
                    className="text-action"
                    href={"/workspace?view=people&id=" + employeeNumber(p.id)}
                  >
                    查看关联账号 ›
                  </Link>
                ) : (
                  <p>尚未分配专属账号</p>
                )}
                {p.shared.length > 0 && (
                  <div>
                    <b>共用账号</b>
                    {p.shared.map((v) => (
                      <p key={v.accountId}>
                        {v.account.platform} ·{" "}
                        {v.account.code ?? "DB-" + v.accountId}
                      </p>
                    ))}
                  </div>
                )}
                {p.employment === "在职" &&
                  accounts.some(
                    (a) => !p.shared.some((v) => v.accountId === a.dbId),
                  ) && (
                    <details>
                      <summary>登记共用账号使用权</summary>
                      <form action={grantShared} className="request-form">
                        <input type="hidden" name="employeeId" value={p.id} />
                        <label>
                          共用账号
                          <select name="accountId">
                            {accounts
                              .filter(
                                (a) =>
                                  !p.shared.some((v) => v.accountId === a.dbId),
                              )
                              .map((a) => (
                                <option value={a.dbId} key={a.id}>
                                  {a.name} · {a.id}
                                </option>
                              ))}
                          </select>
                        </label>
                        <Submit>确认登记使用人</Submit>
                      </form>
                    </details>
                  )}
                {p.employment === "在职" && (
                  <details>
                    <summary>办理离职</summary>
                    <form action={offboard}>
                      <input type="hidden" name="employeeId" value={p.id} />
                      <p>
                        {identity} ·
                        {p._count.accounts
                          ? "将为名下账号发起退回任务，全部审核完成后停用登录。"
                          : "已登记的共用账号会自动生成改密任务。若无待办将立即停用登录。"}
                      </p>
                      <details>
                        <summary>补充未登记的共用账号</summary>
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
                      </details>
                      <Submit>
                        {count
                          ? "为" + p.name + "发起 " + count + " 项账号交接"
                          : "确认办理离职"}
                      </Submit>
                    </form>
                  </details>
                )}
                {p.employment === "离职交接中" && (
                  <div className="mt-3">
                    <h3>离职交接 · 尚有 {p._count.accounts} 个账号待收回</h3>
                    {p.assignments.map((task) => (
                      <div key={task.id} className="mt-3 border-l-2 pl-4">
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
                                (v) => v.id !== p.id && v.employment === "在职",
                              )
                              .map(({ id, name }) => ({ id, name }))}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </section>
      <section id="add-person">
        {" "}
        <details open>
          <summary>新增员工</summary>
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
        </details>
        {error && (
          <p role="alert">
            {error === "review"
              ? "审核未保存。退回时请填写原因，并确认交接仍待审核。"
              : error === "occupied"
                ? "所选账号刚被占用，请重新选择。"
                : "请输入 1 至 80 个字符的姓名。"}
          </p>
        )}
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
    where: { role: "employee", employment: "在职" },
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
    <section>
      {error && <p role="alert">未保存。请检查金额、日期和当前分配状态。</p>}
      {!a ? (
        <details>
          <summary>新建 AI 账号</summary>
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
        </details>
      ) : (
        <>
          <details>
            <summary>{a.owner ? "退回账号" : "分配账号"}</summary>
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
          </details>
          <details className="mt-3">
            <summary>登记续费付款</summary>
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
          </details>
        </>
      )}
    </section>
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
  const labels = ["按账号", "按员工", "按工具"];
  const label = dimension && labels.includes(dimension) ? dimension : labels[0];
  const sums = new Map<string, number>();
  for (const p of payments) {
    const key =
      label === "按员工"
        ? p.owner + (p.employeeId ? " · " + employeeNumber(p.employeeId) : "")
        : label === "按工具"
          ? p.tool
          : p.code + " · " + p.tool;
    sums.set(key, (sums.get(key) ?? 0) + p.cents);
  }
  const budgets = new Map<string, number>();
  for (const a of rows) {
    const key =
      label === "按员工"
        ? a.owner
          ? a.owner + " · " + a.ownerNumber
          : "未分配"
        : label === "按工具"
          ? a.name
          : a.id + " · " + a.name;
    budgets.set(key, (budgets.get(key) ?? 0) + Math.round(a.fee * 100));
  }
  return (
    <>
      <section>
        <form className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="view" value="costs" />
          <input type="hidden" name="id" value={label} />
          <label>
            付款月份{" "}
            <input
              name="filter"
              type="month"
              defaultValue={selected}
              required
            />
          </label>
          <button className="text-action">查看</button>
        </form>
        <h2 className="mt-5">
          {selected} 实付{" "}
          {money(payments.reduce((n, p) => n + p.cents, 0) / 100)}
        </h2>
        <p>
          按付款日期统计，保留登记时的使用人。当前月费预算{" "}
          {money(rows.reduce((n, a) => n + Math.round(a.fee * 100), 0) / 100)}。
        </p>
      </section>

      <section>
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
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>{label.slice(1)}</th>
                <th>所选月实付</th>
                <th>当前月费预算</th>
              </tr>
            </thead>
            <tbody>
              {[...new Set([...sums.keys(), ...budgets.keys()])].map((k) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{money((sums.get(k) ?? 0) / 100)}</td>
                  <td>{money((budgets.get(k) ?? 0) / 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
