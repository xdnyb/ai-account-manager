"use server";
import { db, currentUser, digest, rememberedUser } from "@/lib/session";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { record } from "@/lib/audit";
import { computerNumbers } from "@/lib/computer-numbers";
import { Prisma } from "@prisma/client";
import { requestUrl } from "@/lib/request-url";
import { ledger } from "@/lib/ledger";
import { finishDeparture } from "@/lib/departure";
import { employeeId, employeeNumber } from "@/lib/employee-number";
import { localTestEnabled } from "@/lib/test-logins";
import { staffReceipt } from "@/lib/staff-receipt";
const field = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export async function login(form: FormData) {
  const testNumber = field(form, "testNumber");
  if (testNumber) {
    if (!(await localTestEnabled())) redirect("/login?error=1");
    const id = employeeId(testNumber);
    const user =
      id &&
      (await db.employee.findFirst({
        where: { id, employment: { not: "已离职" } },
      }));
    if (!user) redirect("/login?error=1");
    await setRemembered();
    return enterWorkspace(user);
  }
  const identifier = field(form, "identifier") || field(form, "email");
  const id = employeeId(identifier);
  const user = await db.employee.findUnique({
    where: id ? { id } : { email: identifier.toLowerCase() },
  });
  const [salt, hash] = user?.passwordHash?.split(":") ?? [
    "missing",
    "00".repeat(64),
  ];
  const password = String(form.get("password") ?? "");
  if (
    password.length > 512 ||
    !timingSafeEqual(
      scryptSync(password, salt, 64),
      Buffer.from(hash, "hex"),
    ) ||
    user?.employment === "已离职" ||
    !user?.passwordHash
  )
    redirect("/login?error=1");
  await setRemembered(form.get("remember") === "on" ? user.id : undefined);
  await enterWorkspace(user);
}

async function setRemembered(employeeId?: number) {
  const jar = await cookies(),
    previous = jar.get("aam-remember")?.value;
  if (previous)
    await db.session.deleteMany({
      where: { digest: digest("remember:" + previous) },
    });
  if (!employeeId) {
    jar.delete("aam-remember");
    return;
  }
  const token = randomBytes(32).toString("hex"),
    expires = new Date(Date.now() + 30 * 86400000);
  await db.session.create({
    data: { employeeId, digest: digest("remember:" + token), expires },
  });
  jar.set("aam-remember", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}
export async function forgetLogin() {
  await setRemembered();
  redirect("/login");
}
export async function quickLogin() {
  const user = await rememberedUser();
  if (!user) redirect("/login");
  await enterWorkspace(user);
}
async function enterWorkspace(user: { id: number; role: string }) {
  const token = randomBytes(32).toString("hex"),
    expires = new Date(Date.now() + 8 * 3600000);
  await db.session.create({
    data: { digest: digest(token), expires, employeeId: user.id },
  });
  (await cookies()).set("aam-session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
  redirect("/workspace");
}
export async function logout() {
  const jar = await cookies(),
    token = jar.get("aam-session")?.value;
  if (token) await db.session.deleteMany({ where: { digest: digest(token) } });
  jar.delete("aam-session");
  redirect("/login");
}
export async function handoff(form: FormData) {
  const user = await currentUser(),
    admin = user.role === "admin";
  const base = "/workspace?view=tasks";
  const op = field(form, "operation"),
    note = field(form, "note"),
    id = Number(field(form, "id"));
  if (op === "create" && admin) {
    const title = field(form, "title"),
      account = field(form, "account"),
      employeeId = Number(field(form, "employeeId"));
    if (
      !title ||
      title.length > 200 ||
      !(await ledger()).some((a) => a.id === account) ||
      !Number.isSafeInteger(employeeId) ||
      !(await db.employee.findFirst({
        where: { id: employeeId, employment: "在职" },
      }))
    )
      redirect(base + "&error=1");
    const task = await db.$transaction(async (tx) => {
      const task = await tx.handoff.create({
        data: {
          title,
          account,
          employeeId,
          createdBy: employeeNumber(user.id),
        },
      });
      await record(
        tx,
        user,
        "发起交接",
        title + " · " + account + " → " + employeeNumber(employeeId) + " · 交接 #" + task.id,
      );
      return task;
    });
    redirect(base + "&id=" + task.id);
  }
  const fromStaff = admin && field(form, "origin") === "staff";
  const destination = fromStaff ? "/workspace?view=people" : base + "&id=" + id;
  const reviewError = destination + (fromStaff ? "&error=review" : "&error=1");
  if (!Number.isSafeInteger(id) || !id || note.length > 3000)
    redirect(reviewError);
  const version = Number(field(form, "version"));
  if (!Number.isSafeInteger(version)) redirect(reviewError);
  const submit = op === "submit",
    approve = op === "approve" && admin,
    revise = op === "return" && admin;
  if (!(submit || approve || revise) || (!approve && !note))
    redirect(reviewError);
  const changed = await db.$transaction(async (tx) => {
    const current = await tx.handoff.findUnique({ where: { id } });
    if (
      current?.kind === "rotation" &&
      (!approve || field(form, "rotated") !== "on")
    )
      return { count: 0 };
    const recipient = approve ? Number(field(form, "recipient")) : 0;
    if (
      recipient &&
      (!approve ||
        current?.kind !== "return" ||
        recipient === current.employeeId ||
        !(await tx.employee.findFirst({
          where: { id: recipient, employment: "在职" },
        })))
    )
      return { count: 0 };
    const disposition = field(form, "disposition");
    if (
      current?.kind === "computerReturn" &&
      (!approve || field(form, "received") !== "on")
    )
      return { count: 0 };
    if (current?.kind === "return" && approve && !recipient) {
      if (!["keep", "stop"].includes(disposition)) return { count: 0 };
      if (
        disposition === "stop" &&
        (await tx.sharedAccess.count({
          where: { accountId: current.assetId! },
        }))
      )
        return { count: 0 };
    }
    const changed = await tx.handoff.updateMany({
      where: {
        id,
        version,
        state: { in: submit ? ["待处理", "已退回"] : ["待审核"] },
        ...(submit ? { employeeId: user.id } : {}),
      },
      data: {
        version: { increment: 1 },
        state: submit ? "待审核" : approve ? "已完成" : "已退回",
        ...(submit
          ? { result: note }
          : {
              review:
                approve && current?.kind === "return"
                  ? [
                      note,
                      recipient
                        ? "移交给 " + employeeNumber(recipient)
                        : disposition === "stop"
                          ? "已在平台停订"
                          : "公司账号池继续付费",
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : note,
              reviewedBy: employeeNumber(user.id),
            }),
      },
    });
    if (changed.count && approve) {
      const task = await tx.handoff.findUniqueOrThrow({ where: { id } });
      if (task.kind === "computerReturn") {
        await tx.toolRequest.update({
          where: {
            id: task.assetId!,
            employeeId: task.employeeId,
            state: "已发放",
          },
          data: {
            state: "已归还",
            deviceTag: null,
            outcome: "电脑已归还 · " + task.account,
          },
        });
        await finishDeparture(tx, task.employeeId);
      }
      if (task.kind === "return") {
        await tx.aiAccount.update({
          where: { id: task.assetId!, employeeId: task.employeeId },
          data: {
            returnedFromId: recipient ? null : task.employeeId,
            departurePayment: "",
            employeeId: recipient || null,
            device: "",
            billing:
              !recipient && disposition === "stop" ? "stopped" : "active",
            reviewKey: "",
          },
        });
        await tx.deviceLogin.deleteMany({
          where: { accountId: task.assetId!, employeeId: task.employeeId },
        });
        if (recipient)
          await tx.sharedAccess.deleteMany({
            where: { accountId: task.assetId!, employeeId: recipient },
          });
        await finishDeparture(tx, task.employeeId);
      }
    }
    if (changed.count && current) {
      if (current.kind === "rotation") {
        await tx.sharedAccess.deleteMany({
          where: {
            employeeId: current.employeeId,
            accountId: current.assetId!,
          },
        });
        await tx.deviceLogin.deleteMany({
          where: {
            accountId: current.assetId!,
            employeeId: current.employeeId,
          },
        });
        await finishDeparture(tx, current.employeeId);
      }
      await record(
        tx,
        user,
        current.kind === "rotation"
          ? "确认共用账号已改密"
          : submit
            ? "提交交接结果"
            : approve
              ? "通过交接审核"
              : "退回交接",
        current.account +
          " · " +
          employeeNumber(current.employeeId) +
          (approve && current.kind === "return"
            ? " → " +
              (recipient
                ? employeeNumber(recipient)
                : "公司账号池 · " +
                  (disposition === "stop" ? "已在平台停订" : "继续付费"))
            : "") + " · 交接 #" + current.id,
      );
    }
    return changed;
  });
  if (fromStaff && changed.count) {
    const task = await db.handoff.findUniqueOrThrow({
      where: { id },
      select: { employeeId: true },
    });
    redirect(staffReceipt(task.employeeId, approve ? "approved" : "returned"));
  }
  redirect(changed.count ? destination : reviewError);
}

export async function submitToolRequest(form: FormData) {
  const user = await currentUser();
  const admin = user.role === "admin";
  const selection = field(form, "tool");
  const computer = selection === "device:computer";
  const tool = computer ? "电脑" : selection;
  const reason = field(form, "reason");
  if (
    user.employment !== "在职" ||
    (!computer &&
      !(await db.aiAccount.findFirst({ where: { platform: tool } }))) ||
    !reason ||
    reason.length > 3000
  )
    redirect(requestUrl(admin) + "&error=1");
  const request = await db.$transaction(async (tx) => {
    const request = await tx.toolRequest.create({
      data: {
        employeeId: user.id,
        kind: computer ? "computer" : "account",
        tool,
        reason,
      },
    });
    await record(tx, user, "提交资源申请", tool + " · #" + request.id);
    return request;
  });
  redirect(requestUrl(admin, request.id));
}

export async function reviewRequest(form: FormData) {
  const user = await currentUser();
  if (user.role !== "admin") redirect("/workspace");
  const id = Number(field(form, "id"));
  if (!Number.isSafeInteger(id) || id < 1) redirect(requestUrl(true));
  const op = field(form, "operation"),
    note = field(form, "note");
  const back = requestUrl(true, id);
  if (
    !["approve", "reject"].includes(op) ||
    note.length > 1000 ||
    (op === "reject" && !note)
  )
    redirect(back + "&error=review");
  let success = false;
  try {
    success = await db.$transaction(async (tx) => {
      const req = await tx.toolRequest.findFirst({
        where: { id, state: "待处理" },
        include: { applicant: { select: { employment: true } } },
      });
      if (!req) return false;
      let outcome = note;
      let deviceTag: string | null = null;
      if (op === "approve") {
        if (req.applicant.employment !== "在职") return false;
        if (req.kind === "computer") {
          deviceTag = field(form, "deviceTag").toUpperCase();
          if (!computerNumbers.includes(deviceTag)) return false;
          outcome = "已发放电脑 · " + deviceTag;
        } else {
          const accountId = Number(field(form, "accountId"));
          if (!Number.isSafeInteger(accountId)) return false;
          const account = await tx.aiAccount.findFirst({
            where: {
              id: accountId,
              employeeId: null,
              shared: { none: {} },
              billing: { not: "stopped" },
              platform: req.tool,
            },
          });
          if (!account) return false;
          const changed = await tx.aiAccount.updateMany({
            where: { id: accountId, employeeId: null },
            data: {
              employeeId: req.employeeId,
              billing: "active",
              reviewKey: "",
              returnedFromId: null,
              departurePayment: "",
            },
          });
          if (!changed.count) return false;
          outcome = "已分配账号 · " + (account.code ?? "DB-" + account.id);
        }
      }
      await tx.toolRequest.update({
        where: { id, state: "待处理" },
        data: {
          state: op === "approve" ? "已发放" : "已拒绝",
          outcome,
          deviceTag,
        },
      });
      await record(
        tx,
        user,
        op === "approve" ? "发放资源" : "拒绝申请",
        "#" +
          id +
          " · " +
          req.tool +
          " → " +
          employeeNumber(req.employeeId) +
          (op === "approve" ? " · " + outcome : ""),
      );
      return true;
    });
  } catch (error) {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      !["P2002", "P2025", "P2034"].includes(error.code)
    )
      throw error;
  }
  redirect(back + (success ? "" : "&error=review"));
}
