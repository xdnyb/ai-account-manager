import { HandoffForm } from "./handoff-form";
import { employeeNumber } from "@/lib/employee-number";
import {WorkspaceLink as Link} from "./workspace-link";
import { db } from "@/lib/session";
import { ledger } from "@/lib/ledger";
import { handoff } from "@/app/actions";
import { Submit } from "./submit";
export async function Handoffs({
  user,
  id,
  error,
}: {
  user: { id: number; role: string };
  id?: string;
  error?: string;
}) {
  const admin = user.role === "admin",
    base = "/workspace?view=tasks";
  const accounts = admin ? await ledger() : [];
  const tasks = await db.handoff.findMany({
    where: admin ? {} : { employeeId: user.id },
    include: { assignee: { select: { name: true } } },
    orderBy: { id: "desc" },
  });
  const t = tasks.find((t) => String(t.id) === id);
  const people = admin
    ? await db.employee.findMany({
        where: { employment: "在职" },
        select: { id: true, name: true },
      })
    : [];
  return (
    <>
      {error && <p role="alert">操作未保存。请检查输入和当前任务状态。</p>}
      {id ? (
        <section>
          <Link back href={base}>‹ 返回任务列表</Link>
          {t ? (
            <>
              <h2>{t.title}</h2>
              <p role="status">
                {t.state} · 负责人 {t.assignee.name}
              </p>
              <p>
                {t.kind === "computerReturn" ? "电脑" : "账号"} {t.account} ·
                发起人 {t.createdBy}
              </p>
              {t.result && <p>员工处理结果：{t.result}</p>}
              {t.reviewedBy && (
                <p>
                  最近审核人：{t.reviewedBy}　{t.review}
                </p>
              )}
              {((t.employeeId === user.id &&
                ["待处理", "已退回"].includes(t.state)) ||
                (admin && t.state === "待审核")) && (
                <HandoffForm
                  task={t}
                  admin={admin && t.state === "待审核"}
                  recipients={people.filter((p) => p.id !== t.employeeId)}
                />
              )}
            </>
          ) : (
            <p>该任务不存在或不在你的工作范围内。</p>
          )}
        </section>
      ) : (
        <>
          <section>
            <h2>交接记录</h2>
            {tasks.map((t) => (
              <Link
                className="attention"
                href={base + "&id=" + t.id}
                key={t.id}
              >
                {t.title}
                <b>
                  {t.assignee.name} · {t.state} ›
                </b>
              </Link>
            ))}
            {!tasks.length && <p>暂无交接请求。</p>}
          </section>
          {admin && (
            <section>
              <h2>发起交接请求</h2>
              <form className="request-form" action={handoff}>
                <label>
                  交接事项
                  <input name="title" required maxLength={200} />
                </label>
                <label>
                  关联账号
                  <select name="account">
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} · {a.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  交给谁处理
                  <select name="employeeId">
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {employeeNumber(p.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <Submit operation="create">发起请求</Submit>
              </form>
            </section>
          )}
        </>
      )}
    </>
  );
}
