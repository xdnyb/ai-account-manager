"use client";
import { useActionState } from "react";
import { issueInvitation } from "@/app/lifecycle";
import { Submit } from "./submit";

export function Invitation({ id }: { id: number }) {
  const [link, issue] = useActionState(async () => {
    const token = await issueInvitation(id);
    return token
      ? new URL("/activate?token=" + token, window.location.origin).href
      : "";
  }, null);
  return (
    <details>
      <summary>首次登录邀请</summary>
      <form action={issue} className="request-form">
        <p>将链接私下发给这位员工。链接 24 小时有效，重新生成后旧链接失效。</p>
        <Submit>生成邀请链接</Submit>
        {link && (
          <label>
            邀请链接
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
        )}
        {link === "" && (
          <p role="alert">当前状态无法生成邀请，请刷新员工名册。</p>
        )}
      </form>
    </details>
  );
}
