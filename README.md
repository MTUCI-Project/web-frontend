# Oncast Frontend

Frontend для онлайн-хостинга радио Oncast. Приложение сделано как SPA на React и работает поверх существующего `control-plane` backend: авторизация, RBAC, станции, runtime, плейлисты, расписание, библиотека треков, очередь, публичный плеер и admin API.

## Что реализовано

- Авторизация и регистрация через `/auth/login`, `/auth/register`, восстановление сессии через `/users/me`.
- Поддержка httpOnly cookie auth и bearer tokens, если backend возвращает токены в body.
- RBAC guard для экранов и действий: пользователь без нужных permissions не увидит экран или action button.
- Dashboard, список станций, создание/редактирование/удаление станций.
- Детальная страница станции: runtime через WebSocket, start/stop/skip, active playlist, stream/listener links, настройки станции и transition defaults.
- Публичная страница прослушивания `/listen/:slug` с кастомным live audio-player: play/pause, volume, now-playing и copy прямого stream URL. При паузе соединение со stream сбрасывается, чтобы следующий play подключался к актуальному live-кадру, а не к старому буферу.
- Плейлисты: отдельная общая вкладка по всем станциям пользователя и station-scoped manager.
- Playlist API: create/update/delete, upload audio, active playlist, reorder items.
- Schedule API: daily schedule editor, назначение плейлиста на слот времени.
- Queue API: read, shuffle, add-next из библиотеки, remove, reorder up/down.
- Library API: загрузка через выбранный station playlist, поиск, update metadata, delete track, адаптивная таблица без перекрытия длинных названий.
- Парсинг названий формата `Artist - Title`, включая кейсы вроде `Elton Britt - Uranium Fever`.
- Admin API: пользователи, ban/unban/delete/restore, роли, assign/remove role, permissions, станции, playback operations, engine events с фильтрами.
- Вкладка TTS объявлений — визуальная заготовка без рабочих API-действий, потому что feature пока не реализована на backend-стороне.
- Нормализованная обработка ошибок: UI показывает понятное описание, причину и действие, а не только код ответа.
- Toast-уведомления через `sonner`, включая frontend-visible ошибки из runtime WebSocket.
- Темная адаптивная UI-палитра с акцентом `#02E1DE`, без декоративных градиентов.
- Page transitions через `framer-motion`: fade-out/fade-in 180ms, анимируется только content area, sidebar не пропадает при переходах.

Фичи, которых нет или которые не готовы в backend API, не реализованы как рабочие сценарии. TTS announcements оставлены визуально, чтобы не имитировать неработающий функционал.

## Стек

- React 19 + TypeScript
- Vite
- React Router
- TanStack Query
- Zustand
- Orval + Axios
- SCSS Modules
- Framer Motion
- Sonner
- Lucide React

## Архитектура

Проект организован в стиле Feature-Sliced Design:

```txt
src/
  app/        # providers, router, layouts, global styles
  pages/      # route-level screens
  widgets/    # крупные UI-блоки экранов
  features/   # auth/runtime feature logic
  entities/   # station/library/admin API и entity UI
  shared/     # api client, generated api, ui-kit, utils
```

Стили лежат рядом с компонентами: `component.tsx` + `component.module.scss`.

Ограничение `600` строк применяется к ручному коду. `src/shared/api/generated/**` создается Orval из Swagger и вручную не редактируется.

## Порты и запуск

Frontend сам отдает SPA во время dev/preview, без nginx-конфига в репозитории.

- Dev server: `http://localhost:5173`
- Production preview/static server: `http://localhost:4173`

DevOps на production стороне должен отдать содержимое `dist/` любым статическим сервером и настроить SPA fallback на `index.html` для вложенных роутов вроде `/stations/:id` и `/listen/:slug`.

## Переменные окружения

Скопируйте `.env.example` в `.env`:

```bash
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:3000
VITE_WS_URL=ws://localhost:3000
VITE_APP_NAME=Oncast
```

Для production обычно:

```env
VITE_API_URL=https://api.example.com
VITE_WS_URL=wss://api.example.com
```

## Команды

```bash
npm install
npm run dev
```

Проверки и сборка:

```bash
npm run api:generate
npm run typecheck
npm run lint
npm run build
npm run preview
```

`npm run build` сначала запускает Orval, затем TypeScript build и Vite production build.

## Orval

Swagger лежит в `openapi/swagger.json`.

Генерация:

```bash
npm run api:generate
```

Конфиг: `orval.config.ts`.

Generated-код лежит в:

```txt
src/shared/api/generated/
```

Generated не правится вручную. Для бизнес-логики поверх generated functions используются ручные query/mutation hooks в `entities/**/api`.

## RBAC

Основные guards:

- `/stations` требует `stations.read`
- `/stations/:stationId` требует `stations.read` + `runtime.read`
- `/playlists` требует `stations.read` + `playlists.read`
- `/library` требует `library.read`
- `/announcements` требует `announcements.manage`
- `/admin` требует любую из permissions: `users.read`, `stations.read_all`, `roles.read`, `engine_events.read_all`

Дополнительные кнопки и формы скрываются по конкретным permissions:

- `stations.create`, `stations.update`, `stations.delete`, `stations.playback`
- `playlists.read`, `playlists.manage`
- `library.read`, `library.manage`
- `queue.read`, `queue.manage`
- `schedules.manage`
- `announcements.manage`
- `users.ban`, `users.manage`, `roles.assign`, `stations.manage_all`

Это не заменяет backend RBAC, а дублирует его на UI-уровне, чтобы пользователь не видел недоступные действия.

## WebSocket runtime

Private runtime подключается к:

```txt
/ws/stations/:id/runtime
```

Private WS получает token через query parameter, если access token есть в body-storage. Если backend работает только на httpOnly cookies и same-origin, WebSocket также сможет использовать cookies браузера. При закрытии private WS фронт сначала пробует refresh access token и только затем reconnect; если refresh не удался, reconnect останавливается и сессия очищается.

## Production notes

Репозиторий не содержит nginx/docker-конфиг по требованию. Минимальный production flow:

```bash
npm ci
npm run build
npm run preview
```

`preview` отдает собранный frontend на `4173`. Для реального production лучше использовать инфраструктурный static hosting, который обслуживает `dist/` и возвращает `index.html` для SPA routes.

## Последние frontend-поведения

- Private WS перед открытием соединения проверяет JWT `exp`. Если access token истек или почти истек, сначала вызывается `POST /auth/refresh?tokens=body`, затем socket открывается уже с новым `?token=`. Это важно для deployment, где WS-auth использует query token, а не только cookies.
- Публичный player не использует audio-buffer progress. Play всегда открывает stream URL с fresh cursor, чтобы после паузы браузер подключался к live-потоку, а не продолжал старый буфер.
- В player отображается прогресс текущего трека из public runtime (`currentTrack.progress/startedAt/durationMs`), а не прогресс HTMLAudioElement.
- Общий парсер названий находится в `src/shared/lib/track-title.ts` и используется для runtime, public player, library, playlists и queue. Форматы вроде `Five Stars - Atom Bomb Baby` разбираются на artist/title, даже если backend вернул `Unknown Artist`.
- Раздел `/playlists` показывает deduplicated общий список плейлистов по всем станциям. Поиск ищет и по названию плейлиста, и по станциям. Редактирование открывается в drawer с backdrop blur.
- API для добавления уже существующего library track в произвольный playlist в swagger нет. Поэтому в playlist drawer добавление трека реализовано через доступный endpoint `POST /playlists/:id/items/upload`, удаление — через `DELETE /library/tracks/:id`.
