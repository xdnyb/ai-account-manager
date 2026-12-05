"use client";
import { useEffect } from "react";

// Keep keyboard navigation immediate, including menus opened from a shortcut.
export function PointerMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const enable = () => { root.dataset.pointerMotion = ""; };
    const disable = () => { delete root.dataset.pointerMotion; };
    document.addEventListener("pointerdown", enable, true);
    document.addEventListener("pointerover", enable, true);
    document.addEventListener("keydown", disable, true);
    return () => {
      document.removeEventListener("pointerdown", enable, true);
      document.removeEventListener("pointerover", enable, true);
      document.removeEventListener("keydown", disable, true);
      disable();
    };
  }, []);
  return null;
}
