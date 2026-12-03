"use server";
import { redirect } from "next/navigation";
import { record } from "@/lib/audit";
import type { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { employeeNumber } from "@/lib/employee-number";
import { currentUser, db } from "@/lib/session";
import { validDate, today } from "@/lib/dates";
import { finishDeparture } from "@/lib/departure";
import { staffReceipt } from "@/lib/staff-receipt";
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function admin() {
  const u = await currentUser();
  if (u.role !== "admin") redirect("/workspace");
  return u;
}
const staff = "/workspace?view=people",
  assets = "/workspace?view=accounts";
export async function addStaff(f: FormData) {
  const actor = await admin();
  const name = text(f, "name");
  if (!name || name.length > 80) redirect(staff + "&error=invalid");
  const ids = [...new Set(f.getAll("initialAccount").map(Number))];
  const person = await db.$transaction(async (tx) => {
    const person = await tx.employee.create({ data: { name } });
    const assigned = await tx.aiAccount.updateMany({
      where: { id: { in: ids }, employeeId: null },
      data: { employeeId: person.id },
    });
    if (assigned.count !== ids.length) redirect(staff + "&error=occupied");
    await record(
      tx,
      actor,
      "员工入职",
      name +
        " · " +
        employeeNumber(person.id) +
        (ids.length ? "，分配账号 ID " + ids.join("、") : ""),
    );
    return person;
  });
  redirect(staffReceipt(person.id, "created"));
}

export async function assignStaffAccount(f: FormData) {
  const actor = await admin();
  const employeeId = Number(text(f, "employeeId"));
  const [mode, rawId] = text(f, "selection").split(":");
  const accountId = Number(rawId);
  const back = staff + "&id=" + employeeNumber(employeeId);
  if (!Number.isSafeInteger(accountId) || !["primary", "shared"].includes(mode))
    redirect(back + "&error=assignment");
  const saved = await db.$transaction(async (tx) => {
    const person = await tx.employee.findFirst({
      where: { id: employeeId, employment: "在职" },
    });
    if (!person) return false;
    if (mode === "primary") {
      const changed = await tx.aiAccount.updateMany({
        where: { id: accountId, employeeId: null, shared: { none: {} } },
        data: { employeeId },
      });
      if (!changed.count) return false;
    } else {
      const account = await tx.aiAccount.findUnique({
        where: { id: accountId },
      });
      if (!account || !account.employeeId || account.employeeId === employeeId)
        return false;
      await tx.sharedAccess.upsert({
        where: { employeeId_accountId: { employeeId, accountId } },
        create: { employeeId, accountId },
        update: {},
      });
    }
    await record(
      tx,
      actor,
      mode === "primary" ? "分配专属账号" : "加入共用账号",
      "账号 ID " + accountId + " → " + employeeNumber(employeeId),
    );
    return true;
  });
  redirect(
    back + (saved ? "&receipt=assigned-" + employeeId : "&error=assignment"),
  );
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
    const known = await tx.sharedAccess.findMany({
      where: { OR: [{ employeeId: id }, { account: { employeeId: id } }] },
    });
    const rotations = await tx.aiAccount.findMany({
      where: {
        id: {
          in: [
            ...new Set([
              ...known.map((v) => v.accountId),
              ...f.getAll("rotate").map(Number),
            ]),
          ],
        },
      },
    });
    for (const a of rotations) {
      await tx.handoff.create({
        data: {
          kind: "rotation",
          assetId: a.id,
          title: "确认共用账号已改密 · " + a.platform,
          account: a.code ?? "DB-" + a.id,
          employeeId: id,
          createdBy: employeeNumber(u.id),
          state: "待审核",
        },
      });
    }
    await record(
      tx,
      u,
      "发起离职",
      employeeNumber(id) +
        " · " +
        rows.length +
        " 项账号退回，" +
        rotations.length +
        " 项改密确认",
    );
    await finishDeparture(tx, id);
  });
  redirect(staffReceipt(id, "departure"));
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
  const apply = async (tx: Prisma.TransactionClient) => {
    if (op === "new" || op === "assign") {
      if (
        employeeId &&
        !(await tx.employee.findFirst({
          where: { id: employeeId, employment: "在职" },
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
  };
  const saved = await db.$transaction(async (tx) => {
    const ok = await apply(tx);
    if (ok)
      await record(
        tx,
        u,
        (
          {
            new: "登记账号",
            assign: "分配账号",
            return: "发起账号退回",
            renew: "登记续费",
          } as Record<string, string>
        )[op],
        (text(f, "code") || text(f, "platform") + " " + text(f, "plan")) +
          (employeeId ? " → " + employeeNumber(employeeId) : "") +
          (op === "renew" ? " · ¥" + fee : ""),
      );
    return ok;
  });
  if (!saved) fail();
  redirect(op === "return" ? "/workspace?view=tasks" : back);
}
