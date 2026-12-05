"use client";
import { employeeNumber } from "@/lib/employee-number";
import { useState } from "react";
import { Submit } from "./submit";
import { handoff } from "@/app/actions";
export function HandoffForm({
  task,
  admin,
  staff = false,
  recipients = [],
}: {
  task: { id: number; version: number; kind?: string };
  recipients?: { id: number; name: string }[];
  admin: boolean;
  staff?: boolean;
}) {
  const [invalid, setInvalid] = useState(false);
  const [recipient, setRecipient] = useState("");
  return (
    <form
      onSubmit={(e) => {
        const button = (e.nativeEvent as SubmitEvent).submitter;
        const note = e.currentTarget.elements.namedItem(
          "note",
        ) as HTMLTextAreaElement;
        if (
          button instanceof HTMLButtonElement &&
          button.value === "return" &&
          !note.value.trim()
        ) {
          e.preventDefault();
          setInvalid(true);
          note.focus();
        }
      }}
      action={handoff}
      className="request-form mt-4"
    >
      {staff && <input type="hidden" name="origin" value="staff" />}
      <input type="hidden" name="id" value={task.id} />
      <input type="hidden" name="version" value={task.version} />
      {admin && task.kind === "return" && (
        <label>
          收回后交给
          <select
            name="recipient"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          >
            <option value="">公司账号池</option>
            {recipients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {employeeNumber(p.id)}
              </option>
            ))}
          </select>
        </label>
      )}
      {admin && task.kind === "return" && !recipient && (
        <label>
          收回后的订阅
          <select name="disposition" required defaultValue="">
            <option value="">选择已确认的处理结果</option>
            <option value="keep">继续付费，留给团队使用</option>
            <option value="stop">已在服务商平台停订（须无共用人）</option>
          </select>
        </label>
      )}
      {admin && task.kind === "computerReturn" && (
        <label>
          <input type="checkbox" required name="received" />
          已收到这台电脑
        </label>
      )}
      {admin && task.kind === "rotation" && (
        <label>
          <input type="checkbox" name="rotated" required />{" "}
          已在第三方平台更换共用密码并撤销旧访问
        </label>
      )}
      <label>
        {admin ? "审核意见（退回时必填）" : "处理结果"}
        <textarea
          aria-invalid={invalid}
          aria-describedby={invalid ? "review-error-" + task.id : undefined}
          onChange={() => setInvalid(false)}
          required={!admin}
          maxLength={3000}
          rows={3}
          name="note"
        />
      </label>
      {invalid && (
        <p id={"review-error-" + task.id} role="alert">
          请填写退回原因，方便员工补充。
        </p>
      )}
      {admin ? (
        <div className="flex gap-2">
          <Submit operation="approve" busyLabel="正在通过…">
            审核通过
          </Submit>
          {!["rotation", "computerReturn"].includes(task.kind ?? "") && (
            <Submit operation="return" busyLabel="正在退回…">
              退回补充
            </Submit>
          )}
        </div>
      ) : (
        <Submit operation="submit">提交管理员审核</Submit>
      )}
    </form>
  );
}
