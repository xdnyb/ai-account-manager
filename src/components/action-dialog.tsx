"use client";

import { Menu } from "@base-ui/react/menu";
import { Ellipsis } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";

export function ActionDialog({
  title,
  children,
  triggerLabel,
  personnelMenu = false,
}: {
  title: string;
  triggerLabel?: string;
  personnelMenu?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const heading = useId();

  return (
    <>
      {personnelMenu ? (
        <Menu.Root>
          <Menu.Trigger
            ref={menuButton}
            className="person-actions"
            aria-label="负责人操作"
          >
            <Ellipsis size={18} />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={4} align="end">
              <Menu.Popup className="person-actions-menu" finalFocus={false}>
                <Menu.Item onClick={() => dialog.current?.showModal()}>
                  {title}
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      ) : (
        <button
          type="button"
          className="dialog-trigger"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
        >
          {triggerLabel ?? title}
        </button>
      )}
      <dialog
        ref={dialog}
        aria-labelledby={heading}
        className="action-dialog"
        onClose={() => menuButton.current?.focus()}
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
