import React, { useEffect } from "react";

// PUBLIC_INTERFACE
export function Modal({ open, title, subtitle, children, footer, onClose }) {
  /** Accessible modal with ESC + backdrop close. */
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={title || "Dialog"}>
        <div className="modal-header">
          <div>
            <strong>{title}</strong>
            {subtitle ? <div className="small" style={{ marginTop: 4 }}>{subtitle}</div> : null}
          </div>
          <button className="btn" onClick={onClose} aria-label="Close dialog">Close</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
}
