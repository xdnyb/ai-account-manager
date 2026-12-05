"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutEffect, type ComponentProps } from "react";
import { adminViews } from "@/lib/workspace";

type Props = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  back?: boolean;
  sourceLabel?: string;
};
function readTrail(value: string | null): string[] {
  try {
    const list: unknown = JSON.parse(value || "[]");
    return Array.isArray(list)
      ? list
          .filter((s): s is string => typeof s === "string" && s.length < 2000)
          .slice(-12)
      : [];
  } catch {
    return [];
  }
}
function title(query: string) {
  const p = new URLSearchParams(query),
    id = p.get("id"),
    view = p.get("view") || "overview";
  if (id && p.get("sourceName")) return p.get("sourceName");
  if (view === "devices" && /^issued-\d+$/.test(id || "")) return "设备详情";
  if (id && view !== "costs") return (view === "tasks" ? "任务 " : "") + id;
  return adminViews[view as keyof typeof adminViews] || "工作台";
}
export function WorkspaceLink({
  href,
  back = false,
  sourceLabel,
  children,
  ...props
}: Props) {
  const params = useSearchParams(),
    router = useRouter();
  const trail = readTrail(params.get("trail"));
  const source = trail.at(-1);
  function destination(current: string) {
    const origin = new URLSearchParams(current);
    if (sourceLabel) origin.set("sourceName", sourceLabel);
    origin.delete("trail");
    origin.delete("error");
    origin.delete("receipt");
    const target = new URL(
      back && source ? "/workspace?" + source : href,
      "http://workspace.local",
    );
    const next = back
      ? trail.slice(0, -1)
      : [...trail, origin.toString()].slice(-12);
    if (next.length) target.searchParams.set("trail", JSON.stringify(next));
    else target.searchParams.delete("trail");
    return target.pathname + target.search + target.hash;
  }
  return (
    <Link
      {...props}
      href={destination(params.toString())}
      onNavigate={(e) => {
        e.preventDefault();
        const current = new URLSearchParams(location.search);
        const heading = document
          .querySelector(".person-header h1,.account-identity h1,.lp-info h2")
          ?.textContent?.trim();
        if (heading && current.has("id"))
          current.set("sourceName", heading + " · " + current.get("id"));
        current.set(
          "listTop",
          String(document.querySelector(".lp-split section")?.scrollTop || 0),
        );
        current.set(
          "top",
          String(document.querySelector("main")?.scrollTop || 0),
        );
        router.push(destination(current.toString()));
      }}
    >
      {back && source ? "‹ 返回" + title(source) : children}
    </Link>
  );
}
export function RestorePosition() {
  const p = useSearchParams();
  useLayoutEffect(() => {
    const main = document.querySelector("main");
    if (main && !location.hash) main.scrollTop = Number(p.get("top")) || 0;
    const list = document.querySelector(".lp-split section");
    if (list) list.scrollTop = Number(p.get("listTop")) || 0;
  }, [p.get("view"), p.get("id"), p.get("top")]);
  return null;
}
// Store transient list choices in the current history entry so returning restores them.
export function rememberList(fields: Record<string, string>) {
  const u = new URL(location.href);
  for (const [key, value] of Object.entries(fields)) {
    if (value) u.searchParams.set(key, value);
    else u.searchParams.delete(key);
  }
  // Next synchronizes useSearchParams for native history calls with application-owned state.
  history.replaceState(null, "", u);
}
