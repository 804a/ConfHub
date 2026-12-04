import type { Speaker, Track } from '../types';
import { levelOptions, sortOptions, type ScheduleFilters } from '../utils/scheduleFilters';
import './FilterPanel.css';

interface Props {
  tracks: Track[];
  speakers: Speaker[];
  filters: ScheduleFilters;
  onChange: (patch: Partial<ScheduleFilters>) => void;
  onReset: () => void;
}

export default function FilterPanel({ tracks, speakers, filters, onChange, onReset }: Props) {
  return (
    <div className="filter-panel" role="group" aria-label="Фильтры расписания">
      <input
        type="search"
        aria-label="Поиск по названию"
        placeholder="Поиск по названию…"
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
      <select aria-label="Уровень" value={filters.level} onChange={event =>
        onChange({ level: levelOptions.find(({ value }) => value === event.target.value)?.value ?? '' })
      }>
        <option value="">Все уровни</option>
        {levelOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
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
