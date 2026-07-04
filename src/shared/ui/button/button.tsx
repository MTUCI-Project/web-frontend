import { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import styles from './button.module.scss';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  fullWidth?: boolean;
}

export const Button = ({ children, className, variant = 'primary', icon, fullWidth, ...props }: ButtonProps) => (
  <button className={clsx(styles.button, styles[variant], fullWidth && styles.fullWidth, className)} {...props}>
    {icon}
    <span>{children}</span>
  </button>
);
