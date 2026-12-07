import { useEffect, useRef, type ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Boîte de dialogue modale accessible : Échap ferme, le focus revient à l'ouvreur. */
export default function Dialog({ open, onClose, title, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      lastFocus.current = document.activeElement as HTMLElement | null;
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onClose = () => {
      onClose();
      lastFocus.current?.isConnected && lastFocus.current.focus();
    };
    el.addEventListener('close', onClose);
    return () => el.removeEventListener('close', onClose);
  }, [onClose]);

  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onCancel={onClose}>
      <button type="button" className="close" aria-label="Fermer la fenêtre" onClick={onClose}>
        ×
      </button>
      <h2 id="dialog-title">{title}</h2>
      {children}
    </dialog>
  );
}
