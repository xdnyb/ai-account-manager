"use client";
import { useFormStatus } from "react-dom";
import { Button } from "./ui/button";
export function Submit({
  children,
  operation,
}: {
  children: React.ReactNode;
  operation?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      disabled={pending}
      name="operation"
      value={operation}
      className="disabled:opacity-60"
    >
      {pending ? "正在保存…" : children}
    </Button>
  );
}
