import clsx from 'clsx';
import type { ComponentPropsWithoutRef } from 'react';
import logoFullUrl from '@shared/assets/logo-full.svg';
import logoIconUrl from '@shared/assets/logo-icon.svg';
import styles from './logo.module.scss';

type LogoVariant = 'full' | 'icon';

interface LogoProps extends Omit<ComponentPropsWithoutRef<'img'>, 'src'> {
  variant?: LogoVariant;
}

export const Logo = ({ variant = 'full', alt = 'Oncast', className, ...props }: LogoProps) => (
  <img
    className={clsx(styles.logo, styles[variant], className)}
    src={variant === 'icon' ? logoIconUrl : logoFullUrl}
    alt={alt}
    draggable={false}
    {...props}
  />
);
