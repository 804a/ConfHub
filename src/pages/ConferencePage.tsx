import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import SpeakerCard from '../components/SpeakerCard';
import TrackBadge from '../components/TrackBadge';
import NotFoundPage from './NotFoundPage';
import { useQuery } from '@tanstack/react-query';
import { conferenceQuery, isId, programQuery, roomsQuery, tracksQuery } from '../query/queries';
import { QueryStatus } from '../components/QueryStatus';
import { speakersFromTalks } from '../api/confhub';
import hero from '../assets/hero.png';
import type { Conference } from '../types';
import { formatDateRange } from '../utils/format';
import './ConferencePage.css';

export default function ConferencePage() {
  const { conferenceId } = useParams<{ conferenceId: string }>();
  const query = useQuery(conferenceQuery(conferenceId));
  if (!isId(conferenceId)) return <NotFoundPage title="Конференция не найдена" />;
  return (
    <>
      <QueryStatus query={query} notFound="Конференция не найдена" />
      {query.data && <ConferenceDetails conference={query.data} />}
    </>
  );
}

function ConferenceDetails({ conference }: { conference: Conference }) {
  const program = useQuery(programQuery(conference.id));
  const tracks = useQuery(tracksQuery(conference.id));
  const rooms = useQuery(roomsQuery(conference.id));
  const conferenceSpeakers = program.data && speakersFromTalks(program.data);

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          <Link to="/conferences" className="back">← К конференциям</Link>
          <h1>{conference.title}</h1>
          <p className="meta">
            {formatDateRange(conference.startDate, conference.endDate)}
            {' · '}
            {conference.city}
            {' · '}
            {conference.venue}
          </p>
        </div>
        <Link to={`/conferences/${conference.id}/schedule`} className="btn">
          Программа
        </Link>
      </div>

      <article className="content-block">
        <img src={hero} alt="" className="cover-hero" />
        <p>{conference.shortDescription}</p>
      </article>

      <section className="content-block">
        <h2>Треки</h2>
        <QueryStatus query={tracks} />
        {tracks.data?.length === 0 && <p>Треки пока не объявлены.</p>}
        <div className="badges-row">
          {tracks.data?.map(track => (
            <TrackBadge key={track.id} track={track.name} />
          ))}
        </div>
      </section>

      <section className="content-block">
        <h2>Залы</h2>
        <QueryStatus query={rooms} />
        {rooms.data?.length === 0 && <p>Залы пока не объявлены.</p>}
        {rooms.data && rooms.data.length > 0 && <ul>
          {rooms.data.map(room => <li key={room.id}>{room.name} · {room.capacity} мест</li>)}
        </ul>}
      </section>

      <section className="content-block">
        <h2>Спикеры</h2>
        <QueryStatus query={program} />
        {conferenceSpeakers && (conferenceSpeakers.length === 0 ? (
          <EmptyState icon="🧑‍💻" title="Спикеры пока не объявлены" />
        ) : (
          <div className="grid">
            {conferenceSpeakers.map(speaker => (
              <SpeakerCard key={speaker.id} speaker={speaker} />
            ))}
          </div>
        ))}
      </section>
    </section>
  );
}