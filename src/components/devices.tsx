import { ActionDialog } from "./action-dialog";
import { moveDevice } from "@/app/workstations";
import { workstationLayout } from "@/lib/workstations";
import styles from "./device-profile.module.css";
import { ChevronRight } from "lucide-react";
import {WorkspaceLink as Link} from "./workspace-link";
import { deviceDirectory } from "@/lib/devices";
import { employeeNumber } from "@/lib/employee-number";
import { monthly, money, type Account } from "@/lib/mock";
import { resourceUrl, relationUrl } from "./relations";

function DeviceIcon({ labels }: { labels: string[] }) {
  const notebook = labels.some(label => /笔记本|macbook|thinkpad|laptop|notebook|^LT-/i.test(label));
  return <span role="img" aria-label={notebook ? "笔记本" : "台式机"}>{notebook ? "💻" : "🖥️"}</span>;
}

export async function Devices({
  rows,
  employeeId,
  id,
}: {
  rows: Account[];
  employeeId?: number;
  id?: string;
}) {
  const devices = await deviceDirectory(rows, employeeId);
  const url = (view: string, key: string) =>
    relationUrl("/workspace", view, key);
  if (id) {
    const device = devices.find((d) => d.id === id || d.legacyId === id || d.aliases.includes(id));
    const back = (
      <Link back className="text-action mb-4" href="/workspace?view=devices">
        ‹ 返回设备列表
      </Link>
    );
    if (!device)
      return (
        <>
          {back}
          <section>没有找到可查看的设备。</section>
        </>
      );
    const parts = /^([A-Za-z]+-\d+)\s*·\s*(.+)$/.exec(device.label);
    const holder = (
      <>
        <small>设备领用人</small>
        <strong>{device.holder || "暂无发放记录"}</strong>
      </>
    );
    return (
      <>
        {back}
        <div className={styles.layout}>
          <article className={styles.pass}>
            <div className={styles.identity}>
              <span className={styles.laptop}>
                <DeviceIcon labels={[device.label,...device.aliases]} />
              </span>
              <div>
                {parts && <small>{parts[1]}</small>}
                <h1>{parts?.[2] || device.label}</h1>
              </div>
            </div>
            {device.holderId && !employeeId ? (
              <Link
                className={styles.holder}
                sourceLabel={device.label}
                href={resourceUrl("人员", employeeNumber(device.holderId))}
              >
                {holder}
                <ChevronRight size={17} aria-hidden />
              </Link>
            ) : (
              <div className={styles.holder}>{holder}</div>
            )}
          </article>
          <article className={styles.accounts}>
            <h3>
              登录账号 <small>{device.accounts.length}</small>
            </h3>
            {device.accounts.map((a) => (
              <Link
                key={a.id}
                sourceLabel={device.label}
                className={styles.account}
                href={employeeId ? url("accounts", a.id) : resourceUrl("账号", a.id)}
              >
                <span>
                  <strong>
                    {a.name} {a.plan}
                  </strong>
                  <small>{a.id}</small>
                </span>
                <span className={styles.owner}>
                  {"登录人 · " +
                    [
                      ...new Set(
                        a.logins
                          .filter((l) => device.aliases.includes(l.label))
                          .map((l) => l.name),
                      ),
                    ].join("、")}
                </span>
                <ChevronRight size={17} aria-hidden />
              </Link>
            ))}
            {!device.accounts.length && <p>尚未登记账号登录记录</p>}
          </article>
        </div>
      </>
    );
  }
  const slots = await workstationLayout();
  const occupied = slots.filter(s => s !== null);
  function belongsTo(device: typeof devices[number], station: typeof occupied[number]) {
    const tag = device.label.split("·")[0].trim().toUpperCase();
    return station.devices.some(id => id === device.id || id.toUpperCase() === tag);
  }
  return (
    <section>
      <header className={styles.mapHeader}>
        <h2>工位图</h2>
        <small>{occupied.length} 个工位</small>
        {!employeeId && occupied.length > 0 && <ActionDialog title="调整工位">
          <form action={moveDevice}>
            <label>调整对象<select name="device">{occupied.map(s => <option value={s.id} key={s.id}>{s.name}{s.personId ? "" : " · " + s.id}</option>)}</select></label>
            <label>目标工位号<input type="number" min="1" max={Math.max(100, slots.length)} name="seat" required /></label>
            <small>目标位置已有人时，两个工位交换位置。</small>
            <button type="submit">保存位置</button>
          </form>
        </ActionDialog>}
      </header>
      {slots.length > 0 && <div className={styles.floor}>
        {Array.from({ length: Math.ceil(slots.length / 4) }, (_, group) => (
          <div key={group} className={styles.pod}>
            {slots.slice(group * 4, group * 4 + 4).map((station, i) => {
              const seat = group * 4 + i + 1;
              if (!station) return <div className={styles.emptyDesk} key={seat}>工位 {seat} · 空位</div>;
              const machines = devices.filter(d => belongsTo(d, station));
              const otherStation = employeeId !== undefined && station.personId !== employeeId;
              if (otherStation && !machines.length) return (
                <div key={seat} className={styles.lockedDesk}><small>工位 {seat}</small><span>无访问权限</span></div>
              );
              const accounts = [...new Map(machines.flatMap(d => d.accounts).map(a => [a.id, a])).values()];
              const title = <><small className={styles.seat}>工位 {seat}{employeeId && !otherStation ? " · 我的工位" : ""}{otherStation && <span className={styles.loggedHere}>我登录过</span>}</small>
                <strong className={styles.who}>{station.name}</strong></>;
              const fee = <span className={styles.bill}><small>{accounts.length} 个账号 · 订阅月费</small><b>{money(monthly(accounts))}</b></span>;
              const deviceLabel = (d: typeof devices[number]) => <span className={styles.deviceLabel}><DeviceIcon labels={[d.label, ...d.aliases]} />
                <span>{d.label.split("·")[0].trim()}{d.label.includes("·") && <small>{d.label.split("·").slice(1).join("·").trim()}</small>}</span></span>;
              if (machines.length === 1) {
                const d = machines[0];
                return <Link key={station.id} className={styles.desk} href={url("devices", d.id)}>{title}{deviceLabel(d)}{fee}</Link>;
              }
              return <div key={station.id} className={styles.desk}>{title}
                <div className={styles.machines}>{machines.length ? machines.map(d =>
                  <Link key={d.id} href={url("devices", d.id)}>{deviceLabel(d)} ›</Link>
                ) : <small>暂无设备</small>}</div>{fee}</div>;
            })}
          </div>
        ))}
      </div>}
      {!slots.length && <p>暂无工位记录。</p>}
    </section>
  );
}
