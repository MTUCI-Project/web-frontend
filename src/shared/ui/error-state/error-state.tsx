import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { getApiErrorDetails } from '@shared/api/client/api-error';
import { Button } from '@shared/ui/button/button';
import styles from './error-state.module.scss';

interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
}

export const ErrorState = ({ error, title, onRetry }: ErrorStateProps) => {
  const details = getApiErrorDetails(error);

  return (
    <div className={styles.error} role="alert">
      <AlertTriangle />
      <div>
        <strong>{title || details.title}</strong>
        <p>{details.message}</p>
        {details.action && <small>{details.action}</small>}
      </div>
      {onRetry && (
        <Button variant="secondary" icon={<RefreshCcw />} onClick={onRetry}>
          Повторить
        </Button>
      )}
    </div>
  );
};
