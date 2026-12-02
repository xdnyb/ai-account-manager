import { db } from "@/lib/session";

import { submitToolRequest } from "@/app/actions";
import { Submit } from "./submit";

export async function ToolRequests({
  user,
  error,
  receipt,
}: {
  user: { id: number; role: string };
  error?: string;
  receipt?: string;
}) {
  const admin = user.role === "admin";
  const tools = await db.aiAccount.findMany({
    distinct: ["platform"],
    select: { platform: true },
  });
  const requests = await db.toolRequest.findMany({
    where: admin ? {} : { employeeId: user.id },
    include: { applicant: { select: { name: true } } },
    orderBy: { id: "desc" },
  });
  const submitted = requests.find((r) => String(r.id) === receipt);
  return (
    <>
      {!admin && (
        <section>
          <h2>填写申请</h2>
          <form className="request-form" action={submitToolRequest}>
            <label>
              工具平台
              <select name="tool">
                {tools
                  .map((a) => a.platform)
                  .map((tool) => (
                    <option key={tool}>{tool}</option>
                  ))}
              </select>
            </label>
            <label>
              使用原因
              <textarea
                name="reason"
                required
                maxLength={3000}
                rows={3}
                placeholder="请简述工作用途"
              />
            </label>
            {error && (
              <p role="alert">
                请选择列表中的工具，并填写 1 至 3000 字的使用原因。
              </p>
            )}
            <Submit>提交申请</Submit>
            {submitted && (
              <p role="status">
                已提交 {submitted.tool} 申请，编号 #{submitted.id}。
              </p>
            )}
          </form>
        </section>
      )}
      <section>
        <h2>{admin ? "员工提交的申请" : "我的申请记录"}</h2>
        {!requests.length && <p>暂无申请记录。</p>}
        {requests.map((r) => (
          <article key={r.id} className="border-t py-4">
            <h3>
              {r.tool} · #{r.id}
            </h3>
            <small>
              {r.applicant.name} ·{" "}
              {r.created.toLocaleString("zh-CN", {
                timeZone: "Asia/Shanghai",
                hour12: false,
              })}{" "}
              · 已提交
            </small>
            <p className="whitespace-pre-wrap break-words">{r.reason}</p>
          </article>
        ))}
      </section>
    </>
  );
}
