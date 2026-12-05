import { Frame, Controls, List, Info, useBook } from "./model";
export default function Split() {
  const b = useBook();
  const id = b.path.at(-1);
  return (
    <Frame b={b}>
      <h2>资源台账</h2>
      <Controls b={b} />
      <div className="lp-split">
        <section>
          <h3>
            {b.kind === "费用"
              ? "月费 ¥660 · 按" + b.costMode
              : b.kind + "清单"}{" "}
            · {b.rows.length}
          </h3>
          <List b={b} />
        </section>
        <section>
          {id ? (
            <>
              <div className="lp-tools">
                <button onClick={() => b.setPath(b.path.slice(0, -1))}>
                  {b.path.length > 1
                    ? "‹ " + b.get(b.path[b.path.length - 2]).name
                    : "关闭速览"}
                </button>
              </div>
              <Info b={b} id={id} />
            </>
          ) : (
            <div className="lp-placeholder">
              <h2>资源速览</h2>
              <p>选择左侧记录，在这里查看关联人员和设备。</p>
            </div>
          )}
        </section>
      </div>
    </Frame>
  );
}
