import { HTMLAttributes } from 'react';
import clsx from 'clsx';
import styles from './card.module.scss';

export const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={clsx(styles.card, className)} {...props} />
);
