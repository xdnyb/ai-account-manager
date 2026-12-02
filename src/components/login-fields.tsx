"use client";
import { useState } from "react";
export function LoginFields({
  accounts,
  initialNumber,
}: {
  accounts: { number: string; label: string }[];
  initialNumber?: string;
}) {
  const [selected, setSelected] = useState(
    accounts.find((a) => a.number === initialNumber)?.number ??
      accounts[0]?.number ??
      "",
  );
  return (
    <>
      {accounts.length > 0 && (
        <label>
          本地测试身份
          <select
            name="testNumber"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.number} value={a.number}>
                {a.label}
              </option>
            ))}
            <option value="">使用密码登录</option>
          </select>
        </label>
      )}
      {!selected && (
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
      )}
    </>
  );
}
