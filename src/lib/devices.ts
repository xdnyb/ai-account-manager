import type { Prisma } from "@prisma/client";
import type { Account } from "./mock";
import { db } from "./session";

export async function deviceDirectory(rows: Account[], employeeId?: number, client: Prisma.TransactionClient = db) {
  const issued = await client.toolRequest.findMany({
    where: { employeeId, kind: "computer", state: "已发放" },
    orderBy: { id: "asc" },
    include: { applicant: { select: { name: true } } },
  });
  const devices = issued.map((r) => ({
    id: r.deviceTag || "issued-" + r.id,
    legacyId: "issued-" + r.id,
    label: r.deviceTag || "公司电脑",
    holder: r.applicant.name,
    holderId: r.employeeId as number | null,
    users: [] as number[],
    aliases: [] as string[],
    accounts: [] as Account[],
  }));
  for (const account of rows) {
    for (const login of account.logins) {
      const label = login.label;
      if (!label) continue;
      const tag = label.split(/\s*·\s*/)[0].toUpperCase();
      let device = devices.find(
        (d) =>
          d.id === label ||
          (d.holderId !== null && d.label.toUpperCase() === tag),
      );
      if (!device) {
        device = {
          id: label,
          legacyId: "",
          label,
          holder: "",
          holderId: null,
          users: [],
          aliases: [],
          accounts: [],
        };
        devices.push(device);
      }
      device.aliases.push(label);
      if (login.employeeId) device.users.push(login.employeeId);
      if (!device.accounts.includes(account)) device.accounts.push(account);
    }
  }
  return devices;
}
