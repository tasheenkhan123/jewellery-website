"use client";

import type { ButtonHTMLAttributes } from "react";

export function DeleteButton({
  action,
  confirmText,
  label = "Delete",
}: {
  action: ButtonHTMLAttributes<HTMLButtonElement>["formAction"];
  confirmText: string;
  label?: string;
}) {
  return (
    <button
      type="submit"
      formAction={action}
      className="btn btn--ghost"
      onClick={(e) => {
        if (!window.confirm(confirmText)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {label}
    </button>
  );
}
