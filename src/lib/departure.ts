import { today } from "./dates";
import type { Prisma } from "@prisma/client";
export async function finishDeparture(
  tx: Prisma.TransactionClient,
  employeeId: number,
) {
  if (await tx.aiAccount.count({ where: { employeeId } })) return;
  if (
    await tx.handoff.count({
      where: {
        employeeId,
        kind: { in: ["rotation", "computerReturn"] },
        state: { not: "已完成" },
      },
    })
  )
    return;
  const done = await tx.employee.updateMany({
    where: { id: employeeId, employment: "离职交接中" },
    data: { employment: "已离职", departedOn: today() },
  });
  if (done.count) {
    await tx.session.deleteMany({ where: { employeeId } });
    await tx.handoff.updateMany({
      where: { employeeId, state: { in: ["待处理", "待审核", "已退回"] } },
      data: { state: "已关闭", version: { increment: 1 } },
    });
  }
}
