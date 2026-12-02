"use server";
import { redirect } from "next/navigation";
import { randomBytes, scryptSync, randomUUID } from "node:crypto";
import { employeeNumber } from "@/lib/employee-number";
import { currentUser, db, digest } from "@/lib/session";
import { validDate, today } from "@/lib/dates";
import { finishDeparture } from "@/lib/departure";
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function admin() {
  const u = await currentUser();
  if (u.role !== "admin") redirect("/workspace");
  return u;
}
const staff = "/workspace?view=people",
  assets = "/workspace?view=accounts";
export async function addStaff(f: FormData) {
  await admin();
  const name = text(f, "name");
  if (!name || name.length > 80) redirect(staff + "&error=invalid");
  await db.employee.create({ data: { name } });
  redirect(staff);
}

export async function issueInvitation(id: number): Promise<string | null> {
  await admin();
  const token = randomBytes(32).toString("hex");
  const issued = await db.employee.updateMany({
    where: { id, role: "employee", employment: "在职", passwordHash: null },
    data: {
      inviteDigest: digest(token),
      inviteExpires: new Date(Date.now() + 86400000),
    },
  });
  return issued.count ? token : null;
}

export async function activate(f: FormData) {
  const token = text(f, "token"),
    password = String(f.get("password") ?? "");
  if (!/^[a-f0-9]{64}$/.test(token)) redirect("/activate?error=invalid");
  if (password.length < 10 || password.length > 128)
    redirect("/activate?token=" + token + "&error=password");
  const salt = randomBytes(16).toString("hex");
  const changed = await db.employee.updateMany({
    where: {
      inviteDigest: digest(token),
      inviteExpires: { gt: new Date() },
      employment: "在职",
      passwordHash: null,
    },
    data: {
      passwordHash: salt + ":" + scryptSync(password, salt, 64).toString("hex"),
      inviteDigest: null,
      inviteExpires: null,
    },
  });
  redirect(changed.count ? "/login?activated=1" : "/activate?error=invalid");
}
export async function offboard(f: FormData) {
  const u = await admin(),
    id = Number(text(f, "employeeId"));
  await db.$transaction(async (tx) => {
    const changed = await tx.employee.updateMany({
      where: { id, role: "employee", employment: "在职" },
      data: { employment: "离职交接中" },
    });
    if (!changed.count) return;
    const rows = await tx.aiAccount.findMany({ where: { employeeId: id } });
    for (const a of rows) {
      if (
        await tx.handoff.findFirst({
          where: {
            assetId: a.id,
            kind: "return",
            state: { in: ["待处理", "已退回", "待审核"] },
          },
        })
      )
        continue;
      const code = a.code ?? "DB-" + a.id;
      await tx.handoff.create({
        data: {
          assetId: a.id,
          kind: "return",
          title: "离职退回 " + a.platform + " · " + code,
          account: code,
          employeeId: id,
          createdBy: employeeNumber(u.id),
        },
      });
    }
    await finishDeparture(tx, id);
  });
  redirect(staff);
}
export async function changeAccount(f: FormData) {
  const u = await admin(),
    op = text(f, "operation"),
    id = Number(text(f, "assetId")),
    employeeId = Number(text(f, "employeeId"));
  const date = text(f, "due"),
    fee = text(f, "fee"),
    cents = Math.round(Number(fee) * 100);
  const back = id
    ? assets + "&id=" + encodeURIComponent(text(f, "code"))
    : assets;
  const fail = () => redirect(back + "&error=invalid");
  if (
    (op === "new" || op === "renew") &&
    (!validDate(date) || !/^\d{1,7}(\.\d{1,2})?$/.test(fee))
  )
    fail();
  const saved = await db.$transaction(async (tx) => {
    if (op === "new" || op === "assign") {
      if (
        employeeId &&
        !(await tx.employee.findFirst({
          where: { id: employeeId, role: "employee", employment: "在职" },
        }))
      )
        return false;
      if (op === "assign")
        return (
          employeeId > 0 &&
          !!(
            await tx.aiAccount.updateMany({
              where: { id, employeeId: null },
              data: { employeeId },
            })
          ).count
        );
      const platform = text(f, "platform"),
        label = text(f, "plan");
      if (!platform || !label || platform.length > 80 || label.length > 80)
        return false;
      await tx.aiAccount.create({
        data: {
          code: "AI-" + randomUUID().slice(0, 12),
          platform,
          label,
          employeeId: employeeId || null,
          feeCents: cents,
          due: date,
        },
      });
      return true;
    }
    const a = await tx.aiAccount.findUnique({
      where: { id },
      include: { employee: true },
    });
    if (!a) return false;
    const code = a.code ?? "DB-" + a.id;
    if (op === "return" && a.employeeId) {
      if (
        !(await tx.handoff.findFirst({
          where: {
            assetId: id,
            kind: "return",
            state: { in: ["待处理", "待审核", "已退回"] },
          },
        }))
      )
        await tx.handoff.create({
          data: {
            kind: "return",
            assetId: id,
            account: code,
            employeeId: a.employeeId,
            title: "退回 " + a.platform + " · " + code,
            createdBy: employeeNumber(u.id),
          },
        });
      return true;
    }
    if (op === "renew" && text(f, "cycle") === a.due && date > a.due) {
      const paidOn = text(f, "paidOn");
      if (!validDate(paidOn) || paidOn > today()) return false;
      await tx.payment.create({
        data: {
          accountId: id,
          code,
          tool: a.platform,
          owner: a.employee?.name ?? "未分配",
          employeeId: a.employeeId,
          cents,
          paidOn,
          cycle: a.due,
        },
      });
      await tx.aiAccount.update({ where: { id }, data: { due: date } });
      return true;
    }
    return false;
  });
  if (!saved) fail();
  redirect(op === "return" ? "/workspace?view=tasks" : back);
}
