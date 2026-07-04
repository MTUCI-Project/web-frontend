import type { AxiosError } from 'axios';
import type { ErrorEnvelopeDTO } from '@shared/api/generated/model';

type ApiErrorMeta = {
  status?: number;
  code?: string;
  title: string;
  message: string;
  action?: string;
};

const byStatus: Record<number, Omit<ApiErrorMeta, 'status' | 'code'>> = {
  400: {
    title: 'Некорректные данные',
    message: 'Проверьте поля формы: сервер не смог принять запрос.',
    action: 'Исправьте подсвеченные значения и попробуйте снова.'
  },
  401: {
    title: 'Нужна авторизация',
    message: 'Сессия истекла или токен больше не действителен.',
    action: 'Войдите в аккаунт заново.'
  },
  403: {
    title: 'Недостаточно прав',
    message: 'Для этого действия у пользователя нет нужного RBAC-разрешения.',
    action: 'Проверьте роль или обратитесь к администратору.'
  },
  404: {
    title: 'Не найдено',
    message: 'Запрошенный объект отсутствует или недоступен текущему пользователю.',
    action: 'Обновите список и выберите актуальный объект.'
  },
  409: {
    title: 'Конфликт состояния',
    message: 'Данные уже изменились или объект находится в несовместимом состоянии.',
    action: 'Обновите страницу и повторите действие.'
  },
  413: {
    title: 'Файл слишком большой',
    message: 'Сервер отклонил загрузку из-за ограничения размера.',
    action: 'Выберите файл меньше или измените лимиты на бэке.'
  },
  415: {
    title: 'Неподдерживаемый формат',
    message: 'Формат файла или Content-Type не поддерживается.',
    action: 'Загрузите аудиофайл разрешенного типа.'
  },
  429: {
    title: 'Слишком много запросов',
    message: 'Сработало ограничение частоты запросов.',
    action: 'Подождите немного и повторите действие.'
  },
  500: {
    title: 'Ошибка сервера',
    message: 'На сервере произошла внутренняя ошибка.',
    action: 'Повторите позже или проверьте логи бэка.'
  },
  502: {
    title: 'Бэк недоступен',
    message: 'Прокси или API gateway не получил корректный ответ.',
    action: 'Проверьте доступность user/radio backend.'
  },
  503: {
    title: 'Сервис временно недоступен',
    message: 'API или radio-engine сейчас не готов обработать запрос.',
    action: 'Повторите действие после восстановления сервиса.'
  }
};

const byCode: Record<string, Partial<ApiErrorMeta>> = {
  station_not_found: { title: 'Станция не найдена' },
  playlist_not_found: { title: 'Плейлист не найден' },
  track_not_found: { title: 'Трек не найден' },
  forbidden: { title: 'Недостаточно прав' },
  validation_error: { title: 'Некорректные данные' },
  invalid_credentials: { title: 'Неверный email или пароль' },
  duplicate_slug: {
    title: 'Slug уже занят',
    message: 'Станция с таким slug уже существует.',
    action: 'Укажите другой публичный адрес станции.'
  }
};

export const getApiErrorDetails = (error: unknown, fallback = 'Что-то пошло не так'): ApiErrorMeta => {
  const axiosError = error as AxiosError<ErrorEnvelopeDTO>;
  const status = axiosError?.response?.status;
  const envelope = axiosError?.response?.data?.error;
  const code = envelope?.code;
  const serverMessage = envelope?.message;
  const base = status ? byStatus[status] : undefined;
  const codeOverride = code ? byCode[code] : undefined;

  if (!axiosError?.response && axiosError?.message) {
    return {
      title: 'Нет соединения с API',
      message: 'Фронт не получил ответ от сервера.',
      action: 'Проверьте VITE_ONCAST_API_URL, CORS и доступность бэка.',
      code
    };
  }

  return {
    status,
    code,
    title: codeOverride?.title || base?.title || 'Ошибка запроса',
    message: codeOverride?.message || serverMessage || base?.message || axiosError?.message || fallback,
    action: codeOverride?.action || base?.action
  };
};

export const getApiErrorMessage = (error: unknown, fallback = 'Что-то пошло не так') => {
  const details = getApiErrorDetails(error, fallback);
  return details.action ? `${details.title}. ${details.message} ${details.action}` : `${details.title}. ${details.message}`;
};

export const getApiErrorCode = (error: unknown) => {
  const axiosError = error as AxiosError<ErrorEnvelopeDTO>;
  return axiosError?.response?.data?.error?.code;
};
