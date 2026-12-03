"use client";

import { useId, useRef, type ReactNode } from "react";

export function ActionDialog({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  return (
    <>
      <button
        type="button"
        className="dialog-trigger"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {title}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={heading}
        className="action-dialog"
        onSubmit={() => dialog.current?.close()}
      >
        <div className="dialog-heading">
          <h2 id={heading}>{title}</h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="关闭窗口"
          >
            关闭
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
