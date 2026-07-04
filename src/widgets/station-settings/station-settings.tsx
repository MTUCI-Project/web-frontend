import { Save } from 'lucide-react';
import { hasPermission } from '@features/auth/lib/permissions';
import { useSessionStore } from '@features/auth/model/session.store';
import { useUpdateStationMutation } from '@entities/station/api/station.queries';
import type { StationDTO, TransitionDTO } from '@shared/api/generated/model';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { FieldShell, Input, Textarea } from '@shared/ui/input/input';
import styles from './station-settings.module.scss';

const transitionTypes = ['cut', 'fade', 'crossfade'] as const;

const isTransitionType = (value: unknown): value is TransitionDTO['type'] =>
  typeof value === 'string' && transitionTypes.includes(value as TransitionDTO['type']);

const getTransitionDefaults = (value: unknown): TransitionDTO => {
  if (value && typeof value === 'object') {
    const data = value as Partial<TransitionDTO>;
    return {
      type: isTransitionType(data.type) ? data.type : 'crossfade',
      durationMs: typeof data.durationMs === 'number' ? data.durationMs : 2500,
      curve: typeof data.curve === 'string' ? data.curve : 'equal_power'
    };
  }

  return { type: 'crossfade', durationMs: 2500, curve: 'equal_power' };
};

export const StationSettings = ({ station }: { station: StationDTO }) => {
  const user = useSessionStore((state) => state.user);
  const canUpdate = hasPermission(user, 'stations.update');
  const update = useUpdateStationMutation(station.id);
  const transition = getTransitionDefaults(station.transitionDefaults);

  if (!canUpdate) return null;

  return (
    <section className={styles.section}>
      <div>
        <h2>Настройки станции</h2>
        <p>Название, публичность, slug, жанр, таймзона, bitrate и плавность переходов между треками.</p>
      </div>
      <Card>
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const transitionType = String(form.get('transitionType') || transition.type) as TransitionDTO['type'];
            const durationMs = Math.max(0, Number(form.get('transitionDurationMs') || transition.durationMs));
            const curve = String(form.get('transitionCurve') || '').trim();

            update.mutate({
              name: String(form.get('name')),
              slug: String(form.get('slug') || '').trim() || undefined,
              genre: String(form.get('genre') || '').trim() || undefined,
              description: String(form.get('description') || '').trim() || undefined,
              timezone: String(form.get('timezone') || station.timezone),
              isPublic: form.get('isPublic') === 'on',
              playbackMode: form.get('playbackMode') as StationDTO['playbackMode'],
              output: { bitrateKbps: Number(form.get('bitrate') || station.outputBitrateKbps || 192) },
              transitionDefaults: { type: transitionType, durationMs, curve: curve || undefined }
            });
          }}
        >
          <FieldShell label="Название"><Input name="name" defaultValue={station.name} required /></FieldShell>
          <FieldShell label="Slug"><Input name="slug" defaultValue={station.slug} /></FieldShell>
          <FieldShell label="Жанр"><Input name="genre" defaultValue={station.genre || ''} /></FieldShell>
          <FieldShell label="Таймзона"><Input name="timezone" defaultValue={station.timezone} /></FieldShell>
          <FieldShell label="Bitrate, kbps"><Input name="bitrate" type="number" min={64} max={320} defaultValue={station.outputBitrateKbps} /></FieldShell>
          <label className={styles.selectWrap}>
            <span>Playback mode</span>
            <select name="playbackMode" defaultValue={station.playbackMode}>
              <option value="sequential">Sequential</option>
              <option value="shuffle">Shuffle</option>
            </select>
          </label>
          <div className={styles.subsection}>
            <strong>Плавные переходы</strong>
            <span>Настройки crossfade/fade между треками для radio-engine.</span>
          </div>
          <label className={styles.selectWrap}>
            <span>Тип перехода</span>
            <select name="transitionType" defaultValue={transition.type}>
              <option value="cut">Cut</option>
              <option value="fade">Fade</option>
              <option value="crossfade">Crossfade</option>
            </select>
          </label>
          <FieldShell label="Длительность перехода, ms">
            <Input name="transitionDurationMs" type="number" min={0} max={12000} step={100} defaultValue={transition.durationMs} />
          </FieldShell>
          <FieldShell label="Кривая перехода">
            <Input name="transitionCurve" defaultValue={transition.curve || ''} placeholder="equal_power, linear" />
          </FieldShell>
          <FieldShell label="Описание" className={styles.full}><Textarea name="description" defaultValue={station.description || ''} /></FieldShell>
          <label className={styles.checkbox}><input name="isPublic" type="checkbox" defaultChecked={station.isPublic} /><span>Публичная станция</span></label>
          <Button icon={<Save />} disabled={update.isPending}>Сохранить</Button>
        </form>
      </Card>
    </section>
  );
};
