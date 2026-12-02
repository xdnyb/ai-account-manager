import { today, dueSoon } from "@/lib/dates";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { byTool, monthly, money, status, type Account } from "@/lib/mock";
import styles from "./admin-home.module.css";

export function AdminStatement({ rows }: { rows: Account[] }) {
  const total = monthly(rows);
  const idle = monthly(rows.filter((account) => status(account) === "闲置"));
  const groups = byTool(rows).sort((a, b) => b.total - a.total);
  return (
    <section className={styles.statement} aria-label="月度订阅费用">
      <div className={styles.amount}>
        <div className={styles.period}>
          <h2>月度订阅费用</h2>
          <small>{today().slice(0, 7)}</small>
        </div>
        <strong>{money(total)}</strong>
        <Link href="/workspace?view=accounts&filter=闲置">
          其中 {money(idle)} 来自闲置账号 <ChevronRight size={16} />
        </Link>
      </div>
      <div className={styles.breakdown}>
        <h2>工具费用构成</h2>
        <ul>
          {groups.map((group) => (
            <li key={group.name}>
              <span>{group.name}</span>
              <span className={styles.track} aria-hidden="true">
                <i
                  style={{
                    width: (total ? (group.total / total) * 100 : 0) + "%",
                  }}
                />
              </span>
              <b>{money(group.total)}</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
