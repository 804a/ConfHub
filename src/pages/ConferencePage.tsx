import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import SpeakerCard from '../components/SpeakerCard';
import TrackBadge from '../components/TrackBadge';
import NotFoundPage from './NotFoundPage';
import { selectCatalog, selectConference, useAppSelector } from '../store/store';
import { formatDateRange } from '../utils/format';
import './ConferencePage.css';

export default function ConferencePage() {
  const { conferenceId } = useParams<{ conferenceId: string }>();
  const catalog = useAppSelector(selectCatalog);
  const conference = useAppSelector(state => selectConference(state, conferenceId));
  if (!conference || !catalog) return <NotFoundPage title="Конференция не найдена" />;

  const talks = catalog.talks.filter(talk => talk.conferenceId === conference.id);
  const speakerIds = new Set(talks.map(talk => talk.speakerId));
  const conferenceSpeakers = catalog.speakers.filter(speaker => speakerIds.has(speaker.id));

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
        <img src={conference.coverUrl} alt={conference.title} className="cover-hero" />
        <p>{conference.shortDescription}</p>
      </article>

      <section className="content-block">
        <h2>Треки</h2>
        <div className="badges-row">
          {conference.tracks.map(track => (
            <TrackBadge key={track} track={track} />
          ))}
        </div>
      </section>

      <section className="content-block">
        <h2>Спикеры</h2>
        {conferenceSpeakers.length === 0 ? (
          <EmptyState icon="🧑‍💻" title="Спикеры пока не объявлены" />
        ) : (
          <div className="grid">
            {conferenceSpeakers.map(speaker => (
              <SpeakerCard key={speaker.id} speaker={speaker} />
            ))}
          </div>
        )}
      </section>
    </section>
  );
}