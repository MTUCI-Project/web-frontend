import { ReactNode } from 'react';
import { Card } from '@shared/ui/card/card';
import styles from './empty-state.module.scss';

interface EmptyStateProps {
  title: string;
  text: string;
  action?: ReactNode;
}

export const EmptyState = ({ title, text, action }: EmptyStateProps) => (
  <Card className={styles.empty}>
    <div className={styles.orb} />
    <h3>{title}</h3>
    <p>{text}</p>
    {action}
  </Card>
);
