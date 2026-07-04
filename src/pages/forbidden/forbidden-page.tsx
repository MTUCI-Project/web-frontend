import { Link } from 'react-router-dom';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { Logo } from '@shared/ui/logo/logo';
import styles from './simple-page.module.scss';

export const ForbiddenPage = () => (
  <main className={styles.page}>
    <Link to="/" className={styles.brand} aria-label="Oncast">
      <Logo className={styles.brandLogo} />
    </Link>
    <Card className={styles.card}>
      <span>403</span>
      <h1>Недостаточно прав</h1>
      <p>Этот экран защищен RBAC permissions. Если доступ нужен, роль должен выдать администратор.</p>
      <Link to="/dashboard">
        <Button>Вернуться в обзор</Button>
      </Link>
    </Card>
  </main>
);
