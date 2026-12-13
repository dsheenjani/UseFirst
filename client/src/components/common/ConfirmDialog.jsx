import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import styles from './ConfirmDialog.module.css';

export default function ConfirmDialog({ open, title, description, children, confirmLabel = 'Confirm', pending = false, onConfirm, onClose, danger = false }) {
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open) {
      triggerRef.current = document.activeElement;
      if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector('button')?.focus();
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      triggerRef.current?.focus?.();
    }
    return undefined;
  }, [open]);

  function close() {
    if (!pending) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="dialog-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === dialogRef.current) close(); }}
    >
      <div className={styles.content}>
        <button type="button" className={styles.close} aria-label="Close dialog" disabled={pending} onClick={close}><X size={19} /></button>
        <h2 id="dialog-title">{title}</h2>
        {description && <p>{description}</p>}
        {children}
        <div className={styles.actions}>
          <button type="button" className="button button-secondary" disabled={pending} onClick={close}>Cancel</button>
          <button type="button" className={`button ${danger ? 'button-danger' : 'button-primary'}`} disabled={pending} onClick={onConfirm}>{pending ? 'Please wait…' : confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}
