import { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useSessionStore } from '@features/auth/model/session.store';
import { getApiErrorMessage } from '@shared/api/client/api-error';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { FieldShell, Input } from '@shared/ui/input/input';
import { Logo } from '@shared/ui/logo/logo';
import styles from './auth-page.module.scss';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export const AuthPage = ({ mode }: AuthPageProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useSessionStore((state) => state.login);
  const register = useSessionStore((state) => state.register);
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard';
  const isRegister = mode === 'register';

  if (isAuthenticated) return <Navigate to={from} replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    const displayName = String(form.get('displayName') || '').trim() || undefined;

    try {
      if (isRegister) await register({ email, password, displayName });
      else await login({ email, password });
      toast.success(isRegister ? 'Аккаунт создан' : 'Добро пожаловать');
      navigate(from, { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Не удалось войти'));
    }
  };

  return (
    <main className={styles.page}>
      <Link to="/" className={styles.brand} aria-label="Oncast">
        <Logo className={styles.brandLogo} />
      </Link>
      <Card className={styles.card}>
        <span className={styles.eyebrow}>{isRegister ? 'create account' : 'service login'}</span>
        <h1>{isRegister ? 'Запустить свой эфир' : 'Войти в панель'}</h1>
        <p>{isRegister ? '' : ''}</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {isRegister && (
            <FieldShell label="Отображаемое имя">
              <Input name="displayName" placeholder="you" autoComplete="name" />
            </FieldShell>
          )}
          <FieldShell label="Email">
            <Input name="email" type="email" required placeholder="you@example.com" autoComplete="email" />
          </FieldShell>
          <FieldShell label="Пароль">
            <Input name="password" type="password" required minLength={8} placeholder="••••••••" autoComplete={isRegister ? 'new-password' : 'current-password'} />
          </FieldShell>
          <Button fullWidth>{isRegister ? 'Зарегистрироваться' : 'Войти'}</Button>
        </form>

        <footer>
          {isRegister ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Войти' : 'Зарегистрироваться'}</Link>
        </footer>
      </Card>
    </main>
  );
};
