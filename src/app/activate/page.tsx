import Link from "next/link";
import { db, digest } from "@/lib/session";
import { employeeNumber } from "@/lib/employee-number";
import { activate } from "../lifecycle";
import { Submit } from "@/components/submit";

export default async function Activate({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  const user =
    token &&
    /^[a-f0-9]{64}$/.test(token) &&
    (await db.employee.findFirst({
      where: {
        inviteDigest: digest(token),
        inviteExpires: { gt: new Date() },
        employment: "在职",
        passwordHash: null,
      },
      select: { id: true, name: true },
    }));
  return (
    <main className="mx-auto max-w-md p-6">
      <h1>首次登录</h1>
      {user ? (
        <form action={activate} className="request-form">
          <p>
            {user.name} · 工号 {employeeNumber(user.id)}
          </p>
          <input type="hidden" name="token" value={token} />
          <label>
            设置登录密码
            <input
              name="password"
              type="password"
              required
              minLength={10}
              maxLength={128}
              autoComplete="new-password"
            />
          </label>
          {error && <p role="alert">请输入 10 至 128 位密码。</p>}
          <Submit>激活账号</Submit>
        </form>
      ) : (
        <p>邀请已失效，请联系管理员重新生成链接。</p>
      )}
      <Link href="/login">返回登录</Link>
    </main>
  );
}
