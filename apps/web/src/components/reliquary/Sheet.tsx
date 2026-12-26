"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * A native modal <dialog> in the card's own gold frame. Escape, the Close button and a tap outside dismiss it; the
 * browser keeps Tab inside and gives focus back to what opened it.
 */
export function Sheet({ labelledBy, kind, onClose, children }: { labelledBy: string; kind: "card" | "list" | "win"; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="rlq-sheet"
      data-kind={kind}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rlq-sheet-body">
        {children}
        <button type="button" className="rlq-sheet-close" aria-label="Close" onClick={onClose}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
