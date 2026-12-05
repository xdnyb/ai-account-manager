import { Frame, Controls, Row, useBook, type Book } from "./model";
function Branch({ b, id, depth }: { b: Book; id: string; depth: number }) {
  const e = b.get(id),
    expanded = b.path[depth] === id;
  return (
    <div>
      <Row
        e={e}
        onClick={() =>
          b.setPath([...b.path.slice(0, depth), ...(expanded ? [] : [id])])
        }
      />
      {expanded && (
        <div className="lp-branch">
          <p>{e.info}</p>
          {e.links
            .filter((k) => !b.path.slice(0, depth + 1).includes(k))
            .map((k) => (
              <Branch key={k} b={b} id={k} depth={depth + 1} />
            ))}
        </div>
      )}
    </div>
  );
}
export default function Inline() {
  const b = useBook();
  return (
    <Frame b={b}>
      <h2>资源关系</h2>
      <Controls b={b} />
      <section>
        <h3>
          {b.kind === "费用"
            ? "月费 ¥660 · 按" + b.costMode
            : b.kind + "与关联资源"}
        </h3>
        {b.rows.map((e) => (
          <Branch key={e.id} b={b} id={e.id} depth={0} />
        ))}
        {!b.rows.length && <p>没有匹配的记录</p>}
      </section>
    </Frame>
  );
}
