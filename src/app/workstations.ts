"use server";
import { revalidatePath } from "next/cache";
import { currentUser, db } from "@/lib/session";
import { workstationLayout } from "@/lib/workstations";

export async function moveDevice(form: FormData) {
  const user = await currentUser();
  if (user.role !== "admin") throw new Error("需要管理员权限");
  const device = String(form.get("device"));
  const seat = Number(form.get("seat"));
  await db.$transaction(async tx => {
    const slots = await workstationLayout(tx);
    if (!Number.isInteger(seat) || seat < 1 || seat > Math.max(100, slots.length)) throw new Error("工位号无效");
    const from = slots.findIndex(d => d?.id === device);
    if (from < 0) throw new Error("找不到工位");
    [slots[from], slots[seat - 1]] = [slots[seat - 1] ?? null, slots[from]];
    await tx.workstation.deleteMany();
    await tx.workstation.createMany({ data: slots.flatMap((d, i) => d ? [{ device: d.id, seat: i + 1 }] : []) });
    await tx.auditEvent.create({ data: { actor: user.name, action: "调整工位", detail: slots[seat - 1]!.name + " → 工位 " + seat } });
  });
  revalidatePath("/workspace");
}
