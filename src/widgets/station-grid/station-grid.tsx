import { Plus } from 'lucide-react';
import { useState } from 'react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useCreateStationMutation } from '@entities/station/api/station.queries';
import { StationCard } from '@entities/station/ui/station-card';
import type { StationDTO } from '@shared/api/generated/model';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { FieldShell, Input, Textarea } from '@shared/ui/input/input';
import styles from './station-grid.module.scss';

interface StationGridProps {
  stations: StationDTO[];
}

export const StationGrid = ({ stations }: StationGridProps) => {
  const user = useSessionStore((state) => state.user);
  const canCreate = hasPermission(user, 'stations.create');
  const [isCreating, setIsCreating] = useState(false);
  const createStation = useCreateStationMutation();

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h2>Станции</h2>
          <p>Рабочие пространства онлайн-радио с runtime, плейлистами и очередью.</p>
        </div>
        {canCreate && (
          <Button icon={<Plus />} onClick={() => setIsCreating((value) => !value)}>
            Новая станция
          </Button>
        )}
      </div>

      {isCreating && (
        <Card>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              createStation.mutate(
                {
                  name: String(form.get('name')),
                  slug: String(form.get('slug') || '').trim() || undefined,
                  genre: String(form.get('genre') || '').trim() || undefined,
                  description: String(form.get('description') || '').trim() || undefined,
                  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                  isPublic: form.get('isPublic') === 'on',
                  playbackMode: 'sequential',
                  output: { bitrateKbps: 192 },
                  transitionDefaults: { type: 'crossfade', durationMs: 2500, curve: 'equal_power' }
                },
                { onSuccess: () => setIsCreating(false) }
              );
            }}
          >
            <FieldShell label="Название">
              <Input name="name" required placeholder="Main Radio" />
            </FieldShell>
            <FieldShell label="Slug" hint="Можно оставить пустым, если бек генерирует slug сам">
              <Input name="slug" placeholder="main-radio" />
            </FieldShell>
            <FieldShell label="Жанр">
              <Input name="genre" placeholder="Electronic / Talk / Jazz" />
            </FieldShell>
            <FieldShell label="Описание">
              <Textarea name="description" placeholder="Что играет на станции" />
            </FieldShell>
            <label className={styles.checkbox}>
              <input name="isPublic" type="checkbox" />
              <span>Публичная станция</span>
            </label>
            <Button disabled={createStation.isPending} icon={<Plus />}>
              Создать
            </Button>
          </form>
        </Card>
      )}

      {stations.length === 0 ? (
        <EmptyState title="Станций пока нет" text="Создайте первую станцию, затем добавьте плейлист и загрузите треки." />
      ) : (
        <div className={styles.grid}>
          {stations.map((station) => (
            <StationCard key={station.id} station={station} />
          ))}
        </div>
      )}
    </section>
  );
};
