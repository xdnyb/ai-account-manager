import styles from "./device-profile.module.css";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { deviceDirectory } from "@/lib/devices";
import { employeeNumber } from "@/lib/employee-number";
import type { Account } from "@/lib/mock";
import { relationUrl } from "./relations";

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
    const device = devices.find(
      (d) => d.id === id || d.accounts.some((a) => a.device === id),
    );
    const back = <Link className="text-action mb-4" href="/workspace?view=devices">‹ 返回设备列表</Link>;
    if (!device) return <>{back}<section>没有找到可查看的设备。</section></>;
    const parts = /^([A-Za-z]+-\d+)\s*·\s*(.+)$/.exec(device.label);
    const holder = <><small>设备领用人</small><strong>{device.holder || "暂无发放记录"}</strong></>;
    return <>
      {back}
      <div className={styles.layout}>
        <article className={styles.pass}>
          <div className={styles.identity}>
            <span aria-hidden className={styles.laptop}>💻</span>
            <div>{parts && <small>{parts[1]}</small>}<h1>{parts?.[2] || device.label}</h1></div>
          </div>
          {device.holderId && !employeeId
            ? <Link className={styles.holder} href={url("people", employeeNumber(device.holderId))}>{holder}<ChevronRight size={17} aria-hidden /></Link>
            : <div className={styles.holder}>{holder}</div>}
        </article>
        <article className={styles.accounts}>
          <h3>关联账号 <small>{device.accounts.length}</small></h3>
          {device.accounts.map(a => <Link key={a.id} className={styles.account} href={url("accounts", a.id)}>
            <span><strong>{a.name} {a.plan}</strong><small>{a.id}</small></span>
            <span className={styles.owner}>{a.owner ? "使用人 · " + a.owner : "待分配"}</span>
            <ChevronRight size={17} aria-hidden />
          </Link>)}
          {!device.accounts.length && <p>暂无关联账号</p>}
        </article>
      </div>
    </>;

  }
  return (
    <section>
      <h2>设备名册</h2>
      <div className="directory-grid">
        {devices.map((d) => (
          <Link
            className="directory-card"
            href={url("devices", d.id)}
            key={d.id}
          >
            <span className="directory-emoji" aria-hidden>
              💻
            </span>
            <strong>{d.label}</strong>
            <small>{d.holder ? "领用人 · " + d.holder : "暂无发放记录"}</small>
            <span>关联账号 · {d.accounts.length} 个</span>
          </Link>
        ))}
      </div>
      {!devices.length && <p>暂无设备记录。</p>}
    </section>
  );
}
