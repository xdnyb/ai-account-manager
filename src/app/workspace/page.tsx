import { Dashboard } from "@/components/dashboard";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string | string[];
    id?: string;
    error?: string;
    filter?: string;
  }>;
}) {
  const { view, id, filter, error } = await searchParams;
  return (
    <Dashboard
      error={error}
      id={id}
      filter={filter}
      view={typeof view === "string" ? view : "overview"}
    />
  );
}
