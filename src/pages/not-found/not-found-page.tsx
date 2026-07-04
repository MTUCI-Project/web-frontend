import { Link } from 'react-router-dom';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { Logo } from '@shared/ui/logo/logo';
import styles from './not-found-page.module.scss';

export const NotFoundPage = () => (
  <main className={styles.page}>
    <Link to="/" className={styles.brand} aria-label="Oncast">
      <Logo className={styles.brandLogo} />
    </Link>
    <Card className={styles.card}>
      <span>404</span>
      <h1>Страница не найдена</h1>
      <p>Маршрут не существует или фича пока не реализована на backend.</p>
      <Link to="/dashboard">
        <Button>В панель</Button>
      </Link>
    </Card>
  </main>
);
