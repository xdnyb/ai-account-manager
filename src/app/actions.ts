"use server";
import { db, currentUser, digest, rememberedUser } from "@/lib/session";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ledger } from "@/lib/ledger";
import { finishDeparture } from "@/lib/departure";
import { employeeId, employeeNumber } from "@/lib/employee-number";
import { localTestEnabled } from "@/lib/test-logins";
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
        where: { id: employeeId, role: "employee", employment: "在职" },
      }))
    )
      redirect(base + "&error=1");
    const task = await db.handoff.create({
      data: { title, account, employeeId, createdBy: employeeNumber(user.id) },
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
  const submit = op === "submit" && !admin,
    approve = op === "approve" && admin,
    revise = op === "return" && admin;
  if (!(submit || approve || revise) || (!approve && !note))
    redirect(reviewError);
  const changed = await db.$transaction(async (tx) => {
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
          : { review: note, reviewedBy: employeeNumber(user.id) }),
      },
    });
    if (changed.count && approve) {
      const task = await tx.handoff.findUniqueOrThrow({ where: { id } });
      if (task.kind === "return") {
        await tx.aiAccount.update({
          where: { id: task.assetId!, employeeId: task.employeeId },
          data: { employeeId: null, device: "" },
        });
        await finishDeparture(tx, task.employeeId);
      }
    }
    return changed;
  });
  redirect(changed.count ? destination : reviewError);
}

export async function submitToolRequest(form: FormData) {
  const user = await currentUser();
  if (user.role !== "employee") redirect("/workspace?view=request");
  const tool = field(form, "tool"),
    reason = field(form, "reason");
  if (
    !(await db.aiAccount.findFirst({ where: { platform: tool } })) ||
    !reason ||
    reason.length > 3000
  )
    redirect("/workspace?view=request&error=1");
  const request = await db.toolRequest.create({
    data: { employeeId: user.id, tool, reason },
  });
  redirect("/workspace?view=request&id=" + request.id);
}
