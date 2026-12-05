import { Frame, Controls, Info, useBook, Icon } from "./model";
export default function Trail() {
  const b = useBook(),
    id = b.path.at(-1);
  return (
    <Frame b={b}>
      {id ? (
        <section className="lp-file">
          <div className="lp-tools">
            <button onClick={() => b.setPath(b.path.slice(0, -1))}>
              ‹ 返回
              {b.path.length > 1
                ? b.get(b.path[b.path.length - 2]).name
                : b.kind + "台账"}
            </button>
            <small>
              {[b.kind + "台账", ...b.path.map((k) => b.get(k).name)].join(
                "　/　",
              )}
            </small>
          </div>
          <Info id={id} b={b} />
        </section>
      ) : (
        <>
          <h2>资源档案</h2>
          <Controls b={b} />
          {b.kind === "费用" && <h3>月费 ¥660 · 按{b.costMode}</h3>}
          <div className="lp-grid">
            {b.rows.map((e) => (
              <button key={e.id} onClick={() => b.open(e.id)}>
                <Icon kind={e.kind} />
                <small>{e.id}</small>
                <h2>{e.name}</h2>
                <p>{e.info}</p>
                <b>{e.sub}</b>
              </button>
            ))}
          </div>
          {!b.rows.length && <p>没有匹配的记录</p>}
        </>
      )}
    </Frame>
  );
}
