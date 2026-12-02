"use client";
import { useFormStatus } from "react-dom";
import { Button } from "./ui/button";
export function Submit({
  children,
  operation,
  busyLabel,
}: {
  children: React.ReactNode;
  operation?: string;
  busyLabel?: string;
}) {
  const { pending, data } = useFormStatus();
  return (
    <Button
      disabled={pending}
      name="operation"
      value={operation}
      className="disabled:opacity-60"
    >
      {pending && (!operation || data?.get("operation") === operation)
        ? (busyLabel ?? "正在保存…")
        : children}
    </Button>
  );
}
