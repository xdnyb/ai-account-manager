"use client";
import { Children, useState, type ReactNode } from "react";
export function WorkQueue({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      {expanded ? items : items.slice(0, 3)}
      {items.length > 3 && (
        <button
          className="queue-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "收起清单" : "查看全部 " + items.length + " 项"}
        </button>
      )}
    </>
  );
}
