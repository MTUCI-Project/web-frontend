import { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import clsx from 'clsx';
import styles from './input.module.scss';

interface FieldShellProps {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

export const FieldShell = ({ label, hint, children, className }: FieldShellProps) => (
  <label className={clsx(styles.field, className)}>
    <span className={styles.label}>{label}</span>
    {children}
    {hint && <span className={styles.hint}>{hint}</span>}
  </label>
);

export const Input = ({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={clsx(styles.input, className)} {...props} />
);

export const Textarea = ({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={clsx(styles.input, styles.textarea, className)} {...props} />
);
