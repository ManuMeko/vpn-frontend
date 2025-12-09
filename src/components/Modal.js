// src/components/Modal.js
import React, { useEffect } from 'react';
import Button from './Button';

function Modal({
  open,
  title,
  children,
  confirmText = 'Aceptar',
  cancelText = 'Cancelar',
  onConfirm,
  onCancel,
  hideFooter = false,
  closeOnEsc = true,
  closeOnBackdrop = true,
}) {
  if (!open) return null;

  const handleBackdropClick = (e) => {
    if (!closeOnBackdrop) return;
    if (e.target === e.currentTarget && onCancel) {
      onCancel();
    }
  };

  useEffect(() => {
    if (!closeOnEsc) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onCancel) {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeOnEsc, onCancel]);

  return (
    <div className="modal-overlay" onClick={handleBackdropClick}>
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Diálogo'}
      >
        {title && <h2 className="modal-title">{title}</h2>}

        <div className="modal-body">{children}</div>

        {!hideFooter && (
          <div className="modal-footer">
            {onCancel && (
              <Button variant="ghost" fullWidth={false} onClick={onCancel}>
                {cancelText}
              </Button>
            )}
            {onConfirm && (
              <Button variant="primary" fullWidth={false} onClick={onConfirm}>
                {confirmText}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Modal;
