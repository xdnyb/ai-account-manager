import { DateField } from "./calendar";
import {WorkspaceLink as Link} from "./workspace-link";
import { ChevronRight, Laptop, UsersRound } from "lucide-react";
import { employeeNumber } from "@/lib/employee-number";
import { changeAccount } from "@/app/lifecycle";
import { db } from "@/lib/session";
import { today, dueSoon } from "@/lib/dates";
import { type Account, status, money } from "@/lib/mock";
import { ActionDialog } from "./action-dialog";
import { Submit } from "./submit";
import { resourceUrl, relationUrl } from "./relations";
export async function Assignee({ required = false }: { required?: boolean }) {
  const people = await db.employee.findMany({
    where: { employment: "在职" },
    select: { id: true, name: true, email: true },
  });
  return (
    <label>
      使用员工
      <select required={required} name="employeeId">
        <option value="">{required ? "选择员工" : "暂不分配"}</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {employeeNumber(p.id)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AccountDetail({
  employee,
  account: a,
  base,
  reasons,
  returnId,
  error,
}: {
  employee: boolean;
  account: Account;
  base: string;
  reasons: string[];
  returnId?: number;
  error?: string;
}) {
  const admin = !employee,
    active = a.billing !== "stopped";
  const identity = (
    <>
      <input type="hidden" name="assetId" value={a.dbId} />
      <input type="hidden" name="code" value={a.id} />
    </>
  );
  const people = [
    ...(a.ownerId
      ? [{ id: a.ownerId, name: a.owner, role: "主要负责人" }]
      : []),
    ...a.members
      .filter((m) => m.id !== a.ownerId)
      .map((m) => ({ ...m, role: "共用人" })),
  ];
  return (
    <>
      <Link back className="text-action mb-4" href={base + "?view=accounts"}>
        ‹ 返回账号列表
      </Link>
      {error && <p role="alert">未保存。请检查输入和当前分配状态。</p>}
      <section className="account-profile">
        <div className="account-overview">
          <div className="account-identity">
            <small>{[a.provider, a.id].filter(Boolean).join(" · ")}</small>
            <h1>
              {a.name} {a.plan}
            </h1>
            <span className="account-state">{status(a)}</span>
          </div>
          <div className="account-billing">
            <dl>
              <div>
                <dt>每月费用</dt>
                <dd>{money(a.fee)}</dd>
              </div>
              <div>
                <dt>下次续费</dt>
                <dd className={dueSoon(a.renew) ? "renew-soon" : undefined}>
                  {a.renew || (active ? "未登记" : "已停订")}
                </dd>
              </div>
            </dl>
            {admin && active && (
              <ActionDialog title="登记付款">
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
                  <DateField name="paidOn" label="付款日期" initial={today()} max={today()} />
                  <DateField name="due" label="新的到期日" />
                  <Submit operation="renew">保存付款并更新到期日</Submit>
                </form>
              </ActionDialog>
            )}
          </div>
        </div>
        <div className="account-attribution">
          <span>
            注册名义 <b>{a.registrant || "未登记"}</b>
          </span>
          <span>
            付款方 <b>{a.payer || "未登记"}</b>
          </span>
          {admin && active && (
            <ActionDialog
              title={a.registrant && a.payer ? "编辑归属" : "补全信息"}
            >
              <form className="request-form" action={changeAccount}>
                {identity}
                <label>
                  注册名义
                  <input
                    name="registrant"
                    defaultValue={a.registrant}
                    required
                    maxLength={160}
                  />
                </label>
                <label>
                  付款方
                  <input
                    name="payer"
                    defaultValue={a.payer}
                    required
                    maxLength={160}
                  />
                </label>
                <Submit operation="ownership">保存</Submit>
              </form>
            </ActionDialog>
          )}
        </div>
      </section>
      {admin && reasons.length > 0 && (
        <div className="account-warning">
          <ActionDialog
            title="处理订阅"
            triggerLabel={reasons.join("；") + "　处理 ›"}
          >
            <form className="request-form" action={changeAccount}>
              {identity}
              {reasons.map((reason) => (
                <p key={reason}>{reason}</p>
              ))}
              <label>
                处理结果
                <select name="decision">
                  <option value="keep">确认继续付费</option>
                  {!a.ownerId && !a.sharedCount && (
                    <option value="stop">已在平台停订</option>
                  )}
                </select>
              </label>
              <label>
                处理说明
                <textarea name="note" required maxLength={500} />
              </label>
              <Submit operation="reviewBilling">记录核查结果</Submit>
            </form>
          </ActionDialog>
        </div>
      )}
      <div className="account-groups">
        <section>
          <div className="account-group-title">
            <UsersRound size={18} />
            <h2>使用人员</h2>
            {admin && active && !a.owner && (
              <ActionDialog title="分配账号">
                <form className="request-form" action={changeAccount}>
                  {identity}
                  <Assignee required />
                  <Submit operation="assign">确认分配</Submit>
                </form>
              </ActionDialog>
            )}
          </div>
          {people.map((person) => {
            const content = (
              <>
                <span>
                  <strong>{person.name}</strong>
                  <small>{person.role}</small>
                </span>
                {admin && <ChevronRight size={16} />}
              </>
            );
            return (
              <div key={person.id} className="account-person">
                {admin ? (
                  <Link
                    className="asset-row"
                    href={resourceUrl(
                      "人员",
                      employeeNumber(person.id),
                    )}
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="asset-row">{content}</div>
                )}
                {admin &&
                  active &&
                  person.id === a.ownerId &&
                  (returnId ? (
                    <Link
                      className="tracking-link"
                      href={base + "?view=tasks&id=" + returnId}
                    >
                      退回处理中 · 查看进度
                    </Link>
                  ) : (
                    <ActionDialog title="发起账号退回" personnelMenu>
                      <form className="request-form" action={changeAccount}>
                        {identity}
                        <p>
                          向 {a.owner} 发起退回请求，管理员审核通过后释放账号。
                        </p>
                        <Submit operation="return">发起退回任务</Submit>
                      </form>
                    </ActionDialog>
                  ))}
              </div>
            );
          })}
          {!people.length && <p className="asset-empty">暂无使用人</p>}
        </section>
        <section>
          <div className="account-group-title">
            <Laptop size={18} />
            <h2>登录设备</h2>
            {admin && active && (
              <ActionDialog title="登记设备">
                {a.logins.map((l) => (
                  <form
                    key={l.id}
                    action={changeAccount}
                    className="resource-row"
                  >
                    {identity}
                    <input type="hidden" name="loginId" value={l.id} />
                    <span>
                      {l.name} · {l.label}
                    </span>
                    <Submit operation="unlink">移除</Submit>
                  </form>
                ))}
                {a.ownerId || a.members.length ? (
                  <form action={changeAccount} className="request-form">
                    {identity}
                    <label>
                      使用人
                      <select name="employeeId">
                        {a.ownerId && (
                          <option value={a.ownerId}>{a.owner}</option>
                        )}
                        {a.members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      设备编号或名称
                      <input name="device" required maxLength={120} />
                    </label>
                    <Submit operation="link">登记设备</Submit>
                  </form>
                ) : (
                  <p>先分配使用人，再登记设备。</p>
                )}
              </ActionDialog>
            )}
          </div>
          {a.logins.map((login) => (
            <Link
              className="asset-row"
              href={admin ? resourceUrl("设备", login.label) : relationUrl(base, "devices", login.label)}
              key={login.id}
            >
              <span>
                <strong>{login.label}</strong>
                <small>使用人 · {login.name}</small>
              </span>
              <ChevronRight size={16} />
            </Link>
          ))}
          {!a.logins.length && <p className="asset-empty">暂无登录设备</p>}
        </section>
      </div>
    </>
  );
}
