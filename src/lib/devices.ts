import type { Account } from "./mock";
import { db } from "./session";

export async function deviceDirectory(rows: Account[], employeeId?: number) {
  const issued = await db.toolRequest.findMany({
    where: { employeeId, kind: "computer", state: "已发放" },
    include: { applicant: { select: { name: true } } },
  });
  const devices = issued.map((r) => ({
    id: "issued-" + r.id,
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
