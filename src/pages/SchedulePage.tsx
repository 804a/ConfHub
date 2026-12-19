import { useOnline } from '../hooks/useOnline';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { speakersFromTalks } from '../api/confhub';
import EmptyState from '../components/EmptyState';
import FilterPanel from '../components/FilterPanel';
import { QueryStatus } from '../components/QueryStatus';
import NotFoundPage from './NotFoundPage';
import ScheduleGroups from '../components/ScheduleGroups';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useScheduleFilters } from '../hooks/useScheduleFilters';
import { conferenceQuery, conferencesQuery, isId, programQuery, roomsQuery, talksQuery, tracksQuery } from '../query/queries';
import { selectGroupTimeSlots, setGroupTimeSlots, useAppDispatch, useAppSelector } from '../store/store';
import type { Conference } from '../types';
import { sortTalksByTime } from '../utils/schedule';
import { formatDate } from '../utils/format';

export default function SchedulePage() {
  const { conferenceId } = useParams<{ conferenceId: string }>();
  const conference = useQuery(conferenceQuery(conferenceId));
  const conferences = useQuery({ ...conferencesQuery, enabled: conferenceId === undefined });
  if (conferenceId !== undefined && !isId(conferenceId)) {
    return <NotFoundPage title="Конференция не найдена" />;
  }

  const details = conferenceId === undefined ? conferences.data?.[0] : conference.data;
  return (
    <>
      {conferenceId === undefined ? <QueryStatus query={conferences} /> :
        <QueryStatus query={conference} notFound="Конференция не найдена" />}
      {conferences.data?.length === 0 && conferenceId === undefined && (
        <EmptyState icon="🎤" title="Конференций пока нет" />
      )}
      {details && <ConferenceSchedule key={details.id} conference={details} />}
    </>
  );
}

function ConferenceSchedule({ conference }: { conference: Conference }) {
  const dispatch = useAppDispatch();
  const groupTimeSlots = useAppSelector(selectGroupTimeSlots);
  const online = useOnline();
  const program = useQuery(programQuery(conference.id));
  const trackQuery = useQuery(tracksQuery(conference.id));
  const roomQuery = useQuery(roomsQuery(conference.id));
  const allTalks = program.data ?? [];
  const days = [...new Set(allTalks.map(talk => talk.date))].sort();
  const speakers = speakersFromTalks(allTalks);
  const tracks = trackQuery.data?.map(track => track.name) ?? [...new Set(allTalks.map(talk => talk.track))];
  const rooms = roomQuery.data?.map(room => ({ id: String(room.id), name: room.name })) ??
    [...new Map(allTalks.map(talk => [talk.roomId, { id: talk.roomId, name: talk.room }])).values()];
  const { filters, update, reset } = useScheduleFilters({
    days, tracks, speakerIds: speakers.map(speaker => speaker.id), roomIds: rooms.map(room => room.id),
  });
  const search = filters.search.trim();
  const debouncedSearch = useDebouncedValue(search);
  const waiting = search !== debouncedSearch;
  const filtered = Boolean(search || filters.day || filters.track || filters.speaker || filters.room);
  const trackId = trackQuery.data?.find(track => track.name === filters.track)?.id ??
    Number(allTalks.find(talk => talk.track === filters.track)?.trackId);
  const results = useQuery(talksQuery(conference.id, {
    ...(filters.day && { date: filters.day }),
    ...(filters.track && trackId && { trackId }),
    ...(filters.speaker && { speakerId: Number(filters.speaker) }),
    ...(filters.room && { roomId: Number(filters.room) }),
    ...(search && { search }),
  }, filtered && !waiting && !!program.data));

  const cachedMatches = allTalks.filter(talk =>
    (!filters.day || talk.date === filters.day) &&
    (!filters.track || talk.track === filters.track) &&
    (!filters.speaker || talk.speakerId === filters.speaker) &&
    (!filters.room || talk.roomId === filters.room) &&
    (!search || `${talk.title} ${talk.description}`.toLowerCase().includes(search.toLowerCase())),
  );
  const fallback = !waiting && filtered && !results.data && (!online || results.isError) && !!program.data;
  const data = filtered ? (waiting ? undefined : results.data ?? (fallback ? cachedMatches : undefined)) : program.data;
  const sorted = data && sortTalksByTime(data);
  if (filters.sort === 'title') {
    sorted?.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'ru'));
  }
  if (filters.sort === 'speaker') {
    sorted?.sort((a, b) => a.date.localeCompare(b.date) || a.speaker.name.localeCompare(b.speaker.name, 'ru'));
  }

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          <Link to={`/conferences/${conference.id}`} className="back">← К конференции</Link>
          <h1>Программа: {conference.title}</h1>
          <p className="meta">{formatDate(conference.startDate)} — {formatDate(conference.endDate)} · время UTC</p>
        </div>
      </div>

      <QueryStatus query={program} />
      {days.length > 0 && (
        <div className="day-switcher" role="group" aria-label="День конференции">
          {['', ...days].map(day => (
            <button key={day} className="day-btn" aria-pressed={day === filters.day} onClick={() => update({ day })}>
              {day ? formatDate(day) : 'Все дни'}
            </button>
          ))}
        </div>
      )}

      <FilterPanel tracks={tracks} rooms={rooms} speakers={speakers} filters={filters} onChange={update} onReset={reset} />
      {trackQuery.isError && <QueryStatus query={trackQuery} />}
      {roomQuery.isError && <QueryStatus query={roomQuery} />}

      {filters.sort === 'time' && (
        <label className="schedule-preference">
          <input type="checkbox" checked={groupTimeSlots} onChange={event => dispatch(setGroupTimeSlots(event.target.checked))} />
          Группировать по времени начала
        </label>
      )}

      {waiting && <p className="meta" role="status">Ищем доклады…</p>}
      {filtered && !waiting && program.data && <QueryStatus query={results} />}
      {fallback && <p className="meta">Поиск по сохранённой программе.</p>}

      {sorted && (sorted.length > 0 ? (
        <ScheduleGroups talks={sorted} groupTimeSlots={filters.sort === 'time' && groupTimeSlots} />
      ) : (
        <EmptyState
          icon="🔎"
          title={!allTalks.length ? 'Доклады пока не опубликованы'
            : search ? 'По вашему запросу ничего не найдено' : 'По выбранным фильтрам докладов нет'}
          action={allTalks.length > 0 ? { label: 'Сбросить фильтры', onClick: reset } : undefined}
        />
      ))}
    </section>
  );
}
