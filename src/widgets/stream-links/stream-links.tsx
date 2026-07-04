import { Copy, ExternalLink, RadioReceiver } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import styles from './stream-links.module.scss';

interface StreamLinksProps {
  slug: string;
  streamUrl?: string | null;
  compact?: boolean;
}

const copy = async (value: string, label: string) => {
  await navigator.clipboard.writeText(value);
  toast.success(`${label} скопирована`);
};

const getListenerUrl = (slug: string) => `${window.location.origin}/listen/${slug}`;

export const StreamLinks = ({ slug, streamUrl, compact }: StreamLinksProps) => {
  const listenerUrl = getListenerUrl(slug);

  return (
    <Card className={compact ? styles.compact : styles.card}>
      <div className={styles.title}>
        <RadioReceiver />
        <div>
          <h2>Поток</h2>
          <p>Две ссылки: прямой audio stream и публичная страница прослушивания.</p>
        </div>
      </div>
      <div className={styles.links}>
        <div>
          <span>Stream URL</span>
          <strong title={streamUrl || undefined}>{streamUrl || 'Появится после запуска вещания'}</strong>
          {streamUrl && (
            <div className={styles.actions}>
              <a href={streamUrl} target="_blank" rel="noreferrer"><ExternalLink /> Открыть</a>
              <Button variant="ghost" icon={<Copy />} onClick={() => copy(streamUrl, 'Stream URL')}>Copy</Button>
            </div>
          )}
        </div>
        <div>
          <span>Listener page</span>
          <strong title={listenerUrl}>{listenerUrl}</strong>
          <div className={styles.actions}>
            <a href={listenerUrl} target="_blank" rel="noreferrer"><ExternalLink /> Открыть</a>
            <Button variant="ghost" icon={<Copy />} onClick={() => copy(listenerUrl, 'Listener page')}>Copy</Button>
          </div>
        </div>
      </div>
    </Card>
  );
};
