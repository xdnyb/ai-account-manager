import { ActionDialog } from "./action-dialog";
import { computerNumbers } from "@/lib/computer-numbers";
import {WorkspaceLink as Link} from "./workspace-link";
import { db } from "@/lib/session";
import { requestUrl } from "@/lib/request-url";
import { employeeNumber } from "@/lib/employee-number";
import { submitToolRequest, reviewRequest } from "@/app/actions";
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
  const admin = user.role === "admin",
    where = admin ? {} : { employeeId: user.id };
  if (receipt) {
    const id = Number(receipt);
    const r =
      Number.isSafeInteger(id) &&
      (await db.toolRequest.findFirst({
        where: { ...where, id },
        include: { applicant: true },
      }));
    if (!r)
      return (
        <section>
          找不到这份申请。 <Link back href={requestUrl(admin)}>返回列表</Link>
        </section>
      );
    const open = admin && r.state === "待处理";
    const issued =
      open && r.kind === "computer"
        ? await db.toolRequest.findMany({
            where: { deviceTag: { not: null } },
            select: { deviceTag: true },
          })
        : [];
    const used = new Set(issued.map((item) => item.deviceTag?.toUpperCase()));
    const available = computerNumbers.filter((number) => !used.has(number));
    const accounts =
      open && r.kind === "account"
        ? await db.aiAccount.findMany({
            where: {
              platform: r.tool,
              employeeId: null,
              shared: { none: {} },
              billing: { not: "stopped" },
            },
            orderBy: { id: "asc" },
          })
        : [];
    return (
      <section className="grid gap-3">
        <Link back className="text-action" href={requestUrl(admin)}>
          ‹ 返回申请列表
        </Link>
        <h2>
          {r.tool}申请 · #{r.id}
        </h2>
        <p>
          {r.applicant.name} · {employeeNumber(r.employeeId)} · {r.state}
        </p>
        <p className="whitespace-pre-wrap">申请原因：{r.reason}</p>
        {r.outcome && <p role="status">处理结果：{r.outcome}</p>}
        {error && (
          <p role="alert">
            未保存。请检查申请状态、员工在职状态、账号是否空闲或设备编号是否已登记。
          </p>
        )}
        {open && (
          <>
            <form action={reviewRequest} className="request-form">
              <input type="hidden" name="id" value={id} />
              {r.kind === "computer" ? (
                <label>
                  选择可发放的电脑
                  {available.length ? (
                    <select name="deviceTag" required>
                      {available.map((number) => (
                        <option key={number}>{number}</option>
                      ))}
                    </select>
                  ) : (
                    <span>暂无可用编号</span>
                  )}
                </label>
              ) : accounts.length ? (
                <label>
                  可分配的账号
                  <select name="accountId">
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.platform} {a.label} · {a.code ?? "DB-" + a.id}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p>
                  暂无可分配的 {r.tool} 账号。
                  <Link className="text-action" href="/workspace?view=accounts">
                    前往账号管理登记
                  </Link>
                </p>
              )}
              {(r.kind === "computer"
                ? available.length > 0
                : accounts.length > 0) && (
                <Submit operation="approve">
                  确认发放{r.kind === "computer" ? "电脑" : "账号"}
                </Submit>
              )}
            </form>
            <ActionDialog title="拒绝申请">
              <form action={reviewRequest} className="request-form">
                <input type="hidden" name="id" value={id} />
                <label>
                  告知员工原因
                  <textarea name="note" required maxLength={1000} />
                </label>
                <Submit operation="reject">确认拒绝</Submit>
              </form>
            </ActionDialog>
          </>
        )}
      </section>
    );
  }
  const requests = await db.toolRequest.findMany({
    where,
    include: { applicant: { select: { name: true } } },
    orderBy: { id: "desc" },
  });
  const tools = await db.aiAccount.findMany({
    distinct: ["platform"],
    select: { platform: true },
  });
  return (
    <>
      <section className="request-history">
        <div className="request-history-heading">
          <h2>{admin ? "员工资源申请" : "我的申请记录"}</h2>
          <ActionDialog title="申请账号或电脑" triggerLabel="新建申请">
            <form className="request-form" action={submitToolRequest}>
              <label>
                申请资源
                <select name="tool">
                  <optgroup label="AI 工具账号">
                    {tools.map((t) => (
                      <option key={t.platform}>{t.platform}</option>
                    ))}
                  </optgroup>
                  <optgroup label="办公设备">
                    <option value="device:computer">电脑</option>
                  </optgroup>
                </select>
              </label>
              <label>
                使用原因
                <textarea name="reason" required maxLength={3000} />
              </label>

              <Submit>提交申请</Submit>
            </form>
          </ActionDialog>
        </div>
        {error && <p role="alert">提交失败，请确认在职状态并填写用途。</p>}
        {!requests.length && <p>暂无申请记录。</p>}
        {requests.map((r) => (
          <Link className="request-history-card" key={r.id} href={requestUrl(admin, r.id)}>
            <span>
              {r.tool}申请 · {r.applicant.name} · #{r.id}
            </span>
            <b>{r.state} ›</b>
          </Link>
        ))}
      </section>
    </>
  );
}
