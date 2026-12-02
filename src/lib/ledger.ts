import { employeeNumber } from "./employee-number";
import { db } from "./session";
export async function ledger(employeeId?: number) {
  const accounts = await db.aiAccount.findMany({
    where: employeeId
      ? { OR: [{ employeeId }, { shared: { some: { employeeId } } }] }
      : {},
    include: { employee: { select: { name: true, email: true } } },
    orderBy: { id: "asc" },
  });
  return accounts.map((a) => ({
    dbId: a.id,
    id: a.code ?? "DB-" + a.id,
    name: a.platform,
    plan: a.label,
    fee: a.feeCents / 100,
    renew: a.due,
    owner: a.employee?.name ?? "",
    ownerNumber: a.employeeId ? employeeNumber(a.employeeId) : "",
    ownerId: a.employeeId,
    ownerEmail: a.employee?.email ?? "",
    device: employeeId && a.employeeId !== employeeId ? "" : a.device,
    provider: a.provider,
  }));
}
