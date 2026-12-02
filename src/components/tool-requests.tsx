import { computerNumbers } from "@/lib/computer-numbers";
import Link from "next/link";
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
          找不到这份申请。 <Link href={requestUrl(admin)}>返回列表</Link>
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
            where: { platform: r.tool, employeeId: null },
            orderBy: { id: "asc" },
          })
        : [];
    return (
      <section className="grid gap-3">
        <Link className="text-action" href={requestUrl(admin)}>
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
            <details>
              <summary>拒绝申请</summary>
              <form action={reviewRequest} className="request-form">
                <input type="hidden" name="id" value={id} />
                <label>
                  告知员工原因
                  <textarea name="note" required maxLength={1000} />
                </label>
                <Submit operation="reject">确认拒绝</Submit>
              </form>
            </details>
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
  const tools = admin
    ? []
    : await db.aiAccount.findMany({
        distinct: ["platform"],
        select: { platform: true },
      });
  return (
    <>
      {!admin && (
        <section>
          <h2>填写申请</h2>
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
            {error && <p role="alert">提交失败，请确认在职状态并填写用途。</p>}
            <Submit>提交申请</Submit>
          </form>
        </section>
      )}
      <section>
        <h2>{admin ? "员工资源申请" : "我的申请记录"}</h2>
        {!requests.length && <p>暂无申请记录。</p>}
        {requests.map((r) => (
          <Link className="attention" key={r.id} href={requestUrl(admin, r.id)}>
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

export async function IssuedComputers({
  employeeId,
  id,
}: {
  employeeId?: number;
  id?: string;
}) {
  const devices = await db.toolRequest.findMany({
    where: { employeeId, kind: "computer", state: "已发放" },
    include: { applicant: { select: { name: true } } },
  });
  if (id) {
    const device = devices.find((item) => "issued-" + item.id === id);
    return (
      <section>
        <Link href="/workspace?view=devices">‹ 返回设备列表</Link>
        {device ? (
          <>
            <h2>公司电脑 · {device.deviceTag}</h2>
            <p>
              领用人　{device.applicant.name} ·{" "}
              {employeeNumber(device.employeeId)}
            </p>
            <p>领用状态　已发放</p>
          </>
        ) : (
          <p>没有找到可查看的设备。</p>
        )}
      </section>
    );
  }
  if (!devices.length)
    return (
      <section>
        <h2>公司发放的电脑</h2>
        <p>暂无发放记录。</p>
      </section>
    );
  return (
    <section>
      <h2>已发放电脑</h2>
      {devices.map((r) => (
        <Link
          className="attention"
          href={"/workspace?view=devices&id=issued-" + r.id}
          key={r.id}
        >
          {r.deviceTag}
          <b>{r.applicant.name} ›</b>
        </Link>
      ))}
    </section>
  );
}
