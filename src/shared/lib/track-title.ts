const dashPattern = /\s[-–—]\s/;
const yearPattern = /\s+((?:19|20)\d{2})$/;
const extensionPattern = /\.[a-z0-9]{2,5}$/i;
const pathPattern = /^.*[\\/]/;
const unknownArtistPattern = /^(unknown artist|unknown|неизвестный артист|без исполнителя|n\/a|-)?$/i;

export interface ParsedTrackTitle {
  title: string;
  artist: string;
  year?: string;
}

export type TrackTitleSource = {
  title?: string | null;
  artist?: string | null;
  objectKey?: string | null;
  metadata?: unknown;
};

const normalizeValue = (value?: string | null) =>
  (value || '')
    .replace(pathPattern, '')
    .replace(extensionPattern, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const getString = (value: unknown) => (typeof value === 'string' ? value : undefined);
const isKnownArtist = (value?: string | null) => Boolean(normalizeValue(value)) && !unknownArtistPattern.test(normalizeValue(value));

const getMetadataString = (metadata: unknown, keys: string[]) => {
  if (!metadata || typeof metadata !== 'object') return undefined;
  const data = metadata as Record<string, unknown>;
  for (const key of keys) {
    const value = getString(data[key]);
    if (value) return value;
  }
  return undefined;
};

const parseSeparatedTitle = (value?: string | null): ParsedTrackTitle | null => {
  const clean = normalizeValue(value);
  if (!dashPattern.test(clean)) return null;

  const year = clean.match(yearPattern)?.[1];
  const cleanWithoutYear = clean.replace(yearPattern, '').trim();
  const [rawArtist, ...titleParts] = cleanWithoutYear.split(dashPattern);
  const artist = normalizeValue(rawArtist);
  const title = normalizeValue(titleParts.join(' - '));

  if (!title || !isKnownArtist(artist)) return null;
  return { title, artist, year };
};

const getMetadataFallback = (metadata: unknown) =>
  getMetadataString(metadata, ['originalName', 'originalFilename', 'fileName', 'filename', 'name', 'sourceName', 'objectKey']);

const getMetadataTitle = (metadata: unknown) => getMetadataString(metadata, ['title', 'trackTitle', 'name']);
const getMetadataArtist = (metadata: unknown) => getMetadataString(metadata, ['artist', 'albumArtist', 'performer', 'author']);

export const parseTrackTitle = (title?: string | null, artist?: string | null, fallbackTitle?: string | null): ParsedTrackTitle => {
  const cleanTitle = normalizeValue(title || fallbackTitle);
  const cleanArtist = normalizeValue(artist);
  const year = cleanTitle.match(yearPattern)?.[1];
  const titleWithoutYear = cleanTitle.replace(yearPattern, '').trim();

  if (!isKnownArtist(cleanArtist)) {
    const parsedTitle = parseSeparatedTitle(title) || parseSeparatedTitle(fallbackTitle);
    if (parsedTitle) return parsedTitle;
  }

  return {
    title: titleWithoutYear || cleanTitle || 'Без названия',
    artist: isKnownArtist(cleanArtist) ? cleanArtist : 'Неизвестный артист',
    year
  };
};

export const parseTrackEntity = (track?: TrackTitleSource | null): ParsedTrackTitle => {
  if (!track) return parseTrackTitle();
  const metadataTitle = getMetadataTitle(track.metadata);
  const metadataArtist = getMetadataArtist(track.metadata);
  const fallback = track.objectKey || getMetadataFallback(track.metadata);
  const title = track.title || metadataTitle || fallback;
  const artist = isKnownArtist(track.artist) ? track.artist : metadataArtist || track.artist;
  return parseTrackTitle(title, artist, fallback);
};

export const resolveTrackDisplay = parseTrackEntity;
