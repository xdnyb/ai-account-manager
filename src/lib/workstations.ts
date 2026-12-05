import type { Prisma } from "@prisma/client";
import { db } from "./session";

type Seat = { id: string; name: string; personId: number | null; devices: string[] };

export async function workstationLayout(client: Prisma.TransactionClient = db) {
  const [people, issued, logins, saved] = await Promise.all([
    client.employee.findMany({ where: { employment: { not: "已离职" } }, select: { id: true, name: true }, orderBy: { id: "asc" } }),
    client.toolRequest.findMany({ where: { kind: "computer", state: "已发放" }, select: { id: true, employeeId: true, deviceTag: true }, orderBy: { id: "asc" } }),
    client.deviceLogin.findMany({ select: { label: true, employeeId: true }, orderBy: { id: "asc" } }),
    client.workstation.findMany({ orderBy: { seat: "asc" } }),
  ]);
  const seats: Seat[] = people.map(p => ({ id: "employee:" + p.id, personId: p.id, name: p.name, devices: [] }));
  const byPerson = new Map(seats.map(seat => [seat.personId, seat]));
  const byDevice = new Map<string, Seat>();
  function assign(device: string, personId: number | null) {
    let seat = byPerson.get(personId);
    if (!seat) {
      seat = { id: device, personId: null, name: "公用设备", devices: [] };
      seats.push(seat);
    }
    seat.devices.push(device);
    byDevice.set(device, seat);
  }
  const issuedTags = new Set(issued.map(r => r.deviceTag?.toUpperCase()));
  for (const r of issued) assign(r.deviceTag || "issued-" + r.id, r.employeeId);
  const users = new Map<string, Set<number | null>>();
  for (const login of logins) {
    if (!login.label || issuedTags.has(login.label.split("·")[0].trim().toUpperCase())) continue;
    const ids = users.get(login.label) || new Set();
    ids.add(login.employeeId);
    users.set(login.label, ids);
  }
  for (const [label, ids] of users) assign(label, ids.size === 1 ? [...ids][0] : null);
  const byId = new Map(seats.map(s => [s.id, s]));
  const placed = new Set<Seat>();
  const slots: (Seat | null)[] = [];
  for (const row of saved) {
    // Older layouts stored device IDs. Keep their seat when grouping by employee.
    const seat = byId.get(row.device) || byDevice.get(row.device);
    if (seat && !placed.has(seat)) {
      slots[row.seat - 1] = seat;
      placed.add(seat);
    }
  }
  let next = 0;
  for (const seat of seats) {
    if (placed.has(seat)) continue;
    while (slots[next]) next++;
    slots[next++] = seat;
  }
  return Array.from(slots, s => s ?? null);
}
