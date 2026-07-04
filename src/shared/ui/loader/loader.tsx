import clsx from 'clsx';
import styles from './loader.module.scss';

interface LoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export const Loader = ({ label = 'Загрузка', fullScreen }: LoaderProps) => (
  <div className={clsx(styles.wrapper, fullScreen && styles.fullScreen)}>
    <div className={styles.loader} aria-hidden />
    <span>{label}</span>
  </div>
);
