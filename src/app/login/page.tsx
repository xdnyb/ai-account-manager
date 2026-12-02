import { localTestLogins } from "@/lib/test-logins";
import { LoginFields } from "@/components/login-fields";
import { employeeNumber } from "@/lib/employee-number";
import { Boxes } from "lucide-react";
import { Submit } from "@/components/submit";
import { rememberedUser } from "@/lib/session";
import { login, quickLogin, forgetLogin } from "../actions";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; activated?: string }>;
}) {
  const { error, activated } = await searchParams;
  const [remembered, accounts] = await Promise.all([
    rememberedUser(),
    localTestLogins(),
  ]);
  return (
    <main className="login">
      <section className="intro">
        <div>
          <Boxes size={56} strokeWidth={1.2} />
          <h1>
            团队 AI 账号
            <br />
            管理工作台
          </h1>
          <p>集中查看团队的工具账号、使用费用与交接事项。</p>
        </div>
      </section>
      <section className="loginform">
        <h2>登录工作台</h2>
        {activated && (
          <p role="status">账号已激活，可以使用工号和刚设置的密码登录。</p>
        )}
        {remembered && (
          <div className="saved-login">
            <form action={quickLogin}>
              <Submit>以 {remembered.name} 身份继续</Submit>
            </form>
            <form action={forgetLogin}>
              <button>忘记此账号</button>
            </form>
          </div>
        )}
        <form action={login} className="request-form">
          <LoginFields
            accounts={accounts}
            initialNumber={
              (remembered && employeeNumber(remembered.id)) || undefined
            }
          />
          {error && <p role="alert">登录失败，请检查工号、密码或账号状态。</p>}
          <Submit>登录工作台</Submit>
        </form>
      </section>
    </main>
  );
}
