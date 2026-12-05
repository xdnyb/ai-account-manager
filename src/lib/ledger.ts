import type { Prisma } from "@prisma/client";
import { employeeNumber } from "./employee-number";
import { db } from "./session";
export async function ledger(
  employeeId?: number,
  client: Prisma.TransactionClient = db,
) {
  const accounts = await client.aiAccount.findMany({
    where: employeeId
      ? { OR: [{ employeeId }, { shared: { some: { employeeId } } }] }
      : {},
    include: {
      shared: {
        where: { employeeId },
        include: { employee: { select: { name: true } } },
      },
      logins: {
        where: { employeeId },
        include: { employee: { select: { name: true } } },
      },
      _count: { select: { shared: true } },
      employee: { select: { name: true, email: true } },
    },
    orderBy: { id: "asc" },
  });
  return accounts.map((a) => ({
    registrant: a.registrant,
    payer: a.payer,
    billing: a.billing,
    reviewKey: employeeId ? "" : a.reviewKey,
    departurePayment: employeeId ? "" : a.departurePayment,
    members: a.shared.map((v) => ({ id: v.employeeId, name: v.employee.name })),
    logins: a.logins.map((v) => ({
      id: v.id,
      label: v.label,
      employeeId: v.employeeId,
      name: v.employee?.name || "未登记",
    })),
    sharedCount: a._count.shared,
    dbId: a.id,
    id: a.code ?? "DB-" + a.id,
    name: a.platform,
    plan: a.label,
    fee: a.billing === "stopped" ? 0 : a.feeCents / 100,
    renew: a.billing === "stopped" ? "" : a.due,
    owner: a.employee?.name ?? "",
    ownerNumber: a.employeeId ? employeeNumber(a.employeeId) : "",
    ownerId: a.employeeId,
    ownerEmail: a.employee?.email ?? "",
    device: a.logins[0]?.label || "",
    provider: a.provider,
  }));
}
