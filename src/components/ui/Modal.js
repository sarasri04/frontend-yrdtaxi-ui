import React, { useEffect } from "react";

// Simple modal dialog. Closes on Escape and on backdrop click.
function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="app-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="app-modal" role="dialog" aria-modal="true" style={wide ? { maxWidth: 820 } : undefined}>
        <div className="app-modal-head">
          <h3>{title}</h3>
          <button className="app-modal-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default Modal;
