import { currentUser, db } from "@/lib/session";
import { record } from "@/lib/audit";
export async function GET() {
  const user = await currentUser();
  if (user.role !== "admin") return new Response(null, { status: 403 });
  const data = await db.$transaction(async (tx) => {
    await record(
      tx,
      user,
      "导出业务备份",
      "员工、账号、申请、交接、费用及操作记录",
    );
    return {
      version: 2,
      workstations: await tx.workstation.findMany(),
      deviceLogins: await tx.deviceLogin.findMany(),
      exportedAt: new Date(),
      employees: await tx.employee.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          jobTitle: true,
          departedOn: true,
          employment: true,
        },
      }),
      sharedAccess: await tx.sharedAccess.findMany(),
      accounts: await tx.aiAccount.findMany(),
      requests: await tx.toolRequest.findMany(),
      handoffs: await tx.handoff.findMany(),
      payments: await tx.payment.findMany(),
      events: await tx.auditEvent.findMany(),
    };
  });
  return Response.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition":
        'attachment; filename="account-ledger-' +
        new Date().toISOString().slice(0, 10) +
        '.json"',
    },
  });
}
