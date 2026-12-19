import type { Level, Track } from '../types';

export const sortOptions = [
  { value: 'time', label: 'По времени' },
  { value: 'title', label: 'По названию' },
  { value: 'speaker', label: 'По спикеру' },
] as const;

export const levelOptions = [
  { value: 'BEGINNER', label: 'Начальный' },
  { value: 'INTERMEDIATE', label: 'Средний' },
  { value: 'ADVANCED', label: 'Продвинутый' },
] as const satisfies readonly { value: Level; label: string }[];

export interface ScheduleFilters {
  day: string;
  track: Track | '';
  level: Level | '';
  speaker: string;
  room: string;
  search: string;
  sort: (typeof sortOptions)[number]['value'];
}

export function parseScheduleFilters(
  params: URLSearchParams,
  options: { days: readonly string[]; tracks: readonly Track[]; speakerIds: readonly string[]; roomIds?: readonly string[] },
): ScheduleFilters {
  const day = params.get('day');
  const track = params.get('track')?.toLowerCase();
  const speaker = params.get('speaker');

  return {
    day: options.days.find((date, index) => day === date || day === String(index + 1)) ?? '',
    track: options.tracks.find(value => value.toLowerCase() === track) ?? '',
    level: levelOptions.find(({ value }) => value === params.get('level'))?.value ?? '',
    speaker: options.speakerIds.find(id => id === speaker) ?? '',
    room: options.roomIds?.find(id => id === params.get('room')) ?? '',
    search: params.get('search')?.slice(0, 120) ?? '',
    sort: sortOptions.find(({ value }) => value === params.get('sort'))?.value ?? 'time',
  };
}

export function writeScheduleFilters(params: URLSearchParams, filters: ScheduleFilters): URLSearchParams {
  const result = new URLSearchParams(params);
  const values = { ...filters, track: filters.track.toLowerCase(), sort: filters.sort === 'time' ? '' : filters.sort };

  for (const [key, value] of Object.entries(values)) {
    if (value) result.set(key, value);
    else result.delete(key);
  }

  return result;
}
