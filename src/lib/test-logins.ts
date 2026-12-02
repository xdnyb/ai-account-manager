import "server-only";
import { headers } from "next/headers";
import { db } from "./session";
import { employeeNumber } from "./employee-number";

export async function localTestEnabled() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.LOCAL_TEST_AUTOFILL === "0"
  )
    return false;
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(
    (await headers()).get("host") ?? "",
  );
}

export async function localTestLogins() {
  if (!(await localTestEnabled())) return [];
  const users = await db.employee.findMany({
    where: { employment: { not: "已离职" } },
    select: { id: true, name: true, role: true },
    orderBy: { id: "asc" },
  });
  return users.map((u) => ({
    number: employeeNumber(u.id),
    label: [
      u.name,
      employeeNumber(u.id),
      u.role === "admin" ? "管理员" : "普通员工",
    ].join(" · "),
  }));
}
