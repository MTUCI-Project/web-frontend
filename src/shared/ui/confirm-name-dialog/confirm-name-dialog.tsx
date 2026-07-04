import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@shared/ui/button/button';
import { Input } from '@shared/ui/input/input';
import styles from './confirm-name-dialog.module.scss';

interface ConfirmNameDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmationName: string;
  confirmLabel?: string;
  isPending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmNameDialog = ({
  isOpen,
  title,
  description,
  confirmationName,
  confirmLabel = 'Удалить',
  isPending,
  onConfirm,
  onClose
}: ConfirmNameDialogProps) => {
  const [value, setValue] = useState('');
  const isConfirmed = value.trim() === confirmationName;

  useEffect(() => {
    if (!isOpen) return undefined;
    setValue('');

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.backdrop}
          role="presentation"
          onMouseDown={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <motion.section
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onMouseDown={(event) => event.stopPropagation()}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <header className={styles.header}>
              <div className={styles.icon}><AlertTriangle /></div>
              <button className={styles.close} type="button" onClick={onClose} aria-label="Закрыть"><X /></button>
            </header>
            <div className={styles.content}>
              <h2>{title}</h2>
              <p>{description}</p>
              <p className={styles.confirmText}>Для подтверждения введите: <strong>{confirmationName}</strong></p>
              <Input value={value} onChange={(event) => setValue(event.target.value)} autoFocus placeholder={confirmationName} />
            </div>
            <footer className={styles.actions}>
              <Button type="button" variant="ghost" onClick={onClose}>Отмена</Button>
              <Button type="button" variant="danger" onClick={onConfirm} disabled={!isConfirmed || isPending}>{confirmLabel}</Button>
            </footer>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
