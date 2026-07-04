import { Megaphone, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { FieldShell, Input, Textarea } from '@shared/ui/input/input';
import styles from './announcements-preview.module.scss';

export const AnnouncementsPreview = ({ stationName }: { stationName?: string }) => {
  const [text, setText] = useState('Уважаемые гости, через 10 минут действует специальное предложение на кофе.');

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h2>TTS объявления</h2>
          <p>Визуальная заготовка под голосовые объявления. API-флоу пока не подключен, чтобы не показывать неработающий функционал.</p>
        </div>
        <span className={styles.pill}><Sparkles /> planned</span>
      </div>
      <div className={styles.grid}>
        <Card>
          <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
            <FieldShell label="Станция"><Input value={stationName || 'Выберите станцию'} disabled /></FieldShell>
            <FieldShell label="Название"><Input placeholder="Lunch promo" disabled /></FieldShell>
            <FieldShell label="Голос"><Input value="ru-RU / neutral" disabled /></FieldShell>
            <FieldShell label="Текст объявления"><Textarea value={text} onChange={(event) => setText(event.target.value)} /></FieldShell>
            <Button disabled icon={<Megaphone />}>Сгенерировать TTS</Button>
          </form>
        </Card>
        <Card className={styles.preview}>
          <span>Preview</span>
          <p>{text}</p>
          <small>Когда backend feature будет готова: здесь появится статус job, длительность, предпрослушивание и кнопка отправки поверх эфира.</small>
        </Card>
      </div>
    </section>
  );
};
