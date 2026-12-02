import type { Prisma } from "@prisma/client";
import { employeeNumber } from "./employee-number";
export function record(
  tx: Prisma.TransactionClient,
  actor: { id: number; name: string },
  action: string,
  detail: string,
) {
  return tx.auditEvent.create({
    data: {
      actor: actor.name + " · " + employeeNumber(actor.id),
      action,
      detail,
    },
  });
}
