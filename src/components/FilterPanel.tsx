import type { Speaker, Track } from '../types';
import { levelOptions, sortOptions, type ScheduleFilters } from '../utils/scheduleFilters';
import './FilterPanel.css';

interface Props {
  tracks: Track[];
  speakers: Speaker[];
  rooms: { id: string; name: string }[];
  filters: ScheduleFilters;
  onChange: (patch: Partial<ScheduleFilters>) => void;
  onReset: () => void;
}

export default function FilterPanel({ tracks, speakers, rooms, filters, onChange, onReset }: Props) {
  return (
    <div className="filter-panel" role="group" aria-label="Фильтры расписания">
      <input
        type="search"
        aria-label="Поиск докладов"
        placeholder="Поиск докладов…"
        maxLength={120}
        value={filters.search}
        onChange={event => onChange({ search: event.target.value })}
      />
      <select aria-label="Трек" value={filters.track} onChange={event =>
        onChange({ track: tracks.find(track => track === event.target.value) ?? '' })
      }>
        <option value="">Все треки</option>
        {tracks.map(track => <option key={track} value={track}>{track}</option>)}
      </select>
      <select aria-label="Уровень" value={filters.level} disabled title="API ConfHub не передаёт уровень доклада">
        <option value="">Уровень не указан</option>
        {levelOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
      <select aria-label="Зал" value={filters.room} onChange={event => onChange({ room: event.target.value })}>
        <option value="">Все залы</option>
        {rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
      </select>
      <select aria-label="Спикер" value={filters.speaker} onChange={event =>
        onChange({ speaker: event.target.value })
      }>
        <option value="">Все спикеры</option>
        {speakers.map(speaker => <option key={speaker.id} value={speaker.id}>{speaker.name}</option>)}
      </select>
      <select aria-label="Сортировка" value={filters.sort} onChange={event =>
        onChange({ sort: sortOptions.find(({ value }) => value === event.target.value)?.value ?? 'time' })
      }>
        {sortOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button className="btn-link" onClick={onReset}>Сбросить</button>
    </div>
  );
}
