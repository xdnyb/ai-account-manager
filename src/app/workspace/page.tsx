import { Dashboard } from "@/components/dashboard";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string | string[];
    id?: string;
    error?: string;
    receipt?: string;
    filter?: string;
  }>;
}) {
  const { view, id, filter, error, receipt } = await searchParams;
  return (
    <Dashboard
      error={error}
      receipt={receipt}
      id={id}
      filter={filter}
      view={typeof view === "string" ? view : "overview"}
    />
  );
}
