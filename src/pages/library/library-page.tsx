import { LibraryTable } from '@widgets/library-table/library-table';
import { LibraryUpload } from '@widgets/library-upload/library-upload';
import styles from './library-page.module.scss';

export const LibraryPage = () => (
  <div className="page">
    <h1 className="page-title">Библиотека</h1>
    <p className="page-subtitle">
      Общий каталог загруженных треков пользователя. Трек загружается через плейлист и затем отображается здесь вместе с контекстом станции.
    </p>
    <div className={styles.content}>
      <LibraryUpload />
      <LibraryTable />
    </div>
  </div>
);
