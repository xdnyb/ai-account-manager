"use client";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import Split from "./split";
import Trail from "./trail";
import Inline from "./inline";
import "./prototype.css";
const names = ["并排速览", "整页档案", "就地展开"],
  variants = [Split, Trail, Inline];
export default function Page() {
  const [index, choose] = useState(0),
    [generation, replay] = useState(0);
  const nav = useRef<HTMLElement>(null),
    highlight = useRef<HTMLSpanElement>(null);
  function select(n: number) {
    choose(n);
    replay((g) => g + 1);
    const url = new URL(location.href);
    url.searchParams.set("v", String(n + 1));
    history.replaceState(history.state, "", url);
  }
  useEffect(() => {
    const n = Number(new URL(location.href).searchParams.get("v"));
    select([1, 2, 3].includes(n) ? n - 1 : 0);
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => nav.current?.setAttribute("data-ready", "")),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  useLayoutEffect(() => {
    function move() {
      const el = nav.current?.querySelector<HTMLElement>("[data-active]");
      if (el && highlight.current) {
        highlight.current.style.width = el.offsetWidth + "px";
        highlight.current.style.transform =
          "translateX(" + el.offsetLeft + "px)";
      }
    }
    move();
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [index]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (
        t.closest("input,textarea,select,[contenteditable=true]") ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      if (/^[1-3]$/.test(e.key)) select(Number(e.key) - 1);
      else if (e.key === "ArrowRight") select((index + 1) % 3);
      else if (e.key === "ArrowLeft") select((index + 2) % 3);
      else if (e.key.toLowerCase() === "r") replay((g) => g + 1);
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [index]);
  const Variant = variants[index];
  return (
    <>
      <Variant key={index + "-" + generation} />
      <nav ref={nav} className="proto-picker" aria-label="Prototype variants">
        <span
          ref={highlight}
          className="proto-picker-highlight"
          aria-hidden="true"
        />
        {names.map((name, i) => (
          <button
            className="proto-picker-item"
            key={name}
            data-active={index === i ? "" : undefined}
            aria-current={index === i ? "true" : undefined}
            onClick={() => select(i)}
          >
            {name}
          </button>
        ))}
      </nav>
    </>
  );
}
