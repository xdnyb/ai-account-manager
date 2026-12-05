import { localTestLogins } from "@/lib/test-logins";
import { LoginFields } from "@/components/login-fields";
import { employeeNumber } from "@/lib/employee-number";

import { Submit } from "@/components/submit";
import { rememberedUser } from "@/lib/session";
import { login, quickLogin, forgetLogin } from "../actions";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const [remembered, accounts] = await Promise.all([
    rememberedUser(),
    localTestLogins(),
  ]);
  return (
    <main className="login-centered">
      <section className="loginform">
        <h1>登录工作台</h1>
        {!accounts.length && remembered && (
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
          {error && (
            <p role="alert">登录失败，请检查当前登录身份或账号状态。</p>
          )}
          <Submit>登录工作台</Submit>
        </form>
      </section>
    </main>
  );
}
