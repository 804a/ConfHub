import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import FilterPanel from '../components/FilterPanel';
import NotFoundPage from './NotFoundPage';
import ScheduleGroups from '../components/ScheduleGroups';
import { useScheduleFilters } from '../hooks/useScheduleFilters';
import { selectCatalog, selectGroupTimeSlots, setGroupTimeSlots, useAppDispatch, useAppSelector } from '../store/store';
import type { Catalog } from '../data/catalogRepository';
import type { Conference } from '../types';
import { sortTalksByTime } from '../utils/schedule';
import { formatDate } from '../utils/format';

export default function SchedulePage() {
  const { conferenceId } = useParams<{ conferenceId: string }>();
  const catalog = useAppSelector(selectCatalog);
  const conference = conferenceId === undefined
    ? catalog?.conferences[0]
    : catalog?.conferences.find(item => item.id === conferenceId);

  if (!catalog || !conference) return <NotFoundPage title="Конференция не найдена" />;
  return <ConferenceSchedule conference={conference} catalog={catalog} />;
}

function ConferenceSchedule({ conference, catalog }: { conference: Conference; catalog: Catalog }) {
  const dispatch = useAppDispatch();
  const groupTimeSlots = useAppSelector(selectGroupTimeSlots);
  const allTalks = catalog.talks.filter(talk => talk.conferenceId === conference.id);
  const days = [...new Set(allTalks.map(talk => talk.date))].sort();
  const speakerIds = [...new Set(allTalks.map(talk => talk.speakerId))];
  const speakers = catalog.speakers.filter(speaker => speakerIds.includes(speaker.id));
  const { filters, update, reset } = useScheduleFilters({ days, tracks: conference.tracks, speakerIds });
  const search = filters.search.trim().toLowerCase();

  const matchingTalks = allTalks.filter(talk =>
    (!filters.day || talk.date === filters.day) &&
    (!filters.track || talk.track === filters.track) &&
    (!filters.level || talk.level === filters.level) &&
    (!filters.speaker || talk.speakerId === filters.speaker),
  );
  const results = matchingTalks.filter(talk => !search || talk.title.toLowerCase().includes(search));
  const sorted = sortTalksByTime(results);
  if (filters.sort === 'title') {
    sorted.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'ru'));
  }
  if (filters.sort === 'speaker') {
    const names = new Map(speakers.map(speaker => [speaker.id, speaker.name]));
    sorted.sort((a, b) => a.date.localeCompare(b.date) ||
      (names.get(a.speakerId) ?? '').localeCompare(names.get(b.speakerId) ?? '', 'ru'));
  }

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          <Link to={`/conferences/${conference.id}`} className="back">← К конференции</Link>
          <h1>Программа: {conference.title}</h1>
          <p className="meta">{formatDate(conference.startDate)} — {formatDate(conference.endDate)}</p>
        </div>
      </div>

      {days.length > 0 && (
        <div className="day-switcher" role="group" aria-label="День конференции">
          {['', ...days].map(day => (
            <button key={day} className="day-btn" aria-pressed={day === filters.day} onClick={() => update({ day })}>
              {day ? formatDate(day) : 'Все дни'}
            </button>
          ))}
        </div>
      )}

      <FilterPanel tracks={conference.tracks} speakers={speakers} filters={filters} onChange={update} onReset={reset} />

      {filters.sort === 'time' && (
        <label className="schedule-preference">
          <input type="checkbox" checked={groupTimeSlots} onChange={event => dispatch(setGroupTimeSlots(event.target.checked))} />
          Группировать по времени начала
        </label>
      )}

      {sorted.length > 0 ? (
        <ScheduleGroups talks={sorted} groupTimeSlots={filters.sort === 'time' && groupTimeSlots} />
      ) : (
        <EmptyState
          icon="🔎"
          title={allTalks.length === 0 ? 'Доклады пока не опубликованы'
            : search && matchingTalks.length > 0 ? 'По вашему запросу ничего не найдено'
            : 'По выбранным фильтрам докладов нет'}
          action={allTalks.length > 0 ? { label: 'Сбросить фильтры', onClick: reset } : undefined}
        />
      )}
    </section>
  );
}
