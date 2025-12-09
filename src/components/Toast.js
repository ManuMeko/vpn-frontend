// src/components/Toast.js
import React, { useEffect } from 'react';

function Toast({
  open,
  message,
  type = 'success', // success | error | info
  autoClose = 3000,
  onClose,
}) {
  useEffect(() => {
    if (!open || !autoClose) return;

    const id = setTimeout(() => {
      onClose && onClose();
    }, autoClose);

    return () => clearTimeout(id);
  }, [open, autoClose, onClose]);

  if (!open) return null;

  return (
    <div className={`toast toast-${type}`}>
      <span className="toast-message">{message}</span>
      {onClose && (
        <button
          className="toast-close"
          onClick={onClose}
          type="button"
        >
          ×
        </button>
      )}
    </div>
  );
}

export default Toast;
