import { ArrowUpRight, Headphones, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useDeleteStationMutation } from '@entities/station/api/station.queries';
import type { StationDTO } from '@shared/api/generated/model';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { ConfirmNameDialog } from '@shared/ui/confirm-name-dialog/confirm-name-dialog';
import styles from './station-card.module.scss';

interface StationCardProps {
  station: StationDTO;
}

export const StationCard = ({ station }: StationCardProps) => {
  const user = useSessionStore((state) => state.user);
  const canDelete = hasPermission(user, 'stations.delete');
  const deleteMutation = useDeleteStationMutation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <>
      <Card className={styles.card}>
        <div className={styles.top}>
          <Badge tone={station.desiredState === 'on_air' ? 'success' : 'muted'}>{station.desiredState}</Badge>
          <Badge tone={station.isPublic ? 'accent' : 'muted'}>{station.isPublic ? 'public' : 'private'}</Badge>
        </div>
        <div>
          <h3>{station.name}</h3>
          <p>{station.description || station.genre || 'Описание станции пока пустое'}</p>
        </div>
        <dl className={styles.meta}>
          <div>
            <dt>Slug</dt>
            <dd>{station.slug}</dd>
          </div>
          <div>
            <dt>Mode</dt>
            <dd>{station.playbackMode}</dd>
          </div>
          <div>
            <dt>Bitrate</dt>
            <dd>{station.outputBitrateKbps} kbps</dd>
          </div>
        </dl>
        <div className={styles.actions}>
          <Link to={`/stations/${station.id}`} className={styles.openLink}>
            Открыть <ArrowUpRight />
          </Link>
          <Link to={`/listen/${station.slug}`} className={styles.listenLink}>
            Слушать <Headphones />
          </Link>
          {canDelete && (
            <Button variant="danger" icon={<Trash2 />} onClick={() => setIsConfirmOpen(true)} disabled={deleteMutation.isPending}>
              Удалить
            </Button>
          )}
        </div>
      </Card>

      <ConfirmNameDialog
        isOpen={isConfirmOpen}
        title="Удалить станцию?"
        description="Это действие удалит станцию и связанные настройки эфира. Для защиты от случайного клика нужно ввести название станции."
        confirmationName={station.name}
        isPending={deleteMutation.isPending}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => deleteMutation.mutate(station.id, { onSuccess: () => setIsConfirmOpen(false) })}
      />
    </>
  );
};
