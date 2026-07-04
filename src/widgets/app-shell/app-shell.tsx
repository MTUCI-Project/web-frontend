import { Bell, Gauge, Library, ListMusic, LogOut, Megaphone, Menu, Radio, Shield, X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { hasPermissions } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { Button } from '@shared/ui/button/button';
import { Logo } from '@shared/ui/logo/logo';
import styles from './app-shell.module.scss';

const links = [
  { to: '/dashboard', label: 'Обзор', icon: Gauge, permissions: ['stations.read'] },
  { to: '/stations', label: 'Станции', icon: Radio, permissions: ['stations.read'] },
  { to: '/playlists', label: 'Плейлисты', icon: ListMusic, permissions: ['stations.read', 'playlists.read'] },
  { to: '/library', label: 'Библиотека', icon: Library, permissions: ['library.read'] },
  { to: '/announcements', label: 'TTS', icon: Megaphone, permissions: ['announcements.manage'] },
  { to: '/admin', label: 'Админ', icon: Shield, permissions: ['users.read', 'stations.read_all'], any: true }
];

export const AppShell = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSessionStore((state) => state.user);
  const logout = useSessionStore((state) => state.logout);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className={styles.shell}>
      <aside className={clsx(styles.sidebar, isOpen && styles.open)} aria-label="Основное меню">
        <Link to="/dashboard" className={styles.brand} aria-label="Oncast dashboard">
          <Logo className={styles.brandLogo} />
        </Link>

        <nav className={styles.nav}>
          {links
            .filter((link) => hasPermissions(user, link.permissions, link.any))
            .map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) => clsx(styles.link, isActive && styles.active)}>
                <Icon />
                <span>{label}</span>
              </NavLink>
            ))}
        </nav>

        <div className={styles.profile}>
          <div>
            <strong>{user?.displayName || user?.email}</strong>
            <small>{user?.roles.join(', ')}</small>
          </div>
          <Button variant="ghost" onClick={handleLogout} icon={<LogOut />}>
            Выйти
          </Button>
        </div>
      </aside>

      {isOpen && <button className={styles.scrim} aria-label="Закрыть меню" onClick={() => setIsOpen(false)} />}

      <header className={styles.mobileTopbar}>
        <button className={styles.mobileMenu} onClick={() => setIsOpen((value) => !value)} aria-label="Открыть меню">
          {isOpen ? <X /> : <Menu />}
        </button>
        <Link to="/dashboard" className={styles.mobileBrand} aria-label="Oncast dashboard">
          <Logo className={styles.mobileLogo} />
        </Link>
        <Bell />
      </header>

      <main className={styles.content}>{children}</main>
    </div>
  );
};
