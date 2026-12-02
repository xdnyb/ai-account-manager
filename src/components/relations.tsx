import Link from "next/link";
import { type Account, money } from "@/lib/mock";
export function relationUrl(base: string, kind: string, value: string) {
  return base + "?view=" + kind + "&id=" + encodeURIComponent(value);
}
export function Relation({
  employee,
  rows,
  view,
  id,
  base,
}: {
  employee: boolean;
  rows: Account[];
  view: string;
  id?: string;
  base: string;
}) {
  const people = view === "people",
    key = people ? "ownerNumber" : "device";
  const values = [...new Set(rows.map((a) => a[key]).filter(Boolean))];
  if (!id)
    return (
      <section>
        <h2>{people ? "使用人员" : "账号关联设备"}</h2>
        {!people && <p>账号台账中手动记录的使用设备。</p>}
        {values.map((v) => (
          <Link className="attention" key={v} href={relationUrl(base, view, v)}>
            {v}
            <b>查看详情 ›</b>
          </Link>
        ))}
      </section>
    );
  let assigned = rows.filter((a) =>
    people ? a.ownerNumber === id || a.ownerEmail === id : a.device === id,
  );
  if (people && !assigned.length) {
    const matches = rows.filter((a) => a.owner === id);
    if (new Set(matches.map((a) => a.ownerId)).size === 1) assigned = matches;
  }
  if (!assigned.length) return <section>没有找到对应记录。</section>;
  return (
    <section>
      <Link
        className="text-action"
        href={base + "?view=" + (employee && people ? "accounts" : view)}
      >
        ‹ 返回列表
      </Link>
      <h2>
        {people ? assigned[0].owner + " · " + assigned[0].ownerNumber : id}
      </h2>
      <p>{people ? "账号关联设备" : "使用人员"}</p>
      {[
        ...new Set(
          assigned
            .map((a) => (people ? a.device : a.ownerNumber))
            .filter(Boolean),
        ),
      ].map((v) =>
        employee && !people ? (
          <div className="attention" key={v}>
            {assigned.find((a) => a.ownerNumber === v)?.owner} · {v}
          </div>
        ) : (
          <Link
            key={v}
            className="attention"
            href={relationUrl(base, people ? "devices" : "people", v)}
          >
            {!people && assigned.find((a) => a.ownerNumber === v)?.owner} {v} ›
          </Link>
        ),
      )}
      <h3>关联账号</h3>
      {assigned.map((a) => (
        <Link
          className="attention"
          key={a.id}
          href={relationUrl(base, "accounts", a.id)}
        >
          {a.name} · {a.id}
          <b>{money(a.fee)} / 月 ›</b>
        </Link>
      ))}
    </section>
  );
}
