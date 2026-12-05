import { Dashboard } from "@/components/dashboard";
import { redirect } from "next/navigation";
import { resourceView } from "@/components/relations";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string | string[];
    id?: string;
    error?: string;
    receipt?: string;
    kind?: string;
    peek?: string;
    trail?: string;
    category?: string;
    filter?: string;
  }>;
}) {
  const { view, id, filter, error, receipt, kind, category, peek, trail } = await searchParams;
  if ((!view || view === "overview") && (kind || peek)) {
    let target = resourceView.get(kind || "");
    const params = new URLSearchParams();
    try {
      const path = JSON.parse(peek || "[]");
      const last = Array.isArray(path) ? path.at(-1) : null;
      if (typeof last === "string") {
        const split = last.indexOf(":");
        const selected = resourceView.get(last.slice(0, split));
        if (selected) {
          target = selected;
          if (selected !== "costs") params.set("id", last.slice(split + 1));
        }
      }
    } catch {}
    if (target) params.set("view", target);
    if (trail) params.set("trail", trail);
    redirect(params.size ? "/workspace?" + params : "/workspace");
  }
  return (
    <Dashboard
      category={category}
      error={error}
      receipt={receipt}
      id={id}
      filter={filter}
      view={typeof view === "string" ? view : "overview"}
    />
  );
}
