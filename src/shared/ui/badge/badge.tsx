import { HTMLAttributes } from 'react';
import clsx from 'clsx';
import styles from './badge.module.scss';

type Tone = 'accent' | 'muted' | 'success' | 'danger' | 'warning';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export const Badge = ({ tone = 'muted', className, ...props }: BadgeProps) => (
  <span className={clsx(styles.badge, styles[tone], className)} {...props} />
);
