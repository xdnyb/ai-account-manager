import { ChevronDown } from "lucide-react";

export function LoginFields({
  accounts,
  initialNumber,
}: {
  accounts: { number: string; label: string }[];
  initialNumber?: string;
}) {
  if (accounts.length)
    return (
      <label>
        选择登录身份
        <span className="identity-select"><select
          name="testNumber"
          defaultValue={initialNumber ?? accounts[0].number}
        >
          {accounts.map((a) => (
            <option key={a.number} value={a.number}>
              {a.label}
            </option>
          ))}
        </select><ChevronDown size={16} aria-hidden="true" /></span>
      </label>
    );
  return (
    <>
      <label>
        工号或工作邮箱
        <input
          name="identifier"
          autoComplete="username"
          defaultValue={initialNumber}
          required
        />
      </label>
      <label>
        登录密码
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <label className="remember-login">
        <input
          type="checkbox"
          name="remember"
          defaultChecked={process.env.NODE_ENV === "development"}
        />
        在此设备记住账号 30 天
      </label>
    </>
  );
}
