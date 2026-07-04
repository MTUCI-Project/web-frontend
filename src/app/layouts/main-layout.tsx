import { motion } from 'framer-motion';
import { ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AppShell } from '@widgets/app-shell/app-shell';

const fadeMs = 180;
const transition = { duration: fadeMs / 1000, ease: [0.4, 0, 0.2, 1] } as const;

const AnimatedContent = () => {
  const location = useLocation();
  const outlet = useOutlet();
  const pageKey = useMemo(() => `${location.pathname}${location.search}`, [location.pathname, location.search]);
  const [visible, setVisible] = useState(true);
  const [rendered, setRendered] = useState<ReactNode>(outlet);
  const renderedKeyRef = useRef(pageKey);
  const timerRef = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (renderedKeyRef.current === pageKey) return undefined;

    setVisible(false);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      renderedKeyRef.current = pageKey;
      setRendered(outlet);
      window.requestAnimationFrame(() => setVisible(true));
    }, fadeMs);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [outlet, pageKey]);

  return (
    <motion.div
      animate={{ opacity: visible ? 1 : 0 }}
      transition={transition}
      style={{ minWidth: 0, pointerEvents: visible ? 'auto' : 'none' }}
    >
      {rendered}
    </motion.div>
  );
};

export const MainLayout = () => (
  <AppShell>
    <AnimatedContent />
  </AppShell>
);
