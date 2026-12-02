import { db } from "@/lib/session";
export async function ModulePanel({
  view,
}: {
  view: string;
  employee: boolean;
}) {
  if (view !== "settings") return null;
  const events = await db.auditEvent.findMany({ orderBy: { id: "desc" } });
  return (
    <section>
      <div className="flex justify-between items-center">
        <h2>操作记录</h2>
        <a className="text-action" href="/api/backup" download>
          导出业务备份（JSON）
        </a>
      </div>
      <p>管理员可查看团队记录。备份仅含业务数据，第三方密码无需录入。</p>
      {!events.length ? (
        <p>暂无操作记录。后续业务变更将在这里留痕。</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {["时间", "操作人", "操作", "对象与去向"].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>
                    {e.created.toLocaleString("zh-CN", {
                      timeZone: "Asia/Shanghai",
                    })}
                  </td>
                  <td>{e.actor}</td>
                  <td>{e.action}</td>
                  <td>{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
